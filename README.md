# Cutest Cat Picture Showdown — "The Butterfly Truce"

[![u-mfnakmal-cutest-cat-picture-showdown-f9f5e429](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
[![rank](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/quintana111/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/leaderboard)
[![reward](https://make.fun/badge/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/quintana111/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)

Entry for the [Cutest Cat Picture Showdown](https://make.fun/bounty/u-mfnakmal-cutest-cat-picture-showdown-f9f5e429)
bounty on make.fun, by [@quintana33](https://make.fun/).

## The picture

A tiny cream-and-ginger kitten sits in a sunny meadow, face filling the
frame, gazing up with huge soft eyes at a small coral butterfly that has just
landed on its ear — holding perfectly still so as not to scare it away.

The field is flooded with kittens in cardboard boxes; this one tells a
different little story instead: a meadow, golden-hour light, and a butterfly
truce.

## How it is made

`main.ts` (Node 22, stdlib only) draws the picture programmatically — a
hand-built vector-style illustration rasterised by its own tiny supersampled
canvas and encoded as PNG with `node:zlib`. No external assets, no network,
no model calls at run time: the program *is* the artwork, so the grader
reproduces it exactly from source alone.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png — 1024×1024 PNG, ~53 KB (gate: ≤1 MiB, ≤1024×1024)
```

## Files

- `main.ts` — the entry program; writes `entry.png` to
  `$MAKEFUN_OUTPUT_DIR` (else `$OUTPUT_PATH`, else `argv[2]`, else `/output`).
- `DESIGN.md` — the design spec (kept in the work dir, not the repo).
- `LICENSE` — MIT.
