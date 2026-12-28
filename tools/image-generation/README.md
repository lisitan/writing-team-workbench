# APIMart fallback for images

In both Coach and Writer, use Codex built-in image_gen first. The built-in tool uses the active Codex capability and quota; this script does not access or represent that quota.

This optional Node script is an APIMart fallback only. Use it only when image_gen is unavailable, quota is exhausted, or a confirmed technical failure prevents the requested image. Do not call it as the default image path or use a paid OpenAI API as a substitute for built-in image_gen.

## Check configuration

The check reports whether a key is present and never prints its value:

```bash
node tools/image-generation/image_generate.mjs --check-config
```

If APIMart is not set up, keep the prompt and specifications and tell the user that the fallback is unavailable. Do not ask the user to paste a key into chat or commit it.

## Generate a missing asset

New projects use `projects/<项目名>`. An existing legacy project root remains usable as-is. If `02-项目/` or `05-资产/` is absent and the matching migrated root exists, old prompt, reference, and output arguments are mapped to `projects/` or `assets/`. Paths with Chinese characters and spaces are supported.

Save the prompt before generation. Preserve the original reference image and requested aspect ratio when switching providers. Run one job for each missing image and leave successful images alone.

```bash
node tools/image-generation/image_generate.mjs \
  --prompt-file "projects/<项目名>/images/prompts/01-cover.md" \
  --reference-image "projects/<项目名>/images/reference.png" \
  --aspect-ratio landscape \
  --output "projects/<项目名>/images/01-cover.png" \
  --provider apimart
```

The reference image is optional. If supplied, keep it with the project and confirm that the user authorized it for external processing before sending it to APIMart. Do not send a private article or notes unless the user explicitly authorizes that use.

## Configuration

Set locally, outside tracked files:

- APIMART_API_KEY
- APIMART_BASE_URL (optional; defaults to the documented service endpoint)
- WRITING_IMAGE_APIMART_MODEL (optional; the script has a default)
- WRITING_IMAGE_APIMART_GENERATE_PATH, WRITING_IMAGE_APIMART_EDIT_PATH, WRITING_IMAGE_APIMART_TASK_PATH_TEMPLATE (only if the service configuration requires them)

The script can read image-related variables from WRITING_IMAGE_ENV_FILE, ~/.hermes/.env, or ~/.config/writing-team/image.env. Never print the key or commit local environment files.

## Handoff and review

Keep prompt, reference, requested dimensions, and output path in the project. Inspect the generated image for subject, composition, unwanted text, reference fidelity, factual implications, safety, and likely repost misreading. Report that APIMart produced the image. Do not retry a completed asset or route around a safety refusal.
