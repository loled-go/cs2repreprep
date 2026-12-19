import { build } from "esbuild";
import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
await mkdir("docs", { recursive: true });
for (const name of ["avatar", "lobby", "outpost", "docks"])
  await copyFile(`public/${name}.jpg`, `docs/${name}.jpg`);
await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "jsx",
    contents: `import {createRoot} from 'react-dom/client';import Page from './src/app/page';createRoot(document.getElementById('app')).render(<Page/>);`,
  },
  jsx: "automatic",
  bundle: true,
  minify: true,
  define: {
    "process.env.NEXT_PUBLIC_STATIC": '"yes"',
    "process.env.NODE_ENV": '"production"',
  },
  outfile: "docs/game.js",
});
await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "css",
    contents: (await readFile("src/app/globals.css", "utf8")).replaceAll(
      /url\((["'])\//g,
      "url($1./public/",
    ),
  },
  loader: { ".woff2": "dataurl", ".woff": "dataurl", ".jpg": "file" },
  assetNames: "[name]",
  bundle: true,
  minify: true,
  outfile: "docs/game.css",
});
await writeFile("docs/.nojekyll", "");
await writeFile(
  "docs/index.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>STRIKE — Tactical FPS</title><link href="./game.css" rel="stylesheet"></head><body><div id="app"></div><script src="./game.js"></script></body></html>`,
);
