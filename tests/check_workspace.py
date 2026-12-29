#!/usr/bin/env python3
from pathlib import Path
import re
import subprocess
import sys
import tempfile


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_SKILLS = {"writing-coach", "writing-writer", "writing-visual"}
EXPECTED_REFERENCES = {
    "interview.md", "structure.md", "review.md", "style.md", "title.md", "growth.md",
    "local-illustration.md"
}
EXPECTED_OLD_COMMANDS = {
    "选题入池", "项目立项", "赵选题", "张素材", "王整理", "刘风格", "李文章",
    "吴查查", "周审稿", "陈排版", "柯短文", "素材归档"
}


def fail(message):
    print(f"FAIL: {message}")
    return False


def main():
    ok = True
    claude = (ROOT / "CLAUDE.md").read_text(encoding="utf-8").strip()
    ok &= claude == "@AGENTS.md" or fail("CLAUDE.md must contain only @AGENTS.md")

    skills_root = ROOT / ".claude" / "skills"
    skill_dirs = {path.name for path in skills_root.iterdir() if path.is_dir() and (path / "SKILL.md").is_file()}
    ok &= skill_dirs == EXPECTED_SKILLS or fail(f"expected three Skills, found {sorted(skill_dirs)}")
    references = {path.name for path in (skills_root / "references").glob("*.md")}
    ok &= references == EXPECTED_REFERENCES or fail(f"reference set mismatch: {sorted(references)}")

    codex_skills = ROOT / ".agents" / "skills"
    expected_links = {
        name: Path("../../.claude/skills") / name for name in EXPECTED_SKILLS
    }
    for name, target in expected_links.items():
        link = codex_skills / name
        ok &= link.is_symlink() or fail(f"Codex skill link is missing: {link.relative_to(ROOT)}")
        if link.is_symlink():
            ok &= Path(link.readlink()) == target or fail(f"Codex skill link target mismatch: {link.relative_to(ROOT)}")
            ok &= (link / "SKILL.md").is_file() or fail(f"Codex skill link is dangling: {link.relative_to(ROOT)}")
    ok &= {path.name for path in codex_skills.iterdir()} == EXPECTED_SKILLS or fail("Codex skill discovery directory contains unexpected entries")

    agents = (ROOT / "AGENTS.md").read_text(encoding="utf-8")
    for phrase in ("Coach", "Writer", "Visual", "image_gen", "APIMart", "EXTEND.md", "底稿.md", "正文.md", "项目.md"):
        ok &= phrase in agents or fail(f"AGENTS.md missing {phrase}")

    command_files = {path.stem for path in (ROOT / ".claude" / "commands").glob("*.md") if path.stem != "README"}
    ok &= command_files == EXPECTED_OLD_COMMANDS or fail(f"legacy command aliases mismatch: {sorted(command_files)}")
    all_command_text = "\n".join(path.read_text(encoding="utf-8") for path in (ROOT / ".claude" / "commands").glob("*.md"))
    ok &= ".claude/skills/00-" not in all_command_text or fail("legacy aliases still point to removed Skills")

    template = ROOT / "projects" / "项目模板"
    numbered = subprocess.run(
        ["git", "-C", str(ROOT), "ls-files", "-z", "--", "02-*", "05-*"], capture_output=True
    )
    ok &= numbered.returncode == 0 or fail("could not check numbered root paths")
    if numbered.returncode == 0:
        ok &= not any(numbered.stdout.split(b"\0")) or fail("numbered root paths must not remain tracked")
    template_files = {p.name for p in template.iterdir() if p.is_file()}
    ok &= {"底稿.md", "正文.md", "项目.md"}.issubset(template_files) or fail("project template is missing one of its optional source files")
    ok &= (template / "images" / ".gitkeep").is_file() or fail("project image folder template is missing")

    image_tool = (ROOT / "tools" / "image-generation" / "image_generate.mjs").read_text(encoding="utf-8")
    ok &= "api.openai.com" not in image_tool or fail("APIMart fallback tool contains a direct paid OpenAI API endpoint")
    ok &= "FAL_KEY" not in image_tool or fail("APIMart fallback tool still loads FAL credentials")
    ok &= "This is an APIMart fallback" in image_tool or fail("image tool does not identify itself as APIMart fallback")
    ok &= "Use Codex built-in image_gen first" in image_tool or fail("image tool does not preserve built-in-first instruction")

    ignore = (ROOT / ".gitignore").read_text(encoding="utf-8")
    for pattern in ("/EXTEND.md", "/个人资料/", "/文章项目/", "/projects/*/", "/02-项目/", "/assets/", "/05-资产/", "/_archive-reasonix/"):
        ok &= pattern in ignore or fail(f".gitignore missing privacy rule {pattern}")
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    ok &= "EXTEND.md" in readme or fail("README does not explain local extension")
    ok &= ".agents/skills" in readme or fail("README does not explain Codex skill discovery links")

    public_text, scan_error = collect_public_text(ROOT)
    ok &= scan_error is None or fail(f"could not enumerate public-controlled files: {scan_error}")
    if scan_error is None:
        path_leaks = [path for path, text in public_text if contains_private_absolute_path(text)]
        credential_leaks = [path for path, text in public_text if contains_obvious_credential(text)]
        ok &= not path_leaks or fail(f"possible private absolute path in {path_leaks[0]}")
        ok &= not credential_leaks or fail(f"possible credential in {credential_leaks[0]}")

    ok &= run_scan_regression() or fail("public file scan regression failed")

    if ok:
        print("PASS: shared Skills, methods, project template, aliases, image fallback, and public-content privacy scan are present")
        return 0
    return 1


def collect_public_text(root):
    """Read all UTF-8 files controlled by Git, including tracked files matching ignore rules."""
    result = subprocess.run(
        ["git", "-C", str(root), "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
        capture_output=True,
    )
    if result.returncode:
        return [], result.stderr.decode("utf-8", "replace").strip()
    paths = sorted({item.decode("utf-8") for item in result.stdout.split(b"\0") if item})
    texts = []
    for relative in paths:
        path = root / relative
        if not path.is_file():
            continue
        try:
            texts.append((relative, path.read_text(encoding="utf-8")))
        except UnicodeDecodeError:
            continue
    staged = subprocess.run(
        ["git", "-C", str(root), "diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
        capture_output=True,
    )
    if staged.returncode:
        return [], staged.stderr.decode("utf-8", "replace").strip()
    for item in staged.stdout.split(b"\0"):
        if not item:
            continue
        relative = item.decode("utf-8")
        blob = subprocess.run(
            ["git", "-C", str(root), "show", f":{relative}"], capture_output=True
        )
        if blob.returncode:
            return [], blob.stderr.decode("utf-8", "replace").strip()
        try:
            texts.append((relative + " (staged)", blob.stdout.decode("utf-8")))
        except UnicodeDecodeError:
            continue
    return texts, None


def contains_private_absolute_path(text):
    return bool(re.search(r"/(?:Users|home)/[A-Za-z0-9._-]+(?:/|\b)", text))


def contains_obvious_credential(text):
    patterns = (
        r"\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b",
        r"\bgh[pousr]_[A-Za-z0-9]{30,}\b",
        r"\bAKIA[0-9A-Z]{16}\b",
    )
    return any(re.search(pattern, text) for pattern in patterns)


def run_scan_regression():
    with tempfile.TemporaryDirectory(prefix="writing-team-scan-test-") as temporary:
        root = Path(temporary)
        subprocess.run(["git", "init", "-q", str(root)], check=True)
        (root / ".gitignore").write_text("local-only/\ntracked-hidden.md\n", encoding="utf-8")
        (root / "tracked.md").write_text("safe public template\n", encoding="utf-8")
        marker = "/" + "Users/synthetic-private-marker"
        (root / "tracked-hidden.md").write_text(marker + "\n", encoding="utf-8")
        credential = "sk-" + "syntheticcredentialmarker0123456789"
        (root / "credential.md").write_text(credential + "\n", encoding="utf-8")
        (root / "public-new.md").write_text("safe untracked public file\n", encoding="utf-8")
        local = root / "local-only"
        local.mkdir()
        (local / "private.md").write_text("/" + "Users/synthetic-local-only-marker" + "\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(root), "add", "-f", ".gitignore", "tracked.md", "tracked-hidden.md", "credential.md"], check=True)
        (root / "tracked-hidden.md").write_text("safe unstaged replacement\n", encoding="utf-8")

        texts, error = collect_public_text(root)
        if error:
            return False
        by_path = dict(texts)
        return (
            "tracked-hidden.md" in by_path
            and "tracked.md" in by_path
            and "public-new.md" in by_path
            and "local-only/private.md" not in by_path
            and not contains_private_absolute_path(by_path["tracked-hidden.md"])
            and contains_private_absolute_path(by_path["tracked-hidden.md (staged)"])
            and not contains_private_absolute_path(by_path["tracked.md"])
            and contains_obvious_credential(by_path["credential.md"])
        )


if __name__ == "__main__":
    sys.exit(main())
