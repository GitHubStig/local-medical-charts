# Small models

- **Status:** Open: 8 GB Macs and 12 GB graphics cards are untried with the
  default.

`medgemma2:e4b` is the app's default. At 7.9 GB loaded it won't fit an 8 GB Mac,
and only just fits a 12 GB graphics card; that card is untried with it.
`qwen3-vl:4b-instruct` (5.7 GB) is the smaller choice, but it returned no rows
on 5 of 24 real pages. The earlier default, `qwen3-vl:4b`, ran on an Apple
silicon Mac and a 12 GB NVIDIA card, but no longer works on current Ollama (see
[the models tried](../ocr-models.md)).

Run model comparisons one at a time, never in parallel.
