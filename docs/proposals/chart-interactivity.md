# Chart interactivity from Flint

- **Status:** Waiting on Flint; checked against flint-chart 1.2.1.

In 1.1 each library's interactive renderer is exported
(`createVegaInteractiveRenderer` and the others), and every chart gets a
nearest-mark tooltip, legend dimming and zoom by default. Both still take the
chart input and draw it themselves, and other libraries still ignore
interactions, so the points below stand.

1.2 lets `mountChart` take renderers of the app's own (`renderers`), but a
renderer is handed the chart input, not the assembled spec, so wrapping one
still leaves nowhere to add the overlays. Its `annotate-region` and
`annotate-reference` would draw the reference bands and a median line, but only
inside `mountChart` and only in Vega-Lite
([the bands feature request](flint-reference-bands.md)).

Flint 1.0 adds interactions: click and hover highlight, brushing, zoom and pan,
annotations, and linked charts. Under
[ADR 0017](../adr/0017-chart-features-from-flint.md) the app would take them as
they come, in the libraries Flint supports. Today they can't be used without
losing what a lab chart must show.

- **Flint renders the chart itself.** Interactions come through `mountChart`
  (`flint-chart/interactive`), which takes the chart input, assembles it and
  draws it. There's no step between assembling and drawing where the overlays in
  `app/src/lib/charts/` could add the reference bands, the hollow markers for
  bounds and the shared axes. The Vega-Lite renderer it uses isn't exported, so
  it can't be attached to the view the app draws either.
- **Vega-Lite only.** ECharts, Chart.js and Plotly draw the chart static and
  report an `interactions_ignored` warning.
- **What would unblock it:** a hook in `mountChart` to change the assembled spec
  before it's drawn, so the overlays come along as they are. Reference bands in
  Flint ([the bands feature request](flint-reference-bands.md)) aren't enough on
  their own: the hollow markers and the shared axes are overlays too.
- **Worth having once it works:** hover highlight on a reading and zoom on the
  large chart, once years of results crowd the axis. Not brushing or linked
  charts: one test per chart doesn't need them.
