// The plain value remains the source for every renderer. Unknown or older
// text is kept verbatim. No company, role or date is inferred from it.
export const kinds = {
  experience: {
    label: "Experiências",
    one: "experiência",
    title: "Cargo ou função",
    org: "Empresa ou local de trabalho",
    current: "Ainda trabalho aqui",
    description: "O que você fazia?",
    period: true,
  },
  education: {
    label: "Formação",
    one: "formação",
    title: "Curso ou formação",
    org: "Escola ou faculdade",
    current: "Ainda estou estudando",
    period: true,
  },
  courses: {
    label: "Cursos",
    one: "curso",
    title: "Nome do curso",
    org: "Instituição",
    current: "Curso em andamento",
    period: true,
  },
  certificates: {
    label: "Certificados",
    one: "certificado",
    title: "Nome do certificado",
    org: "Quem emitiu?",
    date: "Emissão",
  },
  skills: {
    label: "Habilidades",
    one: "habilidade",
    title: "Habilidade",
    level: true,
  },
  languages: { label: "Idiomas", one: "idioma", title: "Idioma", level: true },
};
const join = (parts, separator = " · ") =>
  parts.filter(Boolean).join(separator);
export function displayRecord(key, item) {
  if (item.text !== undefined) return item.text;
  if (kinds[key].level)
    return item.title
      ? item.title + (item.level ? ": " + item.level + "/5" : "")
      : "";
  const { title, org, start, end, current, description } = item;
  const when = kinds[key].date
    ? start
    : current
      ? join([start, "Atual"], " – ")
      : start && end
        ? start + " – " + end
        : start
          ? "Início em " + start
          : end
            ? "Até " + end
            : "";
  return join([join([title, org, when]), description], "\n");
}
export const combined = (key, items) =>
  items.map((row) => displayRecord(key, row)).join("\n");
export function dateParts(s) {
  if (!s) return null;
  const m = s.match(/^(?:(0?[1-9]|1[0-2])\/)?((?:19|20)\d\d)$/);
  return m ? { year: +m[2], month: +m[1] || 0 } : null;
}
export function validateRecord(key, r) {
  if (typeof r.text === "string")
    return r.text.trim() ? "" : "Escreva um texto ou remova o item.";
  if (
    key === "experience"
      ? !r.title?.trim() && !r.org?.trim() && !r.description?.trim()
      : !r.title?.trim()
  )
    return key === "experience"
      ? "Informe onde trabalhou, sua função ou o que fazia."
      : "Preencha o primeiro campo.";
  const a = dateParts(r.start),
    b = dateParts(r.end);
  if ((r.start && !a) || (r.end && !b))
    return "Confira as datas. Use o ano ou mês e ano, como 2022 ou 03/2022.";
  if (
    a &&
    b &&
    (a.year > b.year ||
      (a.year === b.year && a.month && b.month && a.month > b.month))
  )
    return "O fim vem antes do início. Confira as datas.";
  return "";
}
export function chronological(rows) {
  const dated = rows.filter((r) => r.current || dateParts(r.start));
  const rank = (r) => {
    const date = dateParts(r.start);
    return (r.current ? 1000000 : 0) + (date ? date.year * 12 + date.month : 0);
  };
  const sorted = [...dated].sort((a, b) => rank(b) - rank(a));
  let i = 0;
  return rows.map((r) => (r.current || dateParts(r.start) ? sorted[i++] : r));
}
export function recordsFor(data, key) {
  const rows = data.records?.[key];
  return Array.isArray(rows) && rows.length && combined(key, rows) === data[key]
    ? rows
    : null;
}
export function asRows(data, key) {
  return recordsFor(data, key) || (data[key] ? [{ text: data[key] }] : []);
}
// Copy-on-write is important for document history and profile reuse.
export function setRecords(data, key, rows) {
  const metadata = { ...data.records };
  data[key] = combined(key, rows);
  if (rows.length && rows.some((r) => r.text === undefined))
    metadata[key] = rows;
  else delete metadata[key];
  if (Object.keys(metadata).length) data.records = metadata;
  else delete data.records;
}
export function setText(data, key, value) {
  const old = data[key] || "";
  if (value === old) return;
  const rows = Object.hasOwn(kinds, key) && recordsFor(data, key);
  if (rows) {
    const prefix = old + "\n";
    if (value.startsWith(prefix) && value.length > prefix.length)
      return setRecords(data, key, [
        ...rows,
        { text: value.slice(prefix.length) },
      ]);
    setRecords(data, key, []);
  }
  data[key] = value;
}
export function copyRecords(target, source, keys = Object.keys(kinds)) {
  for (const key of keys) {
    if (
      !Object.hasOwn(kinds, key) ||
      !target[key] ||
      target[key] !== source[key]
    )
      continue;
    const rows = recordsFor(source, key);
    if (rows) setRecords(target, key, rows);
  }
  return target;
}
// A remote copy may contain older or unexpected metadata. Never restore
// hidden items or values that disagree with the visible, approved text.
export function restoreRecords(target, stored) {
  for (const [key, kind] of Object.entries(kinds)) {
    const input = stored?.[key];
    if (!target[key] || !Array.isArray(input) || input.length > 1000) continue;
    const rows = [];
    for (const row of input) {
      if (!row || typeof row !== "object") break;
      const item = {};
      if (typeof row.text === "string") item.text = row.text;
      else {
        for (const field of ["title", "org", "start", "end", "description"]) {
          if (!(
            kind[field] ||
            (field === "start" && (kind.date || kind.period)) ||
            (field === "end" && kind.period)
          ))
            continue;
          if (
            typeof row[field] === "string" &&
            row[field] &&
            (field === "description" || !/[\r\n]/.test(row[field]))
          )
            item[field] = row[field];
        }
        if (kind.current && row.current === true) {
          item.current = true;
          delete item.end;
        }
        if (
          kind.level &&
          Number.isInteger(row.level) &&
          row.level >= 1 &&
          row.level <= 5
        )
          item.level = row.level;
      }
      if (validateRecord(key, item)) break;
      rows.push(item);
    }
    if (rows.length === input.length && combined(key, rows) === target[key])
      setRecords(target, key, rows);
  }
  return target;
}

// An older client can edit plain fields without updating the accompanying list.
export function backupFields(fields) {
  if (!fields?.records) return fields;
  const { records, ...plain } = fields;
  return restoreRecords(plain, records);
}
