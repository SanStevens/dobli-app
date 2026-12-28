// Keep the stored five-step scale compatible with earlier documents.
export const levelNames = [
  "Básico",
  "Pré-intermediário",
  "Intermediário",
  "Intermediário superior",
  "Avançado",
];
export const levelStyles = {
  pill: "Barra arredondada",
  line: "Linha fina",
  marker: "Com marcador",
  words: "Por escrito",
};
const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const tokens = levelNames.map(fold);
export function parseLevel(input) {
  const raw = input.trim();
  // Only a complete, explicit suffix is meaningful. Keep names such as HTML5.
  const emphasis = raw.match(/^(\*{1,2})([^*]+)\1$/);
  const parts = (emphasis?.[2] ?? raw).match(
    /^(.+?)\s*(?:[:–—]|\s+-|-+(?=\s*[1-5]\s*\/))\s*([^:–—]+)$/,
  );
  if (!parts) return;
  const suffix = parts[2]
    .trim()
    .replace(/^\*{1,2}([^*]+)\*{1,2}$/, "$1")
    .trim();
  const score = suffix.match(/^([1-5])\s*\/\s*5$/);
  const level = score ? Number(score[1]) : tokens.indexOf(fold(suffix)) + 1;
  if (!level || !parts[1].trim()) return;
  const title = parts[1].trim();
  const mark = emphasis?.[1] || "";
  return { title: mark + title + mark, level, label: levelNames[level - 1] };
}
export function levelText(value) {
  return value
    .split("\n")
    .map((line) => {
      const row = parseLevel(line);
      return row ? row.title + " · " + row.label : line;
    })
    .join("\n");
}
