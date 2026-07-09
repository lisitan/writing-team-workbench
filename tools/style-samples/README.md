# Style Samples

刘风格使用这里的脚本读取本地文章样本，默认样本目录是：

```text
<你的风格样本目录>
```

## Usage

```bash
node tools/style-samples/extract-style-samples.mjs <你的风格样本目录> 20
```

脚本会抽取标题、开头、转折句、可带走句和结尾方式，供 `过程/04-刘风格.md` 形成风格约束。不要把样本文字大段复制进成稿。
