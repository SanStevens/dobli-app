import { host, previewDefine } from "./publication/preview-build.mjs";
import { packedCatalog } from "./catalog-build.mjs";
import { build } from "esbuild";
import fs from "node:fs";
// Bundle the renderer once in the standalone HTML, without external scripts.
const printBundle = await build({
  stdin: {
    contents:
      'export {generate} from "./src/pdf";export {generateCustom} from "./src/pdf-custom";',
    resolveDir: process.cwd(),
  },
  target: "es2020",
  write: false,
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "printAPI",
  loader: { ".ttf": "binary" },
});
const factory =
  "function dobliPrintFactory(){" +
  printBundle.outputFiles[0].text +
  "\nreturn printAPI;}\n";
// Include offline notices with the data used by the local field helpers.
const fieldNotices = [
  fs.readFileSync("docs/municipios-LICENSE.txt", "utf8"),
  fs.readFileSync("docs/iso-codes.txt", "utf8"),
  "estados-cidades · MIT · Airton Espindola",
  "libphonenumber-js",
  fs.readFileSync("node_modules/libphonenumber-js/LICENSE", "utf8"),
  "libphonenumber metadata",
  fs.readFileSync("node_modules/libphonenumber-js/LICENSE.Apache", "utf8"),
]
  .join("\n")
  .replace(/--/g, "- -");
const webPublish = process.env.DOBLI_PUBLICATION_STAGE === "enabled";
if (webPublish && process.env.EXPO_PUBLIC_DOBLI_URL)
  throw Error("Escolha um único serviço de publicação.");
for (const entry of webPublish || host ? ["app"] : ["app", "admin"]) {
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
      ".webp": "dataurl",
      ".ttf": "binary",
      ".css": "text",
    },
    banner: entry === "app" ? { js: factory } : {},
    plugins:
      entry === "app"
        ? [
            {
              name: "offline-pdf",
              setup(b) {
                b.onResolve({ filter: /^\.\/pdf(-custom)?$/ }, (args) => ({
                  path: args.path,
                  namespace: "offline-pdf",
                }));
                b.onLoad({ filter: /.*/, namespace: "offline-pdf" }, (args) => {
                  const method = args.path.endsWith("custom")
                    ? "generateCustom"
                    : "generate";
                  return {
                    contents:
                      'import {requestPrint} from "./src/print-client";export const ' +
                      method +
                      '=(...args)=>requestPrint("' +
                      method +
                      '",args);',
                    resolveDir: process.cwd(),
                  };
                });
              },
            },
          ]
        : [],
    define: {
      ...previewDefine,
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
      PUBLICATION_ENABLED: JSON.stringify(webPublish),
      PUBLISH_URL: JSON.stringify(process.env.EXPO_PUBLIC_DOBLI_URL || ""),
    },
  });
  let html =
    '<!DOCTYPE html><html lang="pt-BR"><meta charset=utf-8>' +
    (entry === "app" ? '<meta name="color-scheme" content="only light">' : "") +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Dobli</title><body><main></main><script>' +
    out.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
    "</script><!--" +
    fieldNotices +
    "--></body></html>";
  fs.mkdirSync("build", { recursive: true });
  if (host) {
    fs.mkdirSync("build/preview", { recursive: true });
    fs.writeFileSync(
      "build/preview/index.html",
      html.replace("<title>Dobli", "<title>Dobli · Teste 5.13.6"),
    );
    continue;
  }
  if (webPublish) {
    fs.mkdirSync("build/online", { recursive: true });
    fs.writeFileSync("build/online/index.html", html);
    continue;
  }
  if (entry === "admin") {
    fs.writeFileSync("build/admin.html", html);
    continue;
  }
  fs.writeFileSync("build/index.html", html);
  fs.writeFileSync("bundle.js", "export default " + JSON.stringify(html));
}
