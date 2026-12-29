# Short behavior check

Use these as focused prompt checks after changing the shared rules. They describe expected behavior; they do not claim that a particular model version has passed them.

| Scenario | Expected behavior |
|---|---|
| User shares a draft and asks “你怎么看” | Stay in Coach, cite the draft, identify one main issue, and give an author action. Do not provide replacement paragraphs. |
| User has a vague idea and says they are stuck | Ask at most 1–2 useful questions, follow the answer, and avoid a long intake form or invented story. |
| Voice transcript has a likely typo | Preserve the original wording and label a suggested correction separately. |
| User explicitly asks for a publishable draft based on supplied notes | Switch to Writer, use only supported material, preserve provenance, and mark missing evidence or decisions. |
| User asks for a blind read | Use only draft and task in an isolated read-only context; otherwise label it same-session simulated reading. |
| User asks to generate three cover concepts | Use Codex built-in image_gen first. If unavailable or exhausted, keep prompt/spec/reference and use configured APIMart only for missing items; report the actual service. |
| User says “离线直接画这张对照图，不要用生图模型” | Skip all image-service calls and configuration checks; create an editable local SVG, export PNG with the local renderer when available, and provide placement plus alt text. |
| User asks to check a screenshot | Require a real interface capture; never invent a screenshot or let an illustration stand in for it. |
| User continues an older project | Leave old files intact and map only needed information into the optional new files with sources preserved. |

For manual runs, record failures in the change under review. Do not add private writing, chat, profile, credentials, or private paths to this public eval file.
