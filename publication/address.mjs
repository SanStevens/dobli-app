const reserved = new Set([
  "admin",
  "api",
  "login",
  "auth",
  "www",
  "dobli",
  "kavri",
  "suporte",
  "ajuda",
  "seu-nome",
]);
export const validSlug = (s) =>
  typeof s === "string" &&
  /^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(s) &&
  !s.includes("--") &&
  !reserved.has(s);
export const hostFor = (kind) =>
  kind === "cv" ? "cv.kavri.site" : "perfil.kavri.site";
export const publicURL = (kind, slug) =>
  "https://" + hostFor(kind) + "/" + slug;
