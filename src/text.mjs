import {
  contactLink,
  isLinkedIn,
  linkId,
  splitLinks,
} from "./import-links.mjs";
export { structure, suggest } from "./writing.mjs";
const namedMonth =
  /\b(jan(?:eiro)?|fev(?:ereiro)?|mar(?:ço|co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?)\.?(?:[ \t]+(?:de[ \t]+)?|\/)((?:19|20)\d{2})\b/gi;
const months = "jan fev mar abr mai jun jul ago set out nov dez".split(" ");
function reversedPeriod(value) {
  // Never compare a previous job with the following one.
  const period =
    /\b(?:(0?[1-9]|1[0-2])\/)?((?:19|20)\d{2})[ \t]*(?:[–—-]|a|at[eé])[ \t]*(?:(0?[1-9]|1[0-2])\/)?((?:19|20)\d{2})\b/gi;
  for (const line of value.split("\n")) {
    const numeric = line.replace(
      namedMonth,
      (_, m, y) => months.indexOf(m.slice(0, 3).toLowerCase()) + 1 + "/" + y,
    );
    for (const [range, m1, y1, m2, y2] of numeric.matchAll(period)) {
      if (+y1 > +y2 || (y1 === y2 && m1 && m2 && +m1 > +m2)) return range;
    }
  }
}
export function reviewItems(data) {
  const hints = [];
  const add = (key, msg, action) => hints.push({ key, msg, action });
  if (!data.email?.trim() && !data.contact?.trim())
    add(
      "email",
      "Inclua um contato para receber respostas.",
      "Ver e-mail e telefone",
    );
  if (data.email?.trim() && !emailPattern.test(data.email.trim()))
    add("email", "Confira a escrita do e-mail.", "Revisar e-mail");
  if (
    data.contact?.trim() &&
    data.contact.replace(/\D/g, "").length < 10 &&
    /\d/.test(data.contact)
  )
    add(
      "contact",
      "Confira se o telefone está completo, com DDD.",
      "Revisar telefone",
    );
  if (!data.role?.trim())
    add("role", "Você pode informar sua profissão ou área.", "Ver profissão");
  if (
    data.experience?.trim() &&
    !/\b(?:19|20)\d{2}\b|\b(?:meses|m[eê]s|anos?)\b/i.test(data.experience)
  )
    add(
      "experience",
      "Se souber, inclua o período de cada experiência.",
      "Revisar experiência",
    );
  for (const [key, action] of [
    ["experience", "Revisar experiência"],
    ["education", "Revisar formação"],
    ["courses", "Revisar cursos"],
    ["certificates", "Revisar certificados"],
    ["projects", "Revisar projetos"],
  ]) {
    const range = reversedPeriod(data[key] || "");
    if (range)
      add(
        key,
        "Em “" + range + "”, o fim vem antes do início. Confira as datas.",
        action,
      );
    if (
      /\b(?:atual(?:mente)?|presente|em andamento|hoje)\b/i.test(
        data[key] || "",
      )
    )
      add(key, "Confira se o que está em andamento continua atual.", action);
  }
  return hints;
}
export const review = (data) => [
  ...new Set(reviewItems(data).map((item) => item.msg)),
];
const normalized = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const sections = {
  mixed:
    /^(?:formac(?:ao|oes)(?: academicas?)?|educacao|escolaridade) (?:e|&|\/) cursos(?: complementares| livres)?$/,
  links:
    /^(?:links?(?: e redes sociais)?|redes sociais|websites?|perfis online|sites? e redes sociais)$/,
  bio: /^(perfil(?: profissional)?|objetivo(?: profissional)?|resumo(?: profissional| de qualificacoes)?|sobre mim|sobre|perfil pessoal|apresentacao|resumo de carreira)$/,
  experience:
    /^(experiencias?(?: profissiona(?:l|is)| de trabalho)?|historico profissional|historico de trabalho|trajetoria profissional|experiencia laboral|experiencias? laborais|experiencias? anteriores|experiencias? de emprego|experiencias? e atividades|experiencias? de trabalho anteriores|vivencia profissional|atuacao profissional|experiencias? de carreira)$/,
  education:
    /^(educacao|escolaridade|formac(?:ao|oes)(?: academicas?| profissiona(?:l|is)| escolares?)?|ensino|dados academicos|historico academico|graduacao)$/,
  courses:
    /^(cursos(?: complementares| livres| e certificados| e certificacoes| de aperfeicoamento| e treinamentos| de extensao| extracurriculares| profissionalizantes)?|formac(?:ao|oes) complementares?|qualificacoes complementares|treinamentos)$/,
  certificates: /^(certificados?|certificacoes|licencas e certificacoes)$/,
  skills:
    /^(competencias|habilidades|habilidades e competencias|competencias e habilidades|principais habilidades|principais competencias|competencias tecnicas)$/,
  languages: /^(idiomas|linguas)$/,
  projects: /^(projetos(?: e trabalhos)?|trabalhos realizados)$/,
};
const personal = {
  name: /^nome(?: completo)?$/,
  role: /^(cargo|profissao|area de atuacao)$/,
  city: /^(cidade(?: ?\/ ?uf)?|municipio)$/,
  email: /^e-?mail$/,
  contact: /^(telefone|tel\.?|celular|whatsapp|fone)$/,
};
const findHeading = (map, label) =>
  Object.keys(map).find((k) => map[k].test(label));
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Recognize a possible damaged address without guessing a replacement.
export function suspectEmail(value) {
  const word = value.trim();
  if (emailPattern.test(word) || word.length > 254 || /[\s/:]/.test(word))
    return false;
  return (
    /^[^@]+@.+/.test(word) ||
    /^[\p{L}\d._+-]+[&©®¤§＠][\p{L}\d.-]+\.[a-z]{2,}$/iu.test(word)
  );
}
function phone(value) {
  return /^(?:\+?55\s*)?(?:\(\d{2}\)|\d{2})[ .-]?\d(?:[ .-]?\d){3,4}[ .-]?\d{4}$/.test(
    value,
  );
}
// Split a contact strip only if all parts have a clear destination.
function contactStrip(line) {
  const parts = line.split(
    /\s*[|•·;]\s*|\s+[-–—]\s+|\s+(?=(?:tel(?:efone)?\.?|celular|whatsapp|e-?mail)\s*:)/i,
  );
  if (parts.length === 1) return [line];
  const rows = parts.map((part) => part.trim());
  return rows.every(
    (v) =>
      phone(v) ||
      emailPattern.test(v) ||
      suspectEmail(v) ||
      (findHeading(personal, normalized(v.split(":")[0].trim())) &&
        v.includes(":")),
  )
    ? rows
    : [line];
}
const academic =
  /^(?:(?:estudante|alun[ao]) de |curso de )?(?:pos[- ]?graduacao|graduacao|bacharelado|licenciatura|ensino (?:medio|superior|fundamental)|(?:curso )?tecnic[oa] em|tecnolog[oa] em|mestrado|doutorado|especializacao em|mba\b|cursando (?:ensino|graduacao))/;
const course =
  /^(?:curso(?:s)?(?:\b|:)|capacitacao\b|formacao livre|treinamento\b|workshop\b|extensao\b|minicurso\b|aperfeicoamento\b)/;
const cityState =
  /(?:^|\s)([\p{Lu}][\p{L}'-]*(?:\s+(?:d[aeo]s?|e|[\p{Lu}][\p{L}'-]*)){0,4}\s*[-–\/]\s*(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO))$/u;
// Mixed headings are common in CV builders. Keep the institution, dates
// and descriptions with their entry. Don't invent a course when unsure.
function training(rows, append) {
  let block = [],
    kind;
  const flush = () => {
    if (block.length) append(kind || "education", block.join("\n"));
    block = [];
    kind = undefined;
  };
  for (const row of rows) {
    const label = normalized(row).replace(/^[•▪-]\s*/, "");
    const start =
      academic.test(label) || label === "curso tecnico"
        ? "education"
        : course.test(label)
          ? "courses"
          : null;
    const level =
      /^(tecnico|superior|bacharelado|licenciatura|ensino superior|pos[- ]graduacao|curso livre|livre|curso tecnico|curso complementar|curso profissionalizante|profissionalizante|curso de extensao|extensao)$/.test(
        label,
      );
    if (start && !(level && block.length === 1)) flush();
    if (!kind || (level && block.length === 1)) kind = start || kind;
    if (
      level &&
      /^(?:livre|profissionalizante|curso livre|curso complementar|curso profissionalizante|curso de extensao|extensao)$/.test(
        label,
      )
    )
      kind = "courses";
    if (!kind && /\b\d+\s*(?:h|horas)\b/.test(label)) kind = "courses";
    block.push(row);
    if (
      /(?:19|20)\d\d\s*$|(?:atual|cursando|em andamento|presente)\s*$|\b\d+\s*(?:h|horas)\s*$/.test(
        label,
      )
    )
      flush();
  }
  flush();
}
export function extract(text, skipped = []) {
  let key, pending;
  const values = {};
  const fragments = {};
  const append = (k, v) => (fragments[k] ??= []).push(v);
  const seen = new Set();
  function addLink(u, value) {
    const id = linkId(u);
    if (seen.has(id)) return;
    seen.add(id);
    if (isLinkedIn(u) && !values.linkedin) values.linkedin = value;
    else append("networks", value);
  }
  for (const raw of text.split(/\r\n?|\n/)) {
    const clean = raw.trim().replace(/[ \t]+/g, " ");
    if (
      !clean ||
      (!key &&
        /^(?:linkedin|instagram|github|gitlab|behance|dribbble|facebook|website|tiktok|youtube|site pessoal)[:：]?$/i.test(
          clean,
        ))
    )
      continue;
    for (let line of key ? [clean] : contactStrip(clean)) {
      if (!/^(?:cpf|rg|cep|endere[cç]o|nascimento|documento)\s*:/i.test(line)) {
        line = splitLinks(line, addLink);
        if (!line) continue;
        const rawSite = line.match(
          /^(?:(?:site|portf[oó]lio|website|url|link)\s*:\s*)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com(?:\.br)?|net|org|dev|app|io|me|design|art|br)(?:\/[^\s]*)?)$/i,
        );
        if (rawSite) {
          const u = contactLink(rawSite[1]);
          if (u) {
            addLink(u, rawSite[1]);
            continue;
          }
        }
      }
      const colon = line.search(/[:：]/);
      const heading = normalized(
        (colon < 0 ? line : line.slice(0, colon))
          .trim()
          .replace(/^[•▪]\s*/, "")
          .replace(/\s*\/\s*/g, " / ")
          .replace(/\s*[-–—]$/, "")
          .trim(),
      );
      const after = colon < 0 ? "" : line.slice(colon + 1).trim();
      if (
        /^(curriculo(?: vitae)?|curriculum vitae|dados pessoais|dados de contato|contatos?)$/.test(
          heading,
        ) &&
        !after
      ) {
        pending = undefined;
        if (!heading.startsWith("curr")) key = undefined;
        continue;
      }
      // Leave labeled personal identifiers in the original text for manual review.
      if (
        /^(?:cpf|rg|documento de identidade|data de nascimento|nascimento|estado civil|endereco(?: residencial| completo)?|cep|idade|numero do cpf|nº do cpf)$/.test(
          heading,
        ) &&
        after
      ) {
        skipped.push(heading);
        pending = undefined;
        continue;
      }
      const section = findHeading(sections, heading);
      if (section) {
        key = section === "links" ? undefined : section;
        pending = undefined;
        if (after && key) append(key, after);
        continue;
      }
      if (
        (key === "bio" || key === "experience") &&
        /^(?:estudante de pos[- ]graduacao|curso (?:de|livre)|workshop de)\b/.test(
          heading,
        ) &&
        !line.includes(":")
      ) {
        key = "mixed";
        pending = undefined;
      }
      if (!key) {
        const city = line.match(cityState);
        if (
          city &&
          !values.city &&
          (!city.index ||
            /^(estudante|alun[oa]|cursando|graduand[oa])\b/.test(heading))
        ) {
          values.city = city[1];
          line = line.slice(0, city.index).trim();
          if (!line) continue;
        }
        if (academic.test(heading) || course.test(heading)) {
          append(academic.test(heading) ? "education" : "courses", line);
          pending = undefined;
          continue;
        }
      }
      // A job's "Cargo" and "Cidade" belong to that job, not to the profile.
      if (key) {
        append(key, line);
        continue;
      }
      const field = findHeading(personal, heading);
      if (field && !values[field]) {
        pending = after ? undefined : field;
        if (after) values[field] = after;
        continue;
      }
      if (!values.email && (emailPattern.test(line) || suspectEmail(line)))
        values.email = line;
      else if (!values.contact && phone(line)) values.contact = line;
      else if (pending) values[pending] = line;
      else if (
        !values.name &&
        !fragments.experience &&
        line.length < 70 &&
        /^[\p{L}][\p{L} .'-]+$/u.test(line) &&
        !/^(?:trabalh|atend|atu(ei|o)|fazia|vendia|organizava|curriculo)/.test(
          heading,
        )
      )
        values.name = line;
      else append("experience", line);
      pending = undefined;
    }
  }
  if (fragments.mixed) {
    training(fragments.mixed, append);
    delete fragments.mixed;
  }
  for (const [name, items] of Object.entries(fragments))
    values[name] = items.join("\n");
  return values;
}
