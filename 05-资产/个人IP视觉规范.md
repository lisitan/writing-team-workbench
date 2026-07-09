# 个人 IP 视觉规范

## 用途

本文件作为写作天团后续文章配图的默认视觉真源。

凡是用户没有特别指定其他视觉方向，文章配图、封面图、流程图、金句卡、正文插图都优先使用本规范。

## 固定 IP 形象

- 参考图：`05-资产/images/个人IP形象.png`
- 当前原始来源：`<你的个人IP原始图片路径>`
- 历史版本备份：`05-资产/images/个人IP形象-历史-20260703.png`
- 形象特征：
  - 短发。
  - 黑框眼镜。
  - 绿色休闲外套。
  - 白色内搭。
  - 米色休闲裤。
  - 休闲鞋。
  - 彩色手绘人物，可根据文章风格简化为线稿。
  - 气质：亲和、清爽、休闲、自然舒适，有一点专业可靠感。
- 使用方式：
  - 该人物是文章配图中的默认主角。
  - 需要表现“作者、家长、实践者、AI 使用者、判断者”时，优先使用这个 IP 形象。
  - 可以根据场景调整动作、姿态和道具，但不要改掉短发、黑框眼镜、绿色休闲外套、白色内搭、米色裤子和亲和清爽气质。
  - 每次生成包含该 IP 形象的图片时，必须把 `05-资产/images/个人IP形象.png` 作为参考图 / 垫图输入给生图模型，而不是只在 prompt 里文字描述。
  - 如果当前生图通道不支持参考图 / 垫图输入，不得把生成结果视为最终图；应先更换生成通道或升级脚本。
  - 生成后必须检查“短发、黑框眼镜、脸型比例、绿色休闲外套、白色内搭、米色裤子、亲和清爽气质”是否接近参考图。不够像时，标记为不通过并重新生成。

## 默认画风

参考项目：`helloianneo/ian-xiaohei-illustrations`

视觉规则：

- 16:9 横版优先。
- 纯白背景。
- 黑色手绘线稿，细线，轻微抖动。
- 大量留白，主体占画面约 40%-60%。
- 少量红色、橙色、蓝色中文手写批注。
- 一张图只表达一个核心动作、结构、状态或隐喻。
- IP 形象必须参与核心动作，不能只是站在角落装饰。
- 风格要怪诞、有创意、清爽，但不幼稚、不卖萌。

## 和参考项目的关系

参考项目默认角色是“小黑”。本工作台后续配图不使用“小黑”作为默认角色，而是将用户上传的个人 IP 形象作为固定主角。

保留参考项目的画风 DNA：

- 白底。
- 手绘。
- 线稿。
- 红橙蓝少量批注。
- 低科技物理隐喻。
- 角色参与核心动作。

替换参考项目的角色设定：

- 小黑 -> 用户个人 IP 形象。

## 禁止事项

- 不直接使用未处理的真实试卷、证件、学校、孩子照片。
- 不生成写实真人肖像。
- 不使用夸张科技光效、赛博蓝紫背景、商业海报 KV 风格。
- 不把大量正文塞进图片。
- 不让 IP 形象只是站在旁边摆拍。
- 不改成儿童卡通、可爱贴纸或表情包风格。
- 不允许仅凭文字 prompt 生成“相似眼镜男”来替代用户个人 IP。

## Prompt 固定片段

后续生成图片时，可在 prompt 中加入：

```text
Use the user's fixed personal IP character as the main actor: a hand-drawn adult male with short hair, black rectangular glasses, a sage-green casual jacket, white inner shirt, beige casual pants, sneakers, friendly and fresh temperament, natural and comfortable, with subtle professional reliability. Keep the character recognizable from the reference image. Use Ian Xiaohei illustration style DNA when needed: pure white background, clean hand-drawn lines, lots of whitespace, sparse red/orange/blue handwritten Chinese annotations. The character must perform the core action, not stand as decoration. No realistic portrait, no school/private information, no dense text.
```
