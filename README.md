# Strihy pre pletací stroj

Knitting pattern calculator for the Silver Reed SK155 and SK280 knitting machines.
Live at https://tomaskarolhoger.github.io/strihy-pletenie/

- `legacy/` is the current single-file tool. It is what GitHub Pages serves for now.
- `src/` is the Angular and Tailwind CSS app that will replace it. Projects move to it with
  "Exportovať všetko" and "Importovať" in the Projekty window.
- `src/app/pattern/` is the calculation. A test requires the same output as `legacy/`, so a change
  in the calculation has to be made in both.

## Development

```bash
npm install
npm start      # http://localhost:4200
npm test
npm run build
```

The app under construction is published next to the current tool, at
https://tomaskarolhoger.github.io/strihy-pletenie/next/. It keeps its own data in the browser.

Every pull request is tested and built, and gets a preview at
`https://tomaskarolhoger.github.io/strihy-pletenie/pr-preview/pr-<number>/`, linked in a comment on
it. A preview keeps its own data and is removed when the pull request is closed. Every merge to
`main` is published. GitHub Pages serves the `gh-pages` branch, which only the workflow writes.
