export function trusted(link, allowSearch = false) {
  if (
    typeof link !== "string" ||
    link.length > 1800 ||
    !/^https:\/\//i.test(link) ||
    /[\s\\]/.test(link)
  )
    return false;
  try {
    const u = new URL(link);
    if (u.port || u.username || u.password) return false;
    return (
      publicPost(link) ||
      (allowSearch &&
        u.hostname === "www.linkedin.com" &&
        ["/search/results/content/", "/jobs/search/"].includes(u.pathname)) ||
      (allowSearch &&
        u.hostname === "www.gov.br" &&
        u.pathname ===
          "/trabalho-e-emprego/pt-br/assuntos/sistema-nacional-de-emprego-sine/portal-emprega-brasil") ||
      (allowSearch &&
        u.hostname === "www.google.com" &&
        u.pathname === "/search") ||
      [
        "www.joonow.com",
        "remoteok.com",
        "www.remoteok.com",
        "job-boards.greenhouse.io",
        "boards.greenhouse.io",
      ].includes(u.hostname)
    );
  } catch {
    return false;
  }
}
export function publicPost(link) {
  if (typeof link !== "string" || link.length > 1800 || /[\s\\]/.test(link))
    return false;
  try {
    const url = new URL(link);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      /^(?:(?:www|br)\.)?linkedin\.com$/.test(url.hostname) &&
      /^\/(?:posts\/[a-z0-9_%.-]+|feed\/update\/urn:li:activity:\d+)\/?$/i.test(
        url.pathname,
      )
    );
  } catch {
    return false;
  }
}
