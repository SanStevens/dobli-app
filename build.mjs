import { packedCatalog } from "./catalog-build.mjs";
import { build } from "esbuild";
import fs from "node:fs";
for (const entry of ["app", "admin"]) {
  let out = await build({
    target: "es2020",
    entryPoints: ["src/" + entry + ".js"],
    write: false,
    bundle: true,
    minify: true,
    loader: {
      ".gz": "binary",
      ".woff2": "dataurl",
      ".png": "dataurl",
      ".ttf": "binary",
      ".css": "text",
    },
    define: {
      CATALOG_DATA: JSON.stringify(packedCatalog()),
      TEST_MODE: JSON.stringify(process.env.TEST_MODE === "1"),
      OCR_WORKER: JSON.stringify(
        fs.readFileSync(
          "node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js",
          "utf8",
        ) +
          ";self.TesseractCore=TesseractCore;" +
          fs.readFileSync(
            "node_modules/tesseract.js/dist/worker.min.js",
            "utf8",
          ),
      ),
      PUBLISH_URL: JSON.stringify(process.env.EXPO_PUBLIC_DOBLI_URL || ""),
    },
  });
  let html =
    '<!DOCTYPE html><html lang="pt-BR"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dobli</title><body><main></main><script>' +
    out.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
    "</script></body></html>";
  fs.mkdirSync("build", { recursive: true });
  if (entry === "admin") {
    fs.writeFileSync("build/admin.html", html);
    continue;
  }
  fs.writeFileSync("build/index.html", html);
  fs.writeFileSync("bundle.js", "export default " + JSON.stringify(html));
}
