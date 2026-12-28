import parsePhone, { AsYouType } from "libphonenumber-js/max";
import { cities, states } from "estados-cidades";
import { dateParts } from "./records.mjs";
import { contactLink, isLinkedIn, linkId } from "./import-links.mjs";

const dial = /^\+?[\d ().-]+$/;
export function phone(raw = "") {
  const s = raw.trim();
  if (!dial.test(s) || s.length > 40) return;
  const n = parsePhone(s, { defaultCountry: "BR", extract: false });
  if (!n?.isValid()) return;
  if (
    n.country === "BR" &&
    !/^(?:\+?55)?[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(s.replace(/[^\d+]/g, ""))
  )
    return;
  return n;
}
export function mask(key, raw) {
  if (key === "cep" && /^\d{6,8}$/.test(raw))
    return raw.slice(0, 5) + "-" + raw.slice(5);
  if (["start", "end"].includes(key))
    return /^\d{5,6}$/.test(raw) ? raw.slice(0, 2) + "/" + raw.slice(2) : raw;
  if (key !== "contact" || !dial.test(raw) || raw.length > 40) return raw;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return raw;
  if (raw.startsWith("+") && !digits.startsWith("55"))
    return new AsYouType().input("+" + digits);
  const intl =
    raw.startsWith("+55") ||
    (/^55/.test(digits) && [12, 13].includes(digits.length));
  const local = intl ? digits.slice(2) : digits;
  if (local.length > 11 || local.startsWith("0")) return raw;
  const prefix = intl ? "+55 " : "";
  if (local.length <= 2) return (prefix + local).trimEnd();
  const part = local.slice(2),
    cut = part.length === 9 ? 5 : 4;
  return (
    prefix +
    "(" +
    local.slice(0, 2) +
    ") " +
    part.slice(0, cut) +
    (part.length > cut ? "-" + part.slice(cut) : "")
  );
}
const typos = new Map(
  Object.entries({
    "gmial.com": "gmail.com",
    "gmai.com": "gmail.com",
    "gmail.con": "gmail.com",
    "gamil.com": "gmail.com",
    "hotmial.com": "hotmail.com",
    "hotmail.con": "hotmail.com",
    "outlok.com": "outlook.com",
    "yaho.com": "yahoo.com",
  }),
);
export function validEmail(s) {
  const [local, domain, ...rest] = s.split("@");
  return !!(
    s.length <= 254 &&
    !rest.length &&
    local &&
    local.length <= 64 &&
    !/^\.|\.\.|\.$/.test(local) &&
    !/[\s<>()\[\],;:\\"\x00-\x1f]/.test(local) &&
    domain?.includes(".") &&
    domain
      .split(".")
      .every((x) => /^[\p{L}\d](?:[\p{L}\d-]{0,61}[\p{L}\d])?$/u.test(x)) &&
    /\.\p{L}{2,}$/u.test(domain)
  );
}
const fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const title = (s) =>
  s
    .split(/\s+/)
    .map((word, i) =>
      i && /^(?:d[oa]s?|de|e)$/i.test(word)
        ? word.toLowerCase()
        : word
            .toLowerCase()
            .replace(/(^|[-'’])\p{L}/gu, (c) => c.toUpperCase()),
    )
    .join(" ");
const cache = new Map();
function city(s) {
  const m = s.match(/^(.+?)[\s,–\/-]+([a-z]{2})$/i);
  if (!m) return s;
  const uf = m[2].toUpperCase();
  if (!states().includes(uf)) return s;
  if (!cache.has(uf))
    cache.set(uf, new Map(cities(uf).map((x) => [fold(x), x])));
  const found = cache.get(uf).get(fold(m[1].trim().replace(/ +/g, " ")));
  return found ? found + " – " + uf : s;
}
export function tidy(s) {
  return s
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((x) =>
      x
        .trim()
        .replace(/[ \t]+/g, " ")
        .replace(/ +([,.;!?])/g, "$1")
        .replace(/([,;!?])\1+/g, "$1")
        .replace(/(?<!\.)\.\.(?!\.)/g, ".")
        .replace(/^(?:[•-] |\d+\. )?\**\p{Ll}/u, (x) => x.toUpperCase()),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
export function checkField(key, raw, other = "") {
  const s = raw.trim();
  if (!s) return {};
  let issue = "",
    proposal = s,
    valid = false;
  if (key === "contact") {
    valid = !!phone(s);
    if (!valid)
      issue = s.startsWith("+")
        ? "Confira o código do país e o número."
        : "Confira o DDD e os 8 ou 9 dígitos do telefone.";
    else proposal = mask(key, s);
  } else if (key === "email") {
    const [local, domain] = s.split("@");
    if (!validEmail(s))
      issue = "Confira a escrita do e-mail. Exemplo: nome@exemplo.com.";
    else {
      const fix = typos.get(domain.toLowerCase());
      proposal = local + "@" + (fix || domain.toLowerCase());
      if (fix) issue = "Confira o domínio do e-mail.";
      else valid = true;
    }
  } else if (key === "name") proposal = title(s);
  else if (key === "city") proposal = city(s);
  else if (key === "cep") {
    valid = /^\d{5}-?\d{3}$/.test(s);
    if (valid) proposal = mask(key, s);
    else issue = "Confira os 8 dígitos do CEP.";
  } else if (["start", "end"].includes(key)) {
    const a = dateParts(other),
      b = dateParts(s);
    valid = !!b;
    if (!valid) issue = "Use o ano ou um mês de 01 a 12 e o ano.";
    if (
      key === "end" &&
      a &&
      b &&
      (a.year > b.year || (a.year === b.year && b.month && a.month > b.month))
    )
      issue = "O fim vem antes do início.";
  } else if (key === "linkedin" || key === "networks") {
    const seen = new Set(),
      result = [];
    const profile = other && contactLink(other);
    if (key === "networks" && profile) seen.add(linkId(profile));
    for (const line of s
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean)) {
      const handle = key === "networks" && /^@[\w.]{1,30}$/.test(line);
      const u = contactLink(handle ? "instagram.com/" + line.slice(1) : line);
      if (
        !u ||
        !u.hostname
          .split(".")
          .every((x) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(x)) ||
        (key === "linkedin" && !isLinkedIn(u)) ||
        (isLinkedIn(u) &&
          !/^\/(?:in|company|pub|school)\/[^/]+/i.test(u.pathname)) ||
        (/^(?:www\.)?(instagram\.com|github\.com|tiktok\.com|wa\.me)$/.test(
          u.hostname,
        ) &&
          u.pathname === "/")
      ) {
        issue =
          key === "linkedin"
            ? "Use o endereço completo do LinkedIn."
            : "Confira cada endereço. Use um por linha.";
        result.push(line);
        continue;
      }
      const id = linkId(u);
      if (seen.has(id)) {
        issue = "Este endereço aparece mais de uma vez.";
        continue;
      }
      seen.add(id);
      result.push(
        /^https?:\/\//i.test(line)
          ? line
          : "https://" + (handle ? "instagram.com/" + line.slice(1) : line),
      );
    }
    proposal = result.join("\n");
    valid = !issue;
  } else return {};
  return {
    valid: valid && !issue,
    issue,
    proposal: proposal && proposal !== raw ? proposal : undefined,
  };
}
