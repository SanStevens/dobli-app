import { checkField } from "./smart.mjs";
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
  const add = (key, msg, action, code, kind = "check") =>
    hints.push({ key, msg, action, code, kind });
  if (!data.email?.trim() && !data.contact?.trim())
    add(
      "email",
      "Inclua um contato para receber respostas.",
      "Ver e-mail e telefone",
      "missingContact",
      "idea",
    );
  for (const [key, action, code] of [
    ["email", "Revisar e-mail", "email"],
    ["contact", "Revisar telefone", "phone"],
  ]) {
    const { issue } = checkField(key, data[key] || "");
    if (issue) add(key, issue, action, code);
  }
  for (const key of ["experience", "education", "courses", "certificates"]) {
    const dates = (data[key] || "").matchAll(
      /\b(?:(\d{1,2})\/)?(\d{1,2})\/((?:19|20)\d{2})\b/g,
    );
    for (const [date, day, month, year] of dates) {
      if (
        +month < 1 ||
        +month > 12 ||
        (day && (+day < 1 || +day > new Date(+year, +month, 0).getDate()))
      ) {
        add(key, "Confira a data " + date + ".", "Revisar data", "invalidDate");
        break;
      }
    }
  }
  if (!data.role?.trim())
    add(
      "role",
      "Você pode informar sua profissão ou área.",
      "Ver profissão",
      "role",
      "idea",
    );
  if (
    data.experience?.trim() &&
    !/\b(?:19|20)\d{2}\b|\b(?:meses|m[eê]s|anos?)\b/i.test(data.experience)
  )
    add(
      "experience",
      "Se souber, inclua o período de cada experiência.",
      "Revisar experiência",
      "period",
      "idea",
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
        "reversed",
      );
    const forecasts = normalized(data[key] || "").matchAll(
      /\b(?:previsao de (?:conclusao|termino)|conclusao prevista|termino previsto|validade|valido ate|valida ate)\b[^\d\n]{0,26}(?:(0?[1-9]|1[012])\/)?((?:19|20)\d{2})\b/g,
    );
    for (const forecast of forecasts) {
      const now = new Date();
      if (
        +forecast[2] < now.getFullYear() ||
        (+forecast[2] === now.getFullYear() &&
          forecast[1] &&
          +forecast[1] < now.getMonth() + 1)
      ) {
        add(
          key,
          "A data indicada para " +
            forecast[2] +
            " já passou. Confira se precisa atualizar este trecho.",
          action,
          "expired",
        );
        break;
      }
    }
    if (
      /\b(?:atual(?:mente)?|presente|em andamento|hoje)\b/i.test(
        data[key] || "",
      )
    )
      add(
        key,
        "Confira se o que está em andamento continua atual.",
        action,
        "current",
        "idea",
      );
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
    /^(?:formac(?:ao|oes)(?: academicas?)?|educacao|escolaridade) (?:e|&|\/) cursos(?: complementares| livres| e certificacoes)?$/,
  links:
    /^(?:links?(?: e redes sociais)?|redes sociais|websites?|perfis online|sites? e redes sociais)$/,
  bio: /^(perfil(?: profissional)?|objetivo(?: profissional)?|resumo(?: profissional| de qualificacoes)?|sobre mim|sobre|perfil pessoal|apresentacao|resumo de carreira)$/,
  experience:
    /^(experiencias?(?: profissiona(?:l|is)| de trabalho)?|historico profissional|experiencias? no mercado de trabalho|experiencias? e estagios|carreira profissional|historico de empregos|historico de trabalho|trajetoria profissional|experiencia laboral|experiencias? laborais|experiencias? anteriores|experiencias? de emprego|experiencias? e atividades|experiencias? de trabalho anteriores|vivencia profissional|atuacao profissional|experiencias? de carreira)$/,
  education:
    /^(educacao|educacao formal|formacao educacional|escolaridade|formac(?:ao|oes)(?: academicas?| profissiona(?:l|is)| escolares?)?|ensino|dados academicos|historico academico|graduacao)$/,
  courses:
    /^(cursos(?: complementares| livres| e certificados| e certificacoes| de aperfeicoamento| e treinamentos| de extensao| extracurriculares| profissionalizantes)?|formac(?:ao|oes) complementares?|qualificacoes complementares|cursos de qualificacao|cursos e capacitacoes|cursos e workshops|treinamentos)$/,
  certificates:
    /^(certificados?|certificacoes|certificacoes profissionais|licencas e certificacoes)$/,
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
    const start = /^(?:certificado|certificacao|licenca)\b/.test(label)
      ? "certificates"
      : academic.test(label) || label === "curso tecnico"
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
export function extract(text, skipped = [], uncertain = new Set()) {
  let key, pending;
  const values = {};
  const fragments = {};
  const append = (k, v) => {
    if (k !== "mixed" && k !== "networks" && fragments.mixed) {
      const block = fragments.mixed;
      delete fragments.mixed;
      training(block, append);
    }
    (fragments[k] ??= []).push(v);
  };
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
    const labelled = clean.split(
      /\s*[|•·;]\s*(?=(?:empresa|empregador|cargo|função|período|início|fim|instituição|emissão)\s*[:：])/i,
    );
    if (
      labelled.length > 1 &&
      labelled.some((part) => /^(?:empresa|empregador)\s*[:：]/i.test(part))
    )
      key = "experience";
    for (let line of labelled.length > 1
      ? labelled
      : key
        ? [clean]
        : contactStrip(clean)) {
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
          .replace(/^(?:[•▪●]|\d{1,2}[.)-])\s*/, "")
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
      // A labelled entry must keep its title with the institution and dates.
      if (
        after &&
        (key === "education" ||
          key === "courses" ||
          key === "certificates" ||
          key === "mixed") &&
        /^(curso|formacao|certificado|certificacao)$/.test(heading)
      ) {
        if (heading === "certificado" || heading === "certificacao")
          key = "certificates";
        else if (heading === "formacao") key = "education";
        else if (key === "certificates") key = "courses";
        append(key, line);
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
        ["bio", "experience", "education", "courses", "certificates"].includes(
          key,
        ) &&
        !after
      ) {
        if (/^(?:certificado de|certificacao em)\b/.test(heading))
          key = "certificates";
        else if (
          /^(?:estudante de pos[- ]graduacao|alun[ao] de pos[- ]graduacao|pos[- ]graduacao em|bacharelado em|licenciatura em|graduacao em|mestrado em|doutorado em|mba em|curso tecnico em)\b/.test(
            heading,
          )
        )
          key = "education";
        else if (
          /^(?:curso (?:de|livre)|workshop de|treinamento em)\b/.test(heading)
        )
          key = "courses";
      }
      if (/^(empresa|empregador|local de trabalho)$/.test(heading) && after) {
        key = "experience";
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
        values.name &&
        !values.role &&
        !fragments.experience &&
        line.length <= 90 &&
        /^(?:analista|assistente|auxiliar|tecnic[oa]|gerente|coordenador[a]?|supervisor[a]?|professor[a]?|enfermeir[oa]|engenheir[oa]|desenvolvedor[a]?|programador[a]?|recepcionista|atendente|vendedor[a]?|eletricista|designer|manicure|barbeir[oa]|estagiari[oa])\b/.test(
          heading,
        ) &&
        !/[.:：;]|\d{4}/.test(line)
      ) {
        values.role = line;
        uncertain.add("role");
      } else if (
        !values.name &&
        !fragments.experience &&
        line.length < 70 &&
        /^[\p{L}][\p{L} .'-]+$/u.test(line) &&
        !/^(?:trabalh|atend|atu(ei|o)|fazia|vendia|organizava|curriculo)/.test(
          heading,
        )
      )
        values.name = line;
      else {
        append("experience", line);
        uncertain.add("experience");
      }
      pending = undefined;
    }
  }
  if (fragments.mixed) {
    const block = fragments.mixed;
    delete fragments.mixed;
    training(block, append);
  }
  for (const [name, items] of Object.entries(fragments))
    values[name] = items.join("\n");
  return values;
}
