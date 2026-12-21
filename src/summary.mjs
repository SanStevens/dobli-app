import { displayRecord, recordsFor } from "./records.mjs";
import { structure } from "./writing.mjs";

const labels = {
  experience: "Experiência",
  skills: "Habilidades",
  education: "Formação",
  courses: "Cursos",
  projects: "Projetos",
};

// Never mine an unapproved import, a private gallery, a profile or another draft.
// Keep dates, qualifications, negations and other context attached to each record.
export function summarySources(data, goal, hidden = []) {
  const order =
    goal === "first"
      ? ["education", "projects", "skills", "courses", "experience"]
      : goal === "change"
        ? ["skills", "projects", "courses", "experience", "education"]
        : Object.keys(labels);
  const result = [];
  for (const key of order) {
    if (
      hidden.includes(key) ||
      (key === "courses" && hidden.includes("education"))
    )
      continue;
    const rows = recordsFor(data, key);
    const values = rows
      ? rows.map((row) => displayRecord(key, row))
      : [data[key]];
    const seen = new Set();
    for (const value of values) {
      const text = value?.trim();
      if (!text || seen.has(text)) continue;
      seen.add(text);
      result.push({ key, label: labels[key], text });
    }
  }
  return result;
}
function sentence(text) {
  const value = text.trim();
  if (!value) return "";
  return (
    value[0].toLocaleUpperCase("pt-BR") +
    value.slice(1) +
    (/[.!?…]$/.test(value) ? "" : ".")
  );
}

export function composeSummary(intro, chosen) {
  const parts = [sentence(intro)].filter(Boolean);
  const seen = new Set(parts);
  for (const item of chosen) {
    const id = sentence(item.text);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    // Do not convert a course or a student's area of interest into a job.
    const text = item.text.trim();
    if (item.key === "experience") {
      // Rewrite only fully understood activities. Other entries retain their wording.
      parts.push(structure(text) || text);
    } else parts.push(item.label + " · " + text);
  }
  return parts.join("\n");
}
