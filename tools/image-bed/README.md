# Image Bed Upload

把文章配图保留一份本地备份，同时通过本机 PicGo Server 上传到图床。最终写入 Markdown 正文的图片链接使用图床 URL，而不是本地路径。

## 前置条件

在 PicGo 中启用本地 Server，默认地址：

```text
http://127.0.0.1:36677
```

本仓库不保存图床凭证。PicGo 的云存储配置留在你的本机 PicGo 配置里。

可选环境变量：

```text
PICGO_SERVER_URL=http://127.0.0.1:36677
```

## 检查本地服务

```bash
node tools/image-bed/upload_image.mjs --check-server
```

## 上传图片并保留本地备份

```bash
node tools/image-bed/upload_image.mjs \
  --image "02-项目/<项目名>/产出/images/02-framework.png" \
  --project "02-项目/<项目名>" \
  --alt "结构图：三个识别问题" \
  --record
```

脚本会输出：

- `local_path`：项目内本地备份图片。
- `remote_url`：图床链接。
- `markdown`：可插入正文的 Markdown 图片语法。

## 追加到文章末尾

```bash
node tools/image-bed/upload_image.mjs \
  --image "/path/to/image.png" \
  --project "02-项目/<项目名>" \
  --markdown "产出/文章草稿.md" \
  --mode append \
  --alt "首图：文章核心冲突" \
  --record
```

## 替换正文里的本地链接

```bash
node tools/image-bed/upload_image.mjs \
  --image "02-项目/<项目名>/产出/images/02-framework.png" \
  --project "02-项目/<项目名>" \
  --markdown "产出/文章草稿.md" \
  --mode replace \
  --replace "images/02-framework.png" \
  --alt "结构图：三个识别问题" \
  --record
```

## 规则

- 本地图片必须保存在当前项目 `产出/images/`。
- 正文里的 `![说明](...)` 必须使用图床 URL。
- 图床上传失败时，不把本地图片链接写入最终正文。
- `产出/配图方案.md` 记录本地备份、图床链接、上传时间和写入正文状态。
- 不把图床凭证、PicGo 配置文件或云厂商密钥写入仓库。
