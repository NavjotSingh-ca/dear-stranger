// Builds docs/index.html: one file with everything in it. Needs esbuild (npm install esbuild).
import { readFileSync as r, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
const { buildSync } = createRequire(process.env.ESBUILD ?? import.meta.url)("esbuild"),
  log = JSON.parse(r("src/lessons.json")).log;
const all = r("letters/first.txt", "utf8");
writeFileSync("site/.once.txt", all.slice(0, all.length / 3)); // the page repeats it three times itself
const js = buildSync({
  entryPoints: ["site/page.js"],
  bundle: true,
  minify: true,
  format: "esm",
  write: false,
  charset: "utf8",
  loader: { ".txt": "text" },
}).outputFiles[0].text.replaceAll("</script", "<\\/script");
const css = r("site/style.css", "utf8")
  .replace("PAGEFONT", r("site/page.woff2", "base64"))
  .replace("LETTERFONT", r("site/letter.woff2", "base64"));
mkdirSync("docs", { recursive: true });
writeFileSync("docs/.nojekyll", "");
copyFileSync("site/share.png", "docs/share.png"); // the picture shown when the address is shared
writeFileSync(
  "docs/index.html",
  r("site/page.html", "utf8")
    .replace("/*CSS*/", () => css)
    .replace("/*RULES*/", log[0].readings.toLocaleString("en"))
    .replace("/*JS*/", () => js),
);
