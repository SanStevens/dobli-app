import { phone, validEmail } from "./smart.mjs";
import { contactLink } from "./import-links.mjs";
import { rich } from "./emphasis.mjs";

export function contactTargets(data) {
  const pairs = [];
  const mail = data.email?.trim(),
    tel = phone(data.contact || "");
  if (mail && validEmail(mail))
    pairs.push([
      mail,
      "mailto:" + encodeURIComponent(mail).replace("%40", "@"),
    ]);
  if (tel) pairs.push([data.contact.trim(), "tel:" + tel.number]);
  for (const raw of [data.linkedin, ...(data.networks || "").split("\n")]) {
    const url = raw && contactLink(raw);
    if (url) pairs.push([raw.trim(), url.href]);
  }
  return pairs;
}
// Only transform escaped text nodes in a new document. Never interpolate
// user markup into tags, scripts, attributes or styles.
export function typesetSite(data, render) {
  if (data.typeset !== "v1") return render(data);
  const doc = { ...data };
  if (doc.email) doc.email = doc.email.trim();
  if (doc.email && !validEmail(doc.email)) delete doc.email;
  const tel = phone(doc.contact || "");
  const html = render(doc).replace(
    /href="mailto:([^"]+)"/g,
    (_, address) => 'href="mailto:' + address.replace("%40", "@") + '"',
  );
  if (
    !tel &&
    !doc.works?.some((work) => work.description?.includes("*")) &&
    ![doc.bio, doc.experience, doc.education, doc.projects].some((x) =>
      x?.includes("*"),
    )
  )
    return html;
  return html.replace(
    /<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]+>|[^<]+/gi,
    (s) => {
      if (s[0] === "<") return s;
      if (tel && s.includes(doc.contact))
        return s.replace(
          doc.contact,
          () => '<a href="tel:' + tel.number + '">' + doc.contact + "</a>",
        );
      return s.includes("*") ? rich(s, (x) => x) : s;
    },
  );
}
