# Strihy pre pletací stroj

Knitting pattern calculator for the Silver Reed SK155 and SK280 knitting machines.
Live at https://tomaskarolhoger.github.io/strihy-pletenie/

- `legacy/` is the current single-file tool. It is what GitHub Pages serves for now.
- `src/` is the Angular and Tailwind CSS app that will replace it step by step.

## Development

```bash
npm install
npm start      # http://localhost:4200
npm test
npm run build
```

Every pull request is tested and built. Every merge to `main` is published to GitHub Pages.
