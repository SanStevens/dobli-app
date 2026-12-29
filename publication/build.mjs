import { host, previewDefine } from "./preview-build.mjs";
import { build } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const embed = (file, mime) =>
  "data:" + mime + ";base64," + readFileSync(file).toString("base64");
const font = (name) =>
  embed(
    "node_modules/@fontsource-variable/" +
      name +
      "/files/" +
      name +
      "-latin-wght-normal.woff2",
    "font/woff2",
  );
const output = host ? "build/preview" : "build/worker";
mkdirSync(output, { recursive: true });
await build({
  entryPoints: ["publication/editor.mjs"],
  bundle: true,
  format: "esm",
  target: "es2022",
  outfile: output + "/editor.mjs",
  define: previewDefine,
});
if (!host)
  await build({
    entryPoints: ["publication/worker.mjs"],
    bundle: true,
    minify: true,
    format: "esm",
    target: "es2022",
    define: {
      DOBLI_GATE_ASSETS: JSON.stringify({
        inter: font("inter"),
        title: font("plus-jakarta-sans"),
        mascot: embed("assets/poses/mostrar.webp", "image/webp"),
      }),
    },
    outfile: "build/worker/reader.mjs",
  });
const data = readFileSync(
  host ? output + "/index.html" : "build/online/index.html",
);

const manifest = {};
// Each asset remains below 4 MiB even when transported as Base64.
for (let i = 0; i < 4; i++) {
  const size = Math.ceil(data.length / 12) * 3;
  const part = data.subarray(i * size, (i + 1) * size),
    name = "/dobli-" + i + ".bin";
  manifest[name] = {
    hash: createHash("sha256").update(part).digest("hex").slice(0, 32),
    size: part.length,
  };
}
writeFileSync(output + "/manifest.json", JSON.stringify(manifest));
