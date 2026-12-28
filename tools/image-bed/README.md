# Optional image hosting

Images stay local by default. Use this PicGo Server helper only when the user asks to upload or publish an image. Keep a local copy first; never put credentials in the repository.

## Check the local server

```bash
node tools/image-bed/upload_image.mjs --check-server
```

## Upload and keep a project copy

For a new project under `projects/<项目名>`, the helper stores the copy in images/ and records the upload in 项目.md when --record is used. Existing projects with a `产出/` folder keep the legacy `产出/images/` and `产出/配图方案.md` locations. Old `02-项目/` and `05-资产/` arguments map to `projects/` and `assets/` only when the old root is absent and the migrated root exists; an existing old root remains authoritative.

```bash
node tools/image-bed/upload_image.mjs \
  --image "/absolute/path/to/image.png" \
  --project "projects/<项目名>" \
  --alt "可访问的图片说明" \
  --record
```

The tool prints a Markdown image link. It does not change the article unless --markdown and a write mode are explicitly supplied. Check the image and target before uploading; do not send private images to a hosting service without authorization.

Optional local setting: PICGO_SERVER_URL, defaulting to http://127.0.0.1:36677.
