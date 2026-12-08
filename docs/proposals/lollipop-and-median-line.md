# "Distance from range" lollipop and median line

- **Status:** Parked by the owner, because each needs overlay code in all four
  chart libraries ([ADR 0017](../adr/0017-chart-features-from-flint.md)).

- **"Distance from range" lollipop:** a stem from the lab range's edge to each
  result outside it.
- **Median line:** an optional dashed "Your median" line in the large view,
  never replacing the reference band. Flint 1.2's `annotate-reference` draws
  one, but only through `mountChart` in Vega-Lite; the
  [bands feature request](flint-reference-bands.md) asks for it in every
  library's static output.
