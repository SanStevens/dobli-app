import { validateRecord, displayRecord, asRows } from "./records.mjs";
const plain = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const clean = (s) =>
  s
    .trim()
    .replace(/^[•▪●]\s*/, "")
    .replace(/[ \t]+/g, " ");
const comparable = (s) =>
  clean(s).normalize("NFC").toLowerCase().replace(/[–—]/g, "-");
const monthNames = "jan fev mar abr mai jun jul ago set out nov dez".split(" ");
function date(s) {
  const m = plain(s.trim()).match(
    /^(?:(0?[1-9]|1[012]|jan(?:eiro)?|fev(?:ereiro)?|mar(?:co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?)\.?(?:\s+(?:de\s+)?|\/))?((?:19|20)\d{2})$/,
  );
  if (!m) return;
  if (!m[1]) return m[2];
  const month = Number(m[1]) || monthNames.indexOf(m[1].slice(0, 3)) + 1;
  return String(month).padStart(2, "0") + "/" + m[2];
}
function period(value) {
  const parts = plain(value)
    .replace(/^de\s+/, "")
    .split(/\s*[-–—]\s*|\s+(?:a|ate)\s+/);
  if (parts.length !== 2) return;
  const start = date(parts[0]),
    end = date(parts[1]);
  if (start && end) return { start, end };
  if (
    start &&
    /^(?:hoje|presente|atual|atualmente|o momento|em andamento)$/.test(parts[1])
  )
    return { start, current: true };
}
function tag(line, key) {
  const m = line.match(/^([^:：]{1,38})[:：]\s*(.+)$/);
  if (!m) return {};
  const label = plain(m[1].trim()),
    value = m[2].trim();
  const work = key === "experience";
  if (
    (work
      ? /^(empresa|empregador|local de trabalho|organizacao)$/
      : /^(instituicao|escola|universidade|faculdade|emissor|emitido por)$/
    ).test(label)
  )
    return { field: "org", value };
  if (
    (work
      ? /^(cargo|funcao|posicao)$/
      : /^(curso|titulo|certificado|formacao|certificacao)$/
    ).test(label)
  )
    return { field: "title", value };
  if (/^(periodo|datas|duracao)$/.test(label))
    return { field: "period", value };
  if (/^(inicio|data de inicio|admissao|emissao)$/.test(label))
    return { field: "start", value };
  if (/^(fim|termino|conclusao|data de termino|saida)$/.test(label))
    return { field: "end", value };
  return {};
}
// Only split whole entries, never a standalone date or repeated description.
function blocks(key, value) {
  const lines = value
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  if (["skills", "languages"].includes(key)) return lines.map((line) => [line]);
  const result = [];
  let group = [],
    labels = new Set();
  for (const line of lines) {
    const field = tag(clean(line), key).field;
    const start =
      /^(?:curso\b|treinamento\b|workshop\b|certificad[oa]\b|certificacao\b|bacharelado\b|graduacao\b|pos[- ]graduacao\b|licenciatura\b|ensino (medio|superior)|tecnic[oa] em\b|mba\b)/.test(
        plain(clean(line)),
      );
    if (
      group.length &&
      ((["org", "title"].includes(field) && labels.has(field)) ||
        (key !== "experience" && start && !field) ||
        (key === "experience" &&
          /\s·\s/.test(line) &&
          period(line.split(" · ").at(-1))))
    ) {
      result.push(group);
      group = [];
      labels = new Set();
    }
    group.push(line);
    if (field) labels.add(field);
  }
  if (group.length) result.push(group);
  if (
    ["courses", "certificates"].includes(key) &&
    lines.length > 1 &&
    lines.every(
      (l) =>
        /\b\d+\s*(h|horas)\b|\b(?:19|20)\d{2}$/.test(l) &&
        !date(l) &&
        !period(l) &&
        !tag(l, key).field,
    )
  )
    return lines.map((l) => [l]);
  return result;
}
function record(key, lines) {
  if (["skills", "languages"].includes(key)) return;
  const row = {},
    extra = [];
  for (const line of lines) {
    const { field, value } = tag(line, key);
    if (field && row[field]) return;
    if (field === "org" || field === "title") row[field] = value;
    else if (field === "start" || field === "end") {
      if (key === "certificates" && field === "end") return;
      if (field === "end" && /^(?:presente|atual|hoje)$/i.test(value))
        row.current = true;
      else if (date(value)) row[field] = date(value);
      else return;
    } else if (
      key !== "certificates" &&
      period(value || line) &&
      !row.start &&
      !row.end
    ) {
      Object.assign(row, period(value || line));
    } else if (field) return;
    else if (!row.title && key !== "experience" && !date(line))
      row.title = line;
    else if (key === "certificates" && !row.start && date(line))
      row.start = date(line);
    else extra.push(line);
  }
  if (key === "experience") {
    if (!row.title || !row.org) return;
    if (extra.length) row.description = extra.join("\n");
  } else if (extra.length || !row.title || !(row.org || row.start || row.end))
    return;
  if (
    (row.current && row.end) ||
    row.title.length > 180 ||
    row.org?.length > 180 ||
    validateRecord(key, row)
  )
    return;
  return row;
}
const signature = (lines) => lines.map(comparable).join("\n");
export function analyzeEntries(key, text, data, append) {
  if (
    ![
      "experience",
      "education",
      "courses",
      "certificates",
      "skills",
      "languages",
    ].includes(key) ||
    !text ||
    text.length > 60000
  )
    return null;
  const sections = blocks(key, text);
  if (sections.length > 150) return null;
  const seen = new Set();
  function identify(lines) {
    const row = record(key, lines.map(clean));
    const id = row ? displayRecord(key, row).split("\n") : lines;
    return { row, id: signature(id) };
  }
  if (append) {
    for (const lines of blocks(key, data[key] || ""))
      seen.add(identify(lines).id);
    for (const row of asRows(data, key))
      seen.add(signature(displayRecord(key, row).split("\n")));
  }
  const unique = [],
    rows = [],
    duplicates = [];
  for (const lines of sections) {
    const { row, id } = identify(lines);
    if (seen.has(id)) duplicates.push(lines[0]);
    else unique.push(lines.join("\n"));
    seen.add(id);
    rows.push(row);
  }
  return {
    duplicates,
    reduced: unique.join("\n"),
    rows: rows.length && rows.every(Boolean) ? rows : null,
  };
}
