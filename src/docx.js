// Read only the Word text parts. No HTML conversion, external requests,
// files on disk, embedded objects, macros or automatic image import.
import { Inflate } from "pako/lib/inflate";
import crc32 from "pako/lib/zlib/crc32";
import { contactLink } from "./import-links.mjs";

const WORD = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const STRICT = "http://purl.oclc.org/ooxml/wordprocessingml/main";
const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const decoder = new TextDecoder("utf-8", { fatal: true });
const limit = "Escolha um DOCX mais simples ou exporte o currículo em PDF.";
function invalid() {
  throw Error("Escolha um DOCX válido e sem senha ou exporte em PDF.");
}

// Locate the central directory instead of unpacking every image in a CV.
// Check actual output size during inflation, including for incorrect ZIP sizes.
function parts(buffer) {
  const bytes = new Uint8Array(buffer),
    view = new DataView(buffer);
  const u16 = (i) => view.getUint16(i, true),
    u32 = (i) => view.getUint32(i, true);
  const entries = new Map();
  let end = bytes.length - 22;
  while (
    end >= Math.max(0, bytes.length - 65557) &&
    (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)
  )
    end--;
  if (
    end < Math.max(0, bytes.length - 65557) ||
    u32(end + 4) ||
    u16(end + 8) !== u16(end + 10)
  )
    invalid();
  let offset = u32(end + 16),
    remaining = 5 * 1024 * 1024;
  const count = u16(end + 10);
  if (count > 2000) throw Error(limit);
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || u32(offset) !== 0x02014b50) invalid();
    const n = u16(offset + 28);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + n));
    if (
      /^word\/(?:document|(?:header|footer)\d+)\.xml$|^word\/_rels\/(?:document|(?:header|footer)\d+)\.xml\.rels$/.test(
        name,
      )
    ) {
      if (entries.has(name) || u16(offset + 8) & 1) invalid();
      entries.set(name, offset);
    }
    offset += 46 + n + u16(offset + 30) + u16(offset + 32);
    if (offset > end) invalid();
  }
  return (name, optional = false) => {
    const pos = entries.get(name);
    if (pos === undefined) {
      if (optional) return null;
      invalid();
    }
    const method = u16(pos + 10),
      packed = u32(pos + 20),
      size = u32(pos + 24),
      local = u32(pos + 42);
    if (size > remaining || size > 4 * 1024 * 1024) throw Error(limit);
    remaining -= size;
    if (
      u32(local) !== 0x04034b50 ||
      method !== u16(local + 8) ||
      u16(local + 6) & 1
    )
      invalid();
    const start = local + 30 + u16(local + 26) + u16(local + 28);
    if (
      start + packed > u32(end + 16) ||
      decoder.decode(
        bytes.subarray(local + 30, local + 30 + u16(local + 26)),
      ) !== name
    )
      invalid();
    const data = bytes.subarray(start, start + packed);
    let plain = data;
    if (method === 8) {
      const stream = new Inflate({ raw: true, chunkSize: 32768 });
      plain = new Uint8Array(size);
      let written = 0;
      stream.onData = (chunk) => {
        if (written + chunk.length > size) invalid();
        plain.set(chunk, written);
        written += chunk.length;
      };
      if (!stream.push(data, true) || stream.err || written !== size) invalid();
    } else if (method !== 0 || data.length !== size) invalid();
    if (crc32(0, plain, size, 0) >>> 0 !== u32(pos + 16)) invalid();
    const text = decoder.decode(plain);
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) invalid();
    if ((text.match(/</g) || []).length > 100000) throw Error(limit);
    const xml = new DOMParser().parseFromString(text, "application/xml");
    if (xml.getElementsByTagName("parsererror").length) invalid();
    return xml;
  };
}
function attributes(node, key) {
  return (
    node.getAttributeNS(R, key) ||
    node.getAttributeNS(
      "http://purl.oclc.org/ooxml/officeDocument/relationships",
      key,
    )
  );
}
function relations(file, read) {
  const xml = read("word/_rels/" + file + ".rels", true);
  const map = new Map();
  for (const item of xml?.getElementsByTagNameNS("*", "Relationship") || []) {
    map.set(item.getAttribute("Id"), {
      target: item.getAttribute("Target") || "",
      type: (item.getAttribute("Type") || "").split("/").pop(),
    });
  }
  return map;
}
const word = (node) =>
  node.namespaceURI === WORD || node.namespaceURI === STRICT;
function paragraphs(xml, rels, links) {
  const lines = [];
  let text = "";
  const flush = () => {
    if (text.trim()) lines.push(text.trim());
    text = "";
  };
  function visit(node, depth = 0) {
    if (depth > 100) throw Error(limit);
    if (node.localName === "AlternateContent") {
      const branch =
        Array.from(node.children).find((n) => n.localName === "Choice") ||
        node.firstElementChild;
      if (branch) visit(branch, depth + 1);
      return;
    }
    const tag = word(node) ? node.localName : "";
    if (["del", "moveFrom", "instrText", "delText", "sdtPr"].includes(tag))
      return;
    if (
      tag === "r" &&
      Array.from(node.firstElementChild?.children || []).some(
        (n) =>
          ["vanish", "webHidden"].includes(n.localName) &&
          !["0", "false", "off"].includes(
            n.getAttributeNS(node.namespaceURI, "val"),
          ),
      )
    )
      return;
    if (tag === "t") {
      text += node.textContent;
      return;
    }
    if (["br", "cr"].includes(tag)) {
      flush();
      return;
    }
    if (tag === "tab") {
      text += " ";
      return;
    }
    if (tag === "hyperlink") {
      const link = rels.get(attributes(node, "id"));
      if (
        link?.type === "hyperlink" &&
        /^https?:\/\//i.test(link.target) &&
        contactLink(link.target)
      )
        links.add(link.target);
    }
    // A two-cell row may encode a label and value. Preserve ordinary
    // columns and multi-paragraph cells as distinct lines.
    if (tag === "tr") {
      flush();
      const cells = Array.from(node.children).filter(
        (n) => word(n) && n.localName === "tc",
      );
      const start = lines.length;
      for (const cell of cells) visit(cell, depth + 1);
      if (
        cells.length === 2 &&
        cells.every(
          (n) => n.getElementsByTagNameNS(n.namespaceURI, "p").length === 1,
        ) &&
        lines.length === start + 2 &&
        /^(?:nome(?: completo)?|e-?mail|telefone|cidade|cargo|função|empresa|período|início|fim|instituição|emissão|curso|certificado|cpf|rg|cep|endereço)\s*:?$/i.test(
          lines[start],
        )
      ) {
        const value = lines.pop();
        lines[start] = lines[start].replace(/:$/, "") + ": " + value;
      }
      return;
    }
    if (tag === "p") flush();
    for (const child of node.children) visit(child, depth + 1);
    if (tag === "p") flush();
  }
  visit(xml.documentElement);
  return lines;
}
export async function readWord(file, stop) {
  try {
    const read = parts(await file.arrayBuffer());
    if (stop?.()) return null;
    const xml = read("word/document.xml"),
      root = xml.documentElement;
    if (!word(root) || root.localName !== "document") invalid();
    const rels = relations("document.xml", read),
      links = new Set(),
      used = new Set();
    const lines = [];
    // Only referenced headers/footers may contribute contacts. Unused ZIP
    // parts and revision history must stay out of the proposal.
    for (const type of ["header", "footer"]) {
      for (const ref of xml.getElementsByTagNameNS(
        root.namespaceURI,
        type + "Reference",
      )) {
        const rel = rels.get(attributes(ref, "id"));
        if (rel?.type !== type) continue;
        const file = rel.target.replace(/^\/word\//, "");
        if (!/^(header|footer)\d+\.xml$/.test(file) || used.has(file)) continue;
        used.add(file);
        const section = read("word/" + file, true);
        if (section) {
          const parts = paragraphs(
            section,
            relations(file, read),
            links,
          ).filter(
            (line) =>
              !/^(?:p[aá]gina\s*)?\d+(?:\s*(?:de|\/)\s*\d+)?$/i.test(line),
          );
          if (type === "footer" && parts.length) lines.push("Contatos");
          lines.push(...parts);
        }
      }
      if (type === "header") lines.push(...paragraphs(xml, rels, links));
    }
    if (!lines.length)
      throw Error(
        "Escolha um DOCX com texto ou envie o PDF para ler a imagem.",
      );
    if (links.size > 150 || lines.length > 6000) throw Error(limit);
    const value = [...lines, ...links].join("\n");
    if (value.length > 220000) throw Error(limit);
    return value;
  } catch (error) {
    if (error.message?.startsWith("Escolha ")) throw error;
    invalid();
  }
}
