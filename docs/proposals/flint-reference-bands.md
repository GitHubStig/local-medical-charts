# Flint feature request: reference bands

- **Status:** Drafted, not posted; parked by the owner. Rewritten against
  flint-chart 1.2.1.

A draft issue for
[microsoft/flint-chart](https://github.com/microsoft/flint-chart/issues), not
yet posted. Flint 1.2 can already draw the bands the app needs
(`annotate-region`, open limits included) and a median line
(`annotate-reference`), but only through `mountChart`, and only in Vega-Lite. If
the plain `assemble*` functions drew them on every backend, the band part of
each chart library's overlay in `app/src/lib/charts/` could go
([ADR 0010](../adr/0010-flint-chart-spec.md)), and the median line in
[lollipop and median line](lollipop-and-median-line.md) would need no overlay
code ([ADR 0017](../adr/0017-chart-features-from-flint.md)). The hollow markers
and the shared axes stay overlays either way, so this alone doesn't unblock
[chart interactivity](chart-interactivity.md).

Before posting:

- Post it from the owner's GitHub account.
- Once this repo is public, link to `app/src/lib/charts/` as a working example
  of the overlays.
- Check the example renders as expected in Flint's playground.

---

**Title:** Draw `annotate-region` and `annotate-reference` in static output, on
every backend

**What I'm building**

A local app that charts lab results over time. Every chart is a Flint
`Line Chart`, compiled with `assembleVegaLite`, `assembleECharts`,
`assembleChartjs` or `assemblePlotly` (switchable at runtime), using flint-chart
1.2.1. Behind each line, the chart shades the lab's reference range, so a
reading outside it stands out. The range can change from one reading to the next
(a different lab), so one chart has several bands side by side, and a band can
be open on one side: a range printed as `< 5.2` has only an upper limit.

**What 1.2 already does**

`annotate-region` with both `x` and `y` draws exactly this: a box under the
line, with `null` for an open limit. `annotate-reference` would give an optional
"your median" line. Both are applied by the interactive runtime after the chart
is drawn, so the `assemble*` functions leave them out and warn
`updates-not-compiled`, and the other backends' renderers report them as
unsupported.

**Current workaround**

After `assemble*`, each backend gets its own overlay for the bands: extra layers
in Vega-Lite, `markArea` and `markLine` in ECharts, layout `shapes` in Plotly,
and a plugin in Chart.js. They work, but they're four implementations of one
idea, and each needs to know its library's scales and layout, which is what
Flint otherwise hides.

**What I'm asking for**

`input.updates` containing `annotate-region` and `annotate-reference` compiled
into the output of every `assemble*` function, drawn as `mountChart` draws them
in Vega-Lite:

```ts
updates: [{
  id: "lab-ranges",
  ops: [
    {
      op: "annotate-region",
      name: "northside",
      value: { x: [Date.UTC(2024, 10, 1), Date.UTC(2025, 6, 1)], y: [11.5, 16] },
    },
    {
      op: "annotate-region",
      name: "harbour",
      value: { x: [Date.UTC(2025, 6, 1), Date.UTC(2026, 3, 1)], y: [null, 15.5] },
    },
    { op: "annotate-reference", name: "median", value: { y: 12.35, text: "Median" } },
  ],
}],
```

**Example data (made up)**

| Date        | Value (g/dL) | Lab range |
| ----------- | ------------ | --------- |
| 12 Nov 2024 | 12.5         | 11.5–16   |
| 20 May 2025 | 12.2         | 11.5–16   |
| 3 Oct 2025  | 11.7         | 12–15.5   |
| 18 Mar 2026 | 12.5         | 12–15.5   |

I'm happy to try a build against all four backends.
