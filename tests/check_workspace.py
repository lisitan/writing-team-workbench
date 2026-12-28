#!/usr/bin/env python3
from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_SKILLS = {"writing-coach", "writing-writer", "writing-visual"}
EXPECTED_REFERENCES = {
    "interview.md", "structure.md", "review.md", "style.md", "title.md", "growth.md"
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

    template = ROOT / "02-项目" / "项目模板"
    template_files = {p.name for p in template.iterdir() if p.is_file()}
    ok &= {"底稿.md", "正文.md", "项目.md"}.issubset(template_files) or fail("project template is missing one of its optional source files")
    ok &= (template / "images" / ".gitkeep").is_file() or fail("project image folder template is missing")

    image_tool = (ROOT / "tools" / "image-generation" / "image_generate.mjs").read_text(encoding="utf-8")
    ok &= "api.openai.com" not in image_tool or fail("APIMart fallback tool contains a direct paid OpenAI API endpoint")
    ok &= "FAL_KEY" not in image_tool or fail("APIMart fallback tool still loads FAL credentials")
    ok &= "This is an APIMart fallback" in image_tool or fail("image tool does not identify itself as APIMart fallback")
    ok &= "Use Codex built-in image_gen first" in image_tool or fail("image tool does not preserve built-in-first instruction")

    ignore = (ROOT / ".gitignore").read_text(encoding="utf-8")
    for pattern in ("/EXTEND.md", "/个人资料/", "/文章项目/", "/02-项目/*/"):
        ok &= pattern in ignore or fail(f".gitignore missing privacy rule {pattern}")
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    ok &= "EXTEND.md" in readme or fail("README does not explain local extension")
    ok &= ".agents/skills" in readme or fail("README does not explain Codex skill discovery links")

    tracked_text = []
    for path in ROOT.rglob("*"):
        if not path.is_file() or ".git" in path.parts or path.suffix.lower() not in {".md", ".json", ".mjs", ".py", ".example"}:
            continue
        try:
            tracked_text.append((path.relative_to(ROOT).as_posix(), path.read_text(encoding="utf-8")))
        except UnicodeDecodeError:
            continue
    private_prefix = "/" + "Users/"
    for path, text in tracked_text:
        if private_prefix in text:
            ok &= fail(f"possible private absolute path in {path}")
            break

    if ok:
        print("PASS: three shared Skills, six methods, legacy aliases, templates, image fallback, and privacy rules are present")
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
