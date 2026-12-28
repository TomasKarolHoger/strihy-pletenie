# KnitDraft

Knitting pattern calculator for the Silver Reed SK155 and SK280 knitting machines.
Live at https://tomaskarolhoger.github.io/strihy-pletenie/

- `src/` is the app, built with Angular and Tailwind CSS.
- `legacy/` is the original single-file tool. It is no longer published; a test uses it as the
  reference for the calculation.
- `src/app/feedback/` lets the user mark anything on the screen and send feedback about it.
  `google/` is the script that receives it.
- `src/app/pattern/` is the calculation. A test requires the same output as `legacy/`, so a change
  in the calculation has to be made in both.

## Development

```bash
npm install
npm start      # http://localhost:4200
npm test
npm run build
npm run e2e # clicks through the finished build
```

Every pull request is tested and built, and gets a preview at
`https://tomaskarolhoger.github.io/strihy-pletenie/pr-preview/pr-<number>/`, linked in a comment on
it. A preview keeps its own data and is removed when the pull request is closed. Every merge to
`main` is published. GitHub Pages serves the `gh-pages` branch, which only the workflow writes.
