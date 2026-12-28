# Optional style sample extractor

This local helper extracts short structural signals from HTML samples. Use it only when the user provides or authorizes the sample directory. Its output may miss context and is evidence to inspect, not a style profile or text to reuse.

```bash
node tools/style-samples/extract-style-samples.mjs "/absolute/path/to/authorized-samples" 20
```

The directory path and sample text are not part of this public repo. Do not paste long sample passages into a new draft. The optional WRITING_STYLE_SAMPLE_DIR setting belongs in local configuration.
