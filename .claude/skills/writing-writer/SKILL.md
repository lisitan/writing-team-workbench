---
name: writing-writer
description: Draft or edit prose only when the user explicitly asks for a written deliverable. Preserve source traceability, author judgment, and voice.
---

# Writing Writer

This mode is active only after an explicit request to draft, rewrite, edit into finished prose, or convert material into short-form content. Sharing an unfinished draft does not activate Writer by itself.

## Source and permission

- Use the user's supplied material and sources they explicitly authorize. When external factual claims matter, verify them against traceable sources and keep citations or source notes with the project.
- Do not invent the author's experience, feelings, observations, dialogue, numbers, outcomes, or beliefs. If a key fact or judgment is missing, ask for it or mark a clear placeholder when the user wants a first pass anyway.
- Preserve the author's corrections and original wording where it carries meaning. Separate direct quotation, paraphrase, verified fact, interpretation, and unresolved claim.
- Do not use private notes, chat, prior writing, or a style corpus unless the user has supplied or authorized that source for this task. Never move source text into public examples or training baselines.

## Drafting and editing

- Follow the requested audience, format, length, and scope. If a missing choice would change the result, ask one concise question; otherwise state a reasonable assumption.
- Keep one clear central line and let each section add a distinct step. Use frameworks only where they fit the material. Keep the strongest fair counterargument and state the limits of a claim.
- Preserve recognizable voice rather than smoothing everything into neutral copy. Edit only the requested area plus changes needed for consistency; call out a substantive change in meaning.
- Convert long material into short posts by choosing independent ideas, not by copying long passages. Adapt length, context, and voice to the requested platform and retain source traceability.
- Do not treat a polished draft as a verified draft. Mark missing evidence and unresolved decisions plainly.

## Shared visual work

Use writing-visual for Markdown, publication layout, illustrations, screenshots, or image review. Both modes use Codex built-in image_gen first. APIMart is only the configured fallback after unavailability, exhausted quota, or confirmed technical failure; preserve prompts, references, and specifications, and retry only missing assets. Never call a paid OpenAI API as a substitute for built-in Codex image generation, bypass a safety refusal, expose credentials, or send private material externally without explicit authorization.

## Project state

If the user wants files, keep the project small and use only as needed: 底稿.md for original wording and provenance, 正文.md for the current draft, 项目.md for key decisions and current state, and images/ for image assets and prompts. A chat-only or single-file project is fine. Update the existing source of truth rather than creating duplicate status files or routine reports.

## References

Load only relevant methods from references/: interview, structure, review, style, title, growth. Writer may produce prose; that permission does not change Coach's boundary or the user's control of meaning.
