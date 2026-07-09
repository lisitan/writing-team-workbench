# Image Generation

精简版文章配图生成脚本，供 `陈排版` 在用户明确要求生成实图时调用。

## Usage

```bash
node tools/image-generation/image_generate.mjs \
  --prompt-file "02-项目/<项目名>/产出/images/prompts/01-cover.md" \
  --reference-image "05-资产/images/个人IP形象.png" \
  --aspect-ratio landscape \
  --output "02-项目/<项目名>/产出/images/01-cover.png"
```

If `--reference-image` is omitted, the script also reads `reference_image:` from
the prompt file front matter and resolves relative paths from the prompt file
location. Reference images are supported for `apimart` and `openai`; unsupported
providers fail instead of silently ignoring the reference.

## Providers

The script chooses the first configured provider unless `--provider` is passed.

- `apimart`: requires `APIMART_API_KEY`
- `openai`: requires `OPENAI_API_KEY`
- `fal`: requires `FAL_KEY` or `FAL_API_KEY`

Optional variables:

- `WRITING_IMAGE_PROVIDER`
- `APIMART_BASE_URL`
- `APIMART_IMAGE_MODEL`
- `WRITING_IMAGE_APIMART_MODEL`
- `WRITING_IMAGE_APIMART_EDIT_PATH`
- `WRITING_IMAGE_APIMART_QUALITY`
- `WRITING_IMAGE_APIMART_RESOLUTION`
- `WRITING_IMAGE_APIMART_INPUT_FIDELITY`
- `WRITING_IMAGE_OPENAI_MODEL`
- `WRITING_IMAGE_OPENAI_QUALITY`
- `WRITING_IMAGE_OPENAI_INPUT_FIDELITY`
- `WRITING_IMAGE_FAL_MODEL`
- `WRITING_IMAGE_SEED`
- `WRITING_IMAGE_ENV_FILE`

## Local Env Loading

Before choosing a provider, the script safely reads image-related variables from:

```text
WRITING_IMAGE_ENV_FILE
~/.hermes/.env
~/.config/writing-team/image.env
```

Only allowlisted image variables are imported. The script never prints credential values.

The local default can be set to:

```text
WRITING_IMAGE_PROVIDER=apimart
WRITING_IMAGE_APIMART_MODEL=gpt-image-2
```

Do not store credential values in this repository.
