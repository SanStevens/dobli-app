import { hostFor, validSlug } from "../publication/address.mjs";
import { url } from "./site";
// A proposed address is display text, never a target for a QR code or a share.
export function proposal(name, portfolio, plan) {
  const parts =
    String(name || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .match(/[a-z0-9]+/g) || [];
  const slug = (parts.length > 1 ? [parts[0], parts.at(-1)] : parts)
    .join("-")
    .slice(0, 48)
    .replace(/-+$/, "");
  const kind = portfolio ? "perfil" : "cv";
  const chosen = plan?.kind === kind && validSlug(plan.slug) ? plan.slug : slug;
  return hostFor(kind) + "/" + (chosen || "seu-nome");
}
export function publicAddress(text) {
  const value = text.trim();
  if (
    !value ||
    /[\\\s\u0000-\u001f]/.test(value) ||
    /^(?!https:\/\/)[a-z][a-z0-9+.-]*:/i.test(value) ||
    /^(?:https:\/\/)?[/?#]/i.test(value)
  )
    return "";
  const address = url(value);
  if (!address.startsWith("https://") || address.length > 1400) return "";
  const host = new URL(address).hostname.toLowerCase().replace(/\.+$/, "");
  if (
    !host.includes(".") ||
    host.startsWith(".") ||
    host.includes("..") ||
    [hostFor("cv"), hostFor("perfil")].includes(host) ||
    host === "dobli.app" ||
    host.endsWith(".dobli.app")
  )
    return "";
  return address;
}
