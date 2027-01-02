---
name: writing-visual
description: "Shared visual and layout capability for Coach and Writer: Markdown publication layout, image planning and generation, screenshot authenticity, and image-text consistency."
---

# Writing Visual

Visual is a shared capability, not a separate writing mode. Use it when the user asks for layout, publication readiness, cover art, illustrations, image placement, or visual review. Do not generate an image or publish/upload it unless asked.

## User IP reference

For model-generated images, include `assets/user-ip-reference.jpg` whenever the image tool supports reference images. Preserve the user's recognizable character: dark short hair, thick dark glasses, blue hand-drawn linework, and warm blush. Let the requested scene determine pose, composition, and setting. If the reference file is missing or the tool cannot use reference images, tell the user and ask them to attach it again before generating. Local drawings need no reference for a pure diagram; include a person only from an existing local asset the user has authorized for this piece.

## Make the image

- For offline drawing, load `../references/local-illustration.md`. It defines reusable static rules for named styles, paragraph-based selection, whole-article consistency, and an editable Chinese SVG example. Explicit style names take priority; “全文统一” keeps one style across the piece.

- First decide whether an image is needed and what the reader should understand at a glance. Show the actual process, relationship, or before/after change; do not replace the idea with a stock metaphor. Make the visual carry the explanation, with only the words the image cannot show. Vary a set of images by crop, scale, angle, and amount of detail instead of repeating one card layout.
- For a cover, give the main subject a clear focal point and check the crop at the destination's mobile thumbnail size. Keep labels and lines readable when small. Do not invent interface captures, numbers, people, evidence, endorsements, or before/after claims; label a clearly illustrative comparison as an illustration when readers could mistake it for evidence.
- Before delivery, scale the final image to the actual mobile display width (use 360 px when no destination width is known). Check that the main words still read, no text collides or gets covered, and every pointer or callout lands on the thing it names; fix the image and inspect the scaled result again.
- If the user says no image model, offline, draw directly, or do not spend generation quota, draw locally right away. Do not invoke an image service or check its configuration. If the user only asks for an idea or recommendation, provide the plan and do not draw or render.
- Local drawings can be self-contained SVG, with HTML/Canvas only when it helps. Keep the SVG editable and render a PNG for delivery when a local renderer is available. In this repository, `node tools/local-illustration/render-svg.mjs source.svg output.png` uses installed Chrome headless, without a package install or image service. Use it only for SVGs you drew and trust; its content checks are not a security sandbox. Keep the SVG self-contained: no scripts, external images, fonts, stylesheets, or other network references. If Chrome is missing or rendering fails, deliver the SVG alone and say PNG export was unavailable; do not silently switch to a network service.
- Keep the source SVG and delivered PNG with the project. State where each image belongs in the article and include concise alt text. For a local image with a person, use only a user-authorized local asset; never send private material to a generator.

## Layout and review

- Match the requested destination. For WeChat public articles, make headings, paragraph breaks, emphasis, links, and image placement easy to scan. Do not add ornament that competes with the argument.
- Check that image meaning agrees with the nearby text. Images must not introduce unsupported facts, numbers, endorsements, or implied evidence.
- A tool screenshot must come from the real interface and preserve enough context to verify it. Do not synthesize or embellish a fake screenshot.
- For generated assets, keep the prompt, reference files, aspect ratio, output path, and review result together. Inspect each image for subject, composition, text, reference fidelity, safety, and likely screenshot or repost misreading. Regenerate only failed images.

## Image generation order

When the user has not chosen local drawing, use this order:

1. Use Codex built-in image_gen first in both Coach and Writer. This is the current Codex capability and quota; do not describe a paid OpenAI API or an external script as that built-in quota.
2. If the built-in tool is unavailable, quota is exhausted, or a confirmed technical failure prevents completion, use the configured APIMart fallback if available. Check configuration without printing secret values.
3. If both generation services are unavailable or have a confirmed technical failure, draw only the missing images locally using the rules above. Do not use a local drawing to get around a safety refusal; stop on a refusal. Do not retry completed images.
4. Preserve the original prompt, references, size and aspect specifications when switching. Send only the material needed for the image, and do not automatically send private drafts or notes to an external service.
5. Report which service or local method produced each delivered asset.

APIMart command and environment are documented in tools/image-generation/README.md. Existing tools/image-bed and tools/style-samples stay optional. Keep images and prompts local by default; use a configured image bed only when the user requests external hosting.

## References

Use `../references/style.md` for visual consistency, `../references/local-illustration.md` for offline drawing, and `../references/review.md` for reader and publication checks. A prompt is a specification, not proof that the generated result is correct.
