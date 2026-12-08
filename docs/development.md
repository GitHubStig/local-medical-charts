# Development

How to run, check and update the project day to day. Why it's set up this way is
in the ADRs linked from each section.

## Two ways to run the app

|            | `deno task dev`                                        | `deno task desktop`                            |
| ---------- | ------------------------------------------------------ | ---------------------------------------------- |
| Runs in    | A normal browser, with live reload                     | The desktop window                             |
| Data       | Fake bindings with the fictional reports in `samples/` | Real bindings, SQLite in `.data/`              |
| Use it for | UI work, and anything an AI agent needs to see quickly | Checking the real storage, import and upgrades |

Both implement the same `DesktopBindings` contract (`desktop/contract.ts`), and
the same contract tests run against both (`desktop/contract_suite.ts`), so the
fake can't quietly drift from the real thing
([ADR 0008](adr/0008-bindings-contract-and-fake.md)). Add `?empty` to the dev
URL to start with no reports.

### App name and icon

The desktop window's name and Dock icon come from `desktop.app` in `deno.json`
(`name`, and `icons.macos` pointing at `desktop/icon.png`). Deno 2.9 reads it
for `deno task desktop` too, not only for packaged builds. The icon is the
in-app logo (`app/src/components/AppLogo.vue`) in its light-mode colours: a
1024×1024 PNG, transparent outside the rounded square, which is 824×824 in the
middle so it sits at the same size as other Dock icons. Redraw it when the logo
changes. Windows (`.ico`) and Linux icons aren't set up.

## Checks

Before a change is done:

```sh
deno fmt
deno lint
deno task test
deno task build
deno task classes
```

`deno task classes` runs the same check as the Tailwind VS Code extension's
`suggestCanonicalClasses` warning over every `.vue` file (see
[Styling](#styling)); `deno task classes --write` rewrites what it finds.

### Type checking

`vue-tsc` doesn't run under Deno. Type-check TypeScript modules with `tsc`
against `app/tsconfig.json` where it matters; `.vue` files are checked by the VS
Code Vue extension.

### Checking the UI

- **In a browser:** run `deno task dev` and look at the change at
  <http://127.0.0.1:5170/>. The port is fixed (`strictPort`), so if another
  program holds it, the task stops with an error instead of moving. A headless
  Chromium or Edge driven over the DevTools protocol works well for scripted
  checks. The fake bindings behave like the real ones, because the same contract
  tests run against both (`desktop/contract_suite.ts`).
- **In the desktop window:** the window is WebKit and can't be driven over
  DevTools. To check the real bindings, run a small desktop app from inside the
  repo tree that uses `createBindings` with an in-memory store.

### Where tests live

`deno task test` runs the tests in `src/` and `desktop/`. Tests for the app's
plain TypeScript modules (`app/src/lib/*`) live in `desktop/*_test.ts` so they
run with the rest. Deno's convention is `name_test.ts` beside the code; this
layout was kept on purpose. The task runs test modules in parallel; tests within
one module still run sequentially. Keep independent suites in separate modules
so Deno can run them concurrently.

## Styling

The app uses Tailwind 4 ([ADR 0006](adr/0006-vue-with-vite-under-deno.md)).
Class names are written in Tailwind's canonical form, the one the Tailwind VS
Code extension suggests:

- **Sizes and spacing use the spacing scale.** `--spacing` is 0.25rem (4 px), so
  880 px is `max-w-220`, 38 px is `h-9.5` and 3 px is `p-0.75`. To turn pixels
  into a scale value, divide by 4.
- **Brackets only when nothing else fits**, such as `text-[13px]` (between
  `text-xs` and `text-sm`) or `rounded-[9px]`.
- **Current names, not older aliases**: `wrap-break-word`, not `break-words`.

The root font size is left at the browser default, so scale values map to pixels
exactly.

## Local data

`.data/` holds everything real on this machine. Git ignores everything in it
except an empty `.gitkeep`, so the folder exists in a fresh clone.

| Path                                      | What it is                                                                                                                                                                                                            |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.data/medical-charts.db`, `-wal`, `-shm` | The desktop app's database during development (`MEDICAL_CHARTS_DATA_DIR=.data` in the `desktop` task). A packaged app uses the OS app-data folder instead, e.g. `~/Library/Application Support/Local Medical Charts`. |
| `.data/pipeline/reports/`                 | Report PDFs for the command-line pipeline                                                                                                                                                                             |
| `.data/pipeline/images/`                  | Page images from `deno task extract`                                                                                                                                                                                  |
| `.data/pipeline/readings/`                | Page readings and merged reports from `deno task ocr`                                                                                                                                                                 |

- **Resetting the database:** quit the app, then delete `medical-charts.db`
  together with its `-wal` and `-shm` files. The `-wal` file can hold most of
  the recent changes, so never delete one without the others.
- **Don't delete all of `.data/` to reset:** that also deletes the pipeline's
  reports and readings.
- Everything here is real personal data; see the rules in `AGENTS.md` and
  [ADR 0013](adr/0013-fictional-data-only.md).

## Versions during development

Until the app is complete, everything stays at **version 1**: the report JSON
format (`SCHEMA_VERSION` in `src/schema.ts`) and the database
(`desktop/store/db-migrations.ts`). Change them in place instead of adding
migrations, then reset local data
([ADR 0004](adr/0004-versions-stay-at-1-until-release.md)):

- **Database changed:** delete the development database (see
  [Local data](#local-data)) and relaunch `deno task desktop`. An out-of-date
  development database stops with an error saying so.
- **Report format changed:** regenerate reports with
  `deno task ocr --merge-only` (or run the OCR again if page files changed),
  then re-import them.

Migrations start from version 2, after release.

## Dependencies and supply-chain safety

Malicious package versions (for example the Shai-Hulud npm worm) usually spread
through a freshly published patch release that installs automatically and runs
an install script. This repo is set up so that can't happen silently
([ADR 0018](adr/0018-supply-chain-safety-without-minimum-age.md)):

| Protection         | Where                                     | What it does                                                                                |
| ------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| Exact versions     | `deno.json` `imports`, `app/package.json` | No `^` or `~` ranges, so a direct dependency never moves on its own                         |
| Lockfile           | `deno.lock`                               | Pins every package, including indirect ones, with an integrity hash                         |
| Frozen lockfile    | `deno.json` `"lock": { "frozen": true }`  | An install that would change `deno.lock` fails instead of updating it                       |
| No install scripts | Deno default                              | Deno never runs npm `postinstall` scripts unless `--allow-scripts` is passed. Don't pass it |
| npm fallback       | `app/.npmrc`                              | If someone runs npm anyway: no install scripts, no saved ranges                             |

**Always install with `deno install`.** npm ignores `deno.lock`, so
`npm install` would resolve every indirect dependency afresh.

### Updating dependencies

Updates are deliberate. The trade-off for the protections above is that you run
these steps yourself:

1. **See what's newer.**
   ```sh
   deno outdated
   ```
2. **Update.** `--frozen=false` is required: it's the explicit permission to
   change `deno.lock`.
   ```sh
   deno update --latest --frozen=false             # everything
   deno update --latest --frozen=false npm:vite    # or one package
   ```
   Versions stay exact. For `app/package.json` you can also edit a version by
   hand, then run `deno install --frozen=false`.

   If you forget `--frozen=false`, the command fails _after_ already writing the
   new version into `deno.json` or `app/package.json`, leaving them out of step
   with `deno.lock`. Rerun it with `--frozen=false`, or `git checkout` the file.
3. **Review the lockfile diff** before committing. It shows every package that
   changed, including indirect ones you never chose.
   ```sh
   git diff deno.lock
   ```
   Be suspicious of unexpected new packages, and read the changelog of anything
   with a major version bump or published in the last few days.
4. **Check nothing broke.**
   ```sh
   deno task test
   deno task build
   ```
   Before checking in `deno task dev`, delete `app/node_modules/.vite`, or the
   dev server keeps the old versions
   ([stale dev server](#stale-dev-server-after-an-update)).
5. **Commit** `deno.json`, `app/package.json` and `deno.lock` together.

## Chart themes

The Chart theme dropdown lists App and every theme the installed Flint ships. A
theme shows in a chart library only where Flint styles that library's charts for
it ([ADR 0016](adr/0016-flint-chart-themes.md)). With flint-chart 1.2.1 that's
Vega-Lite and Plotly; ECharts and Chart.js keep the App look.

### After updating Flint or a chart library

1. Update as in [Updating dependencies](#updating-dependencies), then run
   `deno task test`.
2. `desktop/chart-themes_test.ts` checks which libraries each theme applies to,
   and fails on purpose when that changes:
   - **"Flint now themes ECharts" (or Chart.js):** give that library's overlay
     the themed branch below, then move the library to the supported list in the
     test.
   - **"Flint no longer themes …":** the charts already fall back to the App
     look, so only the test needs updating. Check Flint's release notes for why.
3. New themes need nothing: they appear in the dropdown and the same test covers
   them. A theme Flint removes shows as App.
4. Check the themes by eye (below).

### Giving an overlay the themed branch

`vega-lite-spec.ts` and `plotly-spec.ts` are the examples. When the library's
`supportsTheme(theme)` is true:

- Pass the theme to Flint with `withTheme`.
- Build the overlay's colours with `themePalette`, from the background, font and
  line colour in Flint's output.
- Stop overriding what the theme sets: the background, font, line colour and
  weight, and axis styling (grid, axis lines, tick and label colours and sizes).
- Keep the app's rules: flagged results in the palette's `critical` colour,
  hollow markers for bounds, the reference bands and their edges, and the shared
  axes' tick values with every tick labelled. A theme can thin ticks
  (Vega-Lite's `tickCount`) or hide axis lines under the bands, so check both.
- App must look exactly as before; the "naming the app theme changes nothing"
  test checks that.

### Checking themes by eye

In `deno task dev`, for each theme in each library that supports it:

- Look at the cards and the large view, in light and dark mode.
- Flagged results are red, bounds are hollow, the reference bands and the
  theme's axis lines are visible, every date and value on the axes is labelled,
  and the latest range label is readable.
- Theme fonts scale with the chart, so judge label sizes in the large view
  rather than in a narrow window.

## Known workarounds

### Bytes across the bindings

A `Uint8Array` crosses the desktop bindings intact only as an argument of its
own, or as a result. Nested inside an object it arrives as a plain object of
numbered keys. That's why uploads are sent as `startImport(files, bytes)`, with
the bytes beside the file details rather than inside them.

### Webview storage

The desktop window's address gets a new port every launch, so `localStorage`
doesn't persist between launches. Settings live in SQLite instead.

### Stale dev server after an update

Vite prebundles the app's dependencies into `app/node_modules/.vite` and
rebuilds them when a lockfile changes, but it only knows npm's, yarn's, pnpm's
and bun's lockfiles, not `deno.lock`. After a dependency update, `deno task dev`
can keep serving the old version for as long as its files are still on disk:
comparing flint-chart 1.0.0 with 1.1.0 once compared 1.1.0 with itself. Delete
`app/node_modules/.vite` after updating, and check which version the dev server
picked up in `app/node_modules/.vite/deps/_metadata.json`. `deno task build`
doesn't use this cache.

### Ollama replies

The client in `src/ollama.ts` guards against several things Ollama and some
models do:

- MLX models don't stop at `num_ctx`, and some models repeat rows forever.
  Replies are streamed, capped, and stopped when they start repeating.
- Ollama can leave a finished reply's stream open. A reply that has started but
  sends nothing for 3 minutes is given up, not retried.
- Some models put the formatted reply in `thinking` instead of `content`, or
  think even when told not to. The client falls back to `thinking`, and Test
  connection in Settings reads its test page through the same client.

### npm `zod` for the app's editor types

The pipeline uses Zod from JSR (`jsr:@zod/zod`). The VS Code Vue extension can't
resolve JSR packages, so report types imported into the app through
`src/schema.ts` would silently become `any`
([ADR 0006](adr/0006-vue-with-vite-under-deno.md)). As a workaround:

- `app/package.json` has npm `zod` as a **devDependency, used for types only**,
  from the same source repository and version as the JSR package, and never
  bundled.
- `app/tsconfig.json` maps `@zod/zod` to it with `paths`.

**To remove it** once the Vue extension (or TypeScript) can resolve JSR
packages: delete the `paths` entry and the `zod` devDependency, run
`deno install --frozen=false`, and check that report types in a `.vue` file
still show real types rather than `any`. Keep both zod versions in step until
then.
