---
name: writing-visual
description: "Shared visual and layout capability for Coach and Writer: Markdown publication layout, image planning and generation, screenshot authenticity, and image-text consistency."
---

# Writing Visual

Visual is a shared capability, not a separate writing mode. Use it when the user asks for layout, publication readiness, cover art, illustrations, image placement, or visual review. Do not generate an image or publish/upload it unless asked.

## Layout and review

- Match the requested destination. For WeChat public articles, make headings, paragraph breaks, emphasis, links, and image placement easy to scan. Do not add ornament that competes with the argument.
- Check that image meaning agrees with the nearby text. Images must not introduce unsupported facts, numbers, endorsements, or implied evidence.
- A tool screenshot must come from the real interface and preserve enough context to verify it. Do not synthesize or embellish a fake screenshot.
- For generated assets, keep the prompt, reference files, aspect ratio, output path, and review result together. Inspect each image for subject, composition, text, reference fidelity, safety, and likely screenshot or repost misreading. Regenerate only failed images.

## Image generation order

1. Use Codex built-in image_gen first in both Coach and Writer. This is the current Codex capability and quota; do not describe a paid OpenAI API or an external script as that built-in quota.
2. If the built-in tool is unavailable, quota is exhausted, or a confirmed technical failure prevents completion, use the configured APIMart fallback if available. Check configuration without printing secret values. If unavailable, explain the missing setup and leave the image ungenerated.
3. Preserve the original prompt, references, size and aspect specifications when switching. Send only the material needed for the image, and do not automatically send private drafts or notes to an external service.
4. Never bypass a safety refusal. Do not resubmit successful images, regenerate already successful items, or consume a second paid attempt without need. Say which service produced the delivered assets.

APIMart command and environment are documented in tools/image-generation/README.md. Existing tools/image-bed and tools/style-samples stay optional. Keep images and prompts local by default; use a configured image bed only when the user requests external hosting.

## References

Use references/style.md for visual consistency and references/review.md for reader and publication checks. A prompt is a specification, not proof that the generated result is correct.
