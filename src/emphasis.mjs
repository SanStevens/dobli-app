export function runs(value) {
  const s = String(value ?? ""),
    out = [];
  let pos = 0;
  for (const m of s.matchAll(
    /(?<!\*)(\*{1,3})([^*\s](?:[^*\n]*?[^*\s])?)\1(?!\*)/gu,
  )) {
    if (pos < m.index) out.push({ text: s.slice(pos, m.index) });
    out.push({ text: m[2], bold: m[1].length > 1, italic: m[1].length !== 2 });
    pos = m.index + m[0].length;
  }
  if (pos < s.length) out.push({ text: s.slice(pos) });
  return out;
}
export function rich(value, esc) {
  return runs(value)
    .map(({ text, bold, italic }) => {
      let html = esc(text);
      if (italic) html = '<i style="font-style:italic">' + html + "</i>";
      if (bold) html = '<b style="font-weight:700">' + html + "</b>";
      return html;
    })
    .join("");
}
export function styleSelection(value, start, end, op) {
  const left = value.slice(0, start).lastIndexOf("\n") + 1,
    right = value.indexOf("\n", Math.max(start, end - 1));
  if (op === "bullet" || op === "number") {
    const rows = value.slice(left, right < 0 ? undefined : right).split("\n");
    let n = 0;
    const remove = rows
      .filter(Boolean)
      .every((x) => (op === "bullet" ? /^• /.test(x) : /^\d+\. /.test(x)));
    const replacement = rows
      .map((x) =>
        !x.trim()
          ? x
          : (remove ? "" : op === "bullet" ? "• " : ++n + ". ") +
            x.replace(/^(?:• |\d+\. )/, ""),
      )
      .join("\n");
    return [left, right < 0 ? value.length : right, replacement];
  }
  if (start === end) {
    start = left;
    end = right < 0 ? value.length : right;
  }
  const segment = value.slice(start, end);
  const result = segment
    .split("\n")
    .map((s) =>
      s.replace(
        /^(\s*(?:• |\d+\. )?)(.*?)(\s*)$/,
        (all, prefix, body, tail) => {
          if (!body) return all;
          const match = body.match(/^(\*{1,3})([^*]+)\1$/);
          if (!match && body.includes("*")) return all;
          const style = (match?.[1].length || 0) ^ (op === "bold" ? 2 : 1);
          const marks = "*".repeat(style);
          return prefix + marks + (match?.[2] || body) + marks + tail;
        },
      ),
    )
    .join("\n");
  return [start, end, result];
}
