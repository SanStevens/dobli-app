import { checkField } from "./smart.mjs";
import { reviewItems } from "./text.mjs";
import { combined, displayRecord, recordsFor, kinds } from "./records.mjs";
import { contactLink, linkId } from "./import-links.mjs";
import { analyzeEntries } from "./import-entries.mjs";
import { publicWorks } from "./works.mjs";

const labels = {
  name: "Nome",
  role: "Profissão ou área",
  bio: "Resumo",
  email: "E-mail",
  contact: "Telefone",
  city: "Cidade",
  experience: "Experiência",
  education: "Formação",
  courses: "Cursos",
  certificates: "Certificados",
  skills: "Habilidades",
  languages: "Idiomas",
  projects: "Projetos",
  networks: "Redes e sites",
  linkedin: "LinkedIn",
};
const clean = (s) =>
  s
    .trim()
    .normalize("NFC")
    .replace(/[ \t]+/g, " ")
    .toLocaleLowerCase("pt-BR");
const sensitive =
  /(?:\b(?:cpf|rg|cnh|pis|ctps)\b[ .:º#-]*(?:n[º°o.]?\s*)?\d{3}|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b(?:data de nascimento|nascid[oa] em)\s*[:\-]?\s*\d)/i;
const placeholder =
  /(?:^|\n)\s*(?:seu nome(?: completo)?|nome e sobrenome|sua profiss[aã]o|escreva aqui|insira aqui|texto de exemplo|lorem ipsum\b[^\n]*|\[\s*(?:nome|cargo|empresa|data)\s*\])\s*(?:$|\n)/i;

// Never drop a single repeated date, employer or duty from a multi-line job.
function duplicate(key, value, rows) {
  if (value.length > 60000) return;
  if (rows) {
    const seen = new Set(),
      unique = [];
    let index;
    for (const [i, row] of rows.entries()) {
      const id = JSON.stringify(
        Object.entries(row).sort(([a], [b]) => a.localeCompare(b)),
      );
      if (seen.has(id)) index ??= i;
      else unique.push(row);
      seen.add(id);
    }
    if (index !== undefined)
      return { index, proposal: { rows: unique, text: combined(key, unique) } };
    return;
  }
  if (["skills", "languages"].includes(key)) {
    const separator = value.includes("\n")
      ? "\n"
      : value.includes(";")
        ? ";"
        : ",";
    const seen = new Set(),
      unique = [];
    for (const part of value.split(separator)) {
      const id = clean(part);
      if (id && seen.has(id)) continue;
      unique.push(part);
      seen.add(id);
    }
    const text = unique.join(separator);
    if (text !== value) return { proposal: { text } };
    return;
  }
  if (
    [
      "experience",
      "education",
      "courses",
      "certificates",
      "bio",
      "projects",
    ].includes(key)
  ) {
    const lines = value.trim().split("\n");
    if (lines.length % 2 === 0) {
      const half = lines.slice(0, lines.length / 2).join("\n");
      if (
        half.length >= 8 &&
        /\p{L}/u.test(half) &&
        half === lines.slice(lines.length / 2).join("\n")
      )
        return { proposal: { text: half } };
    }
    if (analyzeEntries(key, value, {}, false)?.duplicates.length) return {};
  }
}

export function reportFor({ data, portfolio = false, hidden = [], goal = "" }) {
  const omit = new Set(portfolio ? hidden : []);
  if (omit.has("education")) {
    omit.add("courses");
    omit.add("certificates");
  }
  const doc = { ...data, gallery: data.gallery || [] };
  publicWorks(doc, [...omit]);
  for (const key of omit) delete doc[key];
  const items = [];
  function add(kind, key, msg, action, extra = {}) {
    if (omit.has(key)) return;
    items.push({ kind, key, label: labels[key], msg, action, ...extra });
  }
  const hasLink = [doc.linkedin, ...(doc.networks || "").split("\n")].some(
    (v) => v && contactLink(v),
  );
  for (const hint of reviewItems(doc)) {
    if (
      hint.code === "missingContact" &&
      (hasLink || (omit.has("email") && omit.has("contact")))
    )
      continue;
    if (hint.code === "missingContact" && omit.has("email")) {
      add(
        "idea",
        "contact",
        "Se quiser receber respostas, inclua um contato.",
        "Ver telefone",
      );
      continue;
    }
    const rows = recordsFor(doc, hint.key);
    const index = rows?.findIndex((row) =>
      reviewItems({ [hint.key]: displayRecord(hint.key, row) }).some(
        (h) => h.code === hint.code && h.key === hint.key,
      ),
    );
    add(hint.kind, hint.key, hint.msg, hint.action, {
      index: index >= 0 ? index : undefined,
    });
  }
  const linesSeen = new Map();
  for (const key of [
    "bio",
    "experience",
    "education",
    "courses",
    "certificates",
    "projects",
  ]) {
    for (const line of (doc[key] || "").split("\n")) {
      const text = line
        .toLowerCase()
        .replace(/[*•]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (text.length < 14 || !/[a-z]/.test(text)) continue;
      const previous = linesSeen.get(text);
      if (previous && previous !== key) {
        add(
          "check",
          key,
          "Um trecho também aparece em " + labels[previous] + ".",
          "Conferir repetição",
        );
        break;
      }
      linesSeen.set(text, key);
    }
  }
  if (doc.linkedin?.trim()) {
    if (checkField("linkedin", doc.linkedin).issue)
      add(
        "check",
        "linkedin",
        "Confira se o endereço leva ao seu perfil no LinkedIn.",
        "Revisar LinkedIn",
      );
  }
  const networkIds = new Set();
  const profile = doc.linkedin && contactLink(doc.linkedin);
  if (profile) networkIds.add(linkId(profile));
  for (const line of (doc.networks || "").split("\n").filter((x) => x.trim())) {
    const link = contactLink(line);
    if (
      !link ||
      checkField("networks", line).issue ||
      (/^(?:www\.)?(?:instagram\.com|github\.com|linkedin\.com|wa\.me|tiktok\.com)$/.test(
        link.hostname,
      ) &&
        /^\/(?:in\/?|@|55)?$/.test(link.pathname))
    ) {
      add(
        "check",
        "networks",
        "Um endereço parece incompleto. Confira o perfil ou site.",
        "Revisar redes",
      );
      break;
    }
    if (networkIds.has(linkId(link))) {
      add(
        "check",
        "networks",
        "O mesmo endereço aparece mais de uma vez.",
        "Revisar redes",
      );
      break;
    }
    networkIds.add(linkId(link));
  }

  const hiddenEmail = omit.has("email") && data.email?.trim().toLowerCase();
  const hiddenPhone = omit.has("contact") && data.contact?.replace(/\D/g, "");
  const privateText = (text) =>
    sensitive.test(text) ||
    (hiddenEmail &&
      hiddenEmail.length > 4 &&
      text.toLowerCase().includes(hiddenEmail)) ||
    (hiddenPhone &&
      hiddenPhone.length >= 8 &&
      text.replace(/\D/g, "").includes(hiddenPhone));
  if (doc.works?.length && !omit.has("projects")) {
    // Keep indices from the editor, including gaps left by unselected projects.
    for (const [index, work] of (data.workGroups || []).entries()) {
      if (!work.show) continue;
      const value = work.title + "\n" + work.description;
      if (privateText(value))
        add(
          "privacy",
          "workGroups",
          "Confira se quer mostrar os dados pessoais neste projeto.",
          "Revisar projeto",
          { index, label: "Projeto com fotos" },
        );
      else if (placeholder.test(value))
        add(
          "check",
          "workGroups",
          "Parece que ficou um texto de exemplo.",
          "Revisar projeto",
          { index, label: "Projeto com fotos" },
        );
    }
  }
  for (const key of Object.keys(labels)) {
    const value = doc[key];
    if (!value?.trim()) continue;
    const rows = Object.hasOwn(kinds, key) ? recordsFor(doc, key) : null;
    const indexFor = (test) =>
      rows?.findIndex((row) => test(displayRecord(key, row)));
    if (privateText(value))
      add(
        "privacy",
        key,
        "Pode haver um dado pessoal ou contato oculto neste campo. Confira antes de compartilhar.",
        "Conferir trecho",
        { index: indexFor(privateText) },
      );
    if (placeholder.test(value))
      add(
        "check",
        key,
        "Parece que ficou um texto de exemplo.",
        "Revisar texto",
        { index: indexFor((t) => placeholder.test(t)) },
      );
    const repeated = duplicate(key, value, rows);
    if (repeated)
      add(
        "check",
        key,
        "Encontrei uma possível repetição.",
        repeated.proposal ? "Comparar versões" : "Conferir trechos",
        repeated,
      );
  }
  const jobs = recordsFor(doc, "experience");
  const incomplete = jobs?.findIndex(
    (row) => !row.text && (!row.org || !row.description),
  );
  if (incomplete >= 0) {
    const row = jobs[incomplete];
    add(
      "idea",
      "experience",
      !row.org
        ? "Se quiser, informe onde trabalhou."
        : "Conte uma atividade que realizou nessa função.",
      "Completar ficha",
      { index: incomplete },
    );
  }
  if (doc.bio?.trim().length > 500)
    add(
      "idea",
      "bio",
      "O resumo tem mais de 500 caracteres. Experimente destacar só os pontos principais.",
      "Revisar resumo",
    );
  if (!doc.bio?.trim() && (goal === "change" || doc.experience?.trim()))
    add(
      "idea",
      "bio",
      goal === "change"
        ? "Explique o que quer fazer na nova área."
        : "Um resumo curto pode apresentar seus pontos fortes.",
      "Ver resumo",
    );
  if (
    !doc.projects?.trim() &&
    !doc.works?.length &&
    !doc.gallery?.length &&
    (portfolio || goal === "first")
  )
    add(
      "idea",
      "projects",
      goal === "first"
        ? "Um projeto de estudo pode mostrar o que você já sabe fazer."
        : "Descreva um trabalho e como participou.",
      "Ver projetos",
    );
  if (
    !doc.skills?.trim() &&
    !doc.experience?.trim() &&
    !doc.education?.trim() &&
    !doc.courses?.trim() &&
    !doc.projects?.trim() &&
    !doc.works?.length &&
    !doc.gallery?.length
  )
    add(
      "idea",
      "skills",
      "Conte o que você sabe fazer. Pode ser algo que aprendeu estudando.",
      "Ver habilidades",
    );
  const count = items.filter((i) => i.kind !== "idea").length;
  return { items, count, ideas: items.length - count };
}
