// Resolve only addresses already present in the file. No network lookup.
const pattern =
  /(?:https?:\/\/|www\.|(?:[a-z]{2,3}\.)?(?:linkedin\.com|instagram\.com|github\.com|gitlab\.com|behance\.net|dribbble\.com|wa\.me|tiktok\.com|youtube\.com|facebook\.com|linktr\.ee)\/)[^\s<>"|•]+/gi;
export function contactLink(raw) {
  const value = raw.trim();
  if (
    !value ||
    value.length > 1000 ||
    /^(?!https?:\/\/)[a-z][a-z0-9+.-]*:/i.test(value) ||
    /[\s\\]/.test(value)
  )
    return;
  try {
    const u = new URL(/^https?:\/\//i.test(value) ? value : "https://" + value);
    if (
      !/^https?:$/.test(u.protocol) ||
      u.username ||
      u.password ||
      !u.hostname.includes(".") ||
      u.hostname.endsWith(".")
    )
      return;
    return u;
  } catch {
    return;
  }
}
export const isLinkedIn = (u) => /(^|\.)linkedin\.com$/i.test(u.hostname);
export function linkId(u) {
  return (
    u.hostname.replace(/^(?:www\.|(?=\w\w\.linkedin\.com$)\w\w\.)/, "") +
    u.pathname.replace(/\/$/, "") +
    u.search +
    u.hash
  );
}
export function splitLinks(line, add) {
  const rest = line
    .replace(pattern, (match, index) => {
      if (index && /[\w@.]/.test(line[index - 1])) return match;
      const value = match
        .replace(/[.,;:!?\]}]+$/, "")
        .replace(/\)$/, (t) => (match.includes("(") ? t : ""));
      const u = contactLink(value);
      if (!u) return match;
      add(u, value);
      return "";
    })
    .trim();
  if (rest === line) return line;
  return rest
    .split(/[|•·;]/)
    .map((part) => part.trim())
    .filter(
      (part) =>
        part &&
        !/^(?:linkedin|instagram|github|gitlab|behance|dribbble|whatsapp|tiktok|youtube|facebook|links?|redes sociais|site(?: pessoal)?|portf[oó]lio|website|url)\s*[:：–—-]?$/iu.test(
          part,
        ),
    )
    .join(" | ")
    .replace(/[:–—-]+$/, "")
    .trim();
}
