import { validGoal } from "./guidance.mjs";
import { evaluate } from "./password";
import { backupFields } from "./records.mjs";
import { ask } from "./feedback";
import { esc } from "./site";

// v1 is a fixed binary envelope. Never accept a work factor or a URL from a file.
const encoder = new TextEncoder();
const magic = encoder.encode("DOBLI01\n");
const maxBytes = 24 * 1024 * 1024;
const tooLarge = "A cópia passa de 24 MB. Reduza as fotos em uma duplicata.";
async function keyFor(password, salt, usage) {
  const secret = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    secret,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}
async function pack(payload, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = encoder.encode(JSON.stringify(payload));
  if (bytes.length + 52 > maxBytes) throw Error(tooLarge);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: magic },
    await keyFor(password, salt, "encrypt"),
    bytes,
  );
  return new File(
    [magic, salt, iv, encrypted],
    "Dobli-" + new Date().toISOString().slice(0, 10) + ".dobli",
    { type: "application/octet-stream" },
  );
}
async function unpack(file, password) {
  if (file.size > maxBytes || file.size <= 52) throw Error("file");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!magic.every((b, i) => b === bytes[i])) throw Error("file");
  const key = await keyFor(password, bytes.subarray(8, 24), "decrypt");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.subarray(24, 36), additionalData: magic },
    key,
    bytes.subarray(36),
  );
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plain));
}
const safeSteps = [
  "choose",
  "linkedin",
  "import",
  "write",
  "tap",
  "suggest",
  "edit",
  "profile",
  "details",
  "pictures",
  "social",
  "models",
];
function encodeDraft(doc, images) {
  return {
    schema: 1,
    importJob: doc.importJob || undefined,
    portfolio: doc.portfolio,
    fields: backupFields(doc.fields),
    images,
    label: doc.label,
    raw: doc.raw,
    proposal: doc.proposal,
    imported: doc.imported,
    readingInfo: doc.readingInfo,
    goal: validGoal(doc.goal),
    picked: doc.picked,
    activityArea: doc.activityArea,
    custom: doc.custom,
    hidden: doc.hidden,
    key: doc.pinned?.key,
    designVersion: doc.pinned?.version,
    chosen: doc.chosen,
    pdfView: doc.pdfView,
    step: safeSteps.includes(doc.step) ? doc.step : "models",
    history: doc.history?.filter((s) => safeSteps.includes(s)).slice(-60),
  };
}
function decodeDraft(payload, decodeRemote) {
  if (
    payload.kind ||
    !payload.fields ||
    typeof payload.fields !== "object" ||
    !/^(cv|site)-\d+$/.test(payload.key) ||
    !Number.isSafeInteger(payload.designVersion) ||
    payload.designVersion < 1 ||
    !Array.isArray(payload.images?.gallery) ||
    payload.images.gallery.some((img) => typeof img !== "string")
  )
    throw Error("schema");
  // Resolve the exact installed edition. Never hydrate a user-supplied template.
  const { snapshot, images } = decodeRemote(payload);
  if (!snapshot.pinned || snapshot.pinned.key !== payload.key)
    throw Error("schema");
  const string = (x) => (typeof x === "string" ? x : "");
  Object.assign(snapshot, {
    label: string(payload.label).slice(0, 100),
    proposal: string(payload.proposal),
    imported: string(payload.imported),
    pdfView: payload.pdfView === true,
    chosen: payload.chosen === true,
    goal: validGoal(payload.goal),
    activityArea: string(payload.activityArea).slice(0, 60),
    picked: Array.isArray(payload.picked)
      ? payload.picked
          .filter((x) => typeof x === "string" && x.length <= 200)
          .slice(0, 200)
      : [],
    history: Array.isArray(payload.history)
      ? payload.history.filter((s) => safeSteps.includes(s)).slice(-60)
      : [],
    hasImages: !!(images.photo || images.gallery.length),
    versions: [],
  });
  // A partial reading contains text only. Resuming still requires choosing
  // the identical source PDF. Do not hydrate arbitrary job properties.
  if (payload.importJob) {
    const { name, fingerprint, total, pages, notes } = payload.importJob;
    if (
      typeof name !== "string" ||
      typeof fingerprint !== "string" ||
      !/^([0-9]{1,3}-){31}[0-9]{1,3}$/.test(fingerprint) ||
      !Number.isInteger(total) ||
      total < 1 ||
      total > 20 ||
      !Array.isArray(pages) ||
      !pages.length ||
      pages.length > total ||
      !pages.every((page) => typeof page === "string") ||
      !Array.isArray(notes) ||
      notes.length !== pages.length
    )
      throw Error("schema");
    snapshot.importJob = {
      name: name.slice(0, 255),
      fingerprint,
      total,
      pages,
      notes: notes.map(
        (note) =>
          note && {
            original: string(note.original),
            ocr: note.ocr === true,
            uncertain: Array.isArray(note.uncertain)
              ? note.uncertain
                  .filter(
                    (word) => typeof word === "string" && word.length <= 45,
                  )
                  .slice(0, 6)
              : [],
          },
      ),
    };
  }
  const info = payload.readingInfo;
  if (info && snapshot.imported) {
    snapshot.readingInfo = {
      ocr: info.ocr === true,
      sourceOrder: info.sourceOrder === true,
      other: string(info.other),
      uncertain: Array.isArray(info.uncertain)
        ? info.uncertain
            .filter((w) => typeof w === "string" && w.length <= 200)
            .slice(0, 100)
        : [],
    };
  }
  if (safeSteps.includes(payload.step)) snapshot.step = payload.step;
  // Published links and export screens are intentionally not restored.
  // After resuming in Models, Back must return to the preceding editor step.
  while (snapshot.history.at(-1) === snapshot.step) snapshot.history.pop();
  return { snapshot, images };
}

function requestFile({ name, read, active, build, icon, partial }) {
  const dialog = document.createElement("dialog");
  dialog.className = "review localCopy";
  dialog.setAttribute("aria-labelledby", "copyHeading");
  dialog.innerHTML =
    '<div class="copyIcon">' +
    icon +
    '</div><h2 id="copyHeading">' +
    (read ? "Abrir uma cópia" : "Proteger minha cópia") +
    "</h2>" +
    (read
      ? '<p>Escolha um arquivo .dobli. A leitura acontece aqui. Você vai conferir os dados antes de salvar.</p><label class="copyPick"><input type="file"><span>Escolher arquivo .dobli</span></label>'
      : "<p>A cópia de <b>" +
        esc(name) +
        "</b> inclui textos em edição, fotos e projetos, mesmo os ocultos. Originais da biblioteca e versões anteriores ficam de fora.</p>") +
    (partial
      ? "<p>Inclui o texto das páginas já lidas. Guarde o PDF original para continuar a leitura.</p>"
      : "") +
    "<label>" +
    (read ? "Senha da cópia" : "Crie uma senha para a cópia") +
    '<input type="password" name="secret" maxlength="128" autocomplete="off" placeholder="' +
    (read ? "Digite a senha" : "Pelo menos 15 caracteres") +
    '"></label>' +
    (read
      ? ""
      : '<label>Repita a senha<input type="password" name="repeat" autocomplete="off" maxlength="128"></label><small>Use uma frase exclusiva. Guarde a senha em outro lugar. O Dobli não consegue recuperá-la.</small>') +
    '<p role="status" hidden></p><button type="button" class="primary">' +
    (read ? "Ler e conferir" : "Criar arquivo com senha") +
    '</button><button type="button">Cancelar</button>';
  const [ok, cancel] = dialog.querySelectorAll("button");
  const file = dialog.querySelector("[type=file]"),
    status = dialog.querySelector("[role=status]");
  if (file)
    file.onchange = () =>
      (dialog.querySelector(".copyPick span").textContent =
        file.files[0]?.name || "Escolher arquivo .dobli");
  const say = (text) => {
    status.hidden = false;
    status.textContent = text;
  };
  return new Promise((resolve) => {
    let result;
    dialog.onclose = () => {
      for (const input of dialog.querySelectorAll("input")) input.value = "";
      dialog.remove();
      resolve(result);
    };
    cancel.onclick = () => dialog.close();
    ok.onclick = async () => {
      const password = dialog.querySelector("[name=secret]").value;
      if (read && !file.files.length) return say("Escolha o arquivo .dobli.");
      if (!password) return say("Digite a senha da cópia.");
      if (!read && password !== dialog.querySelector("[name=repeat]").value)
        return say("As senhas são diferentes. Confira e tente de novo.");
      ok.disabled = true;
      const inputs = dialog.querySelectorAll("input");
      inputs.forEach((input) => (input.disabled = true));
      say(read ? "Conferindo a cópia…" : "Preparando sua cópia…");
      try {
        if (!read) {
          const issue = await evaluate(password, "");
          if (issue) return say(issue);
        }
        if (!active() || !dialog.open) return;
        const value = await build(password, file?.files[0]);
        if (!active() || !dialog.open) return;
        result = value;
        dialog.close();
      } catch (e) {
        if (e.message === "Versão indisponível")
          say(
            "Esta edição do modelo não está disponível. Atualize os modelos e tente de novo.",
          );
        else if (read)
          say(
            "Confira a senha e o arquivo .dobli de até 24 MB. Nada foi salvo.",
          );
        else
          say(
            e.message === tooLarge || e.message.startsWith("Termine a leitura")
              ? e.message
              : "Não consegui preparar a cópia. Confira o espaço e tente de novo.",
          );
      } finally {
        ok.disabled = false;
        inputs.forEach((input) => (input.disabled = false));
      }
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}
export async function exportLocal({ doc, name, load, active, icon, save }) {
  const file = await requestFile({
    name,
    partial: !!doc.importJob,
    active,
    icon,
    build: async (password) => pack(encodeDraft(doc, await load()), password),
  });
  if (file && active()) await save(file);
}
export async function importLocal({ decodeRemote, active, icon, space }) {
  const copy = await requestFile({
    read: true,
    active,
    icon,
    build: async (password, file) =>
      decodeDraft(await unpack(file, password), decodeRemote),
  });
  if (!copy || !active()) return;
  const { snapshot: x, images } = copy;
  const count = images.gallery.length + Number(!!images.photo);
  const label = x.label || x.fields.name || "Sem título";
  const ok = await ask(
    "Salvar como novo documento?",
    "<p><b>" +
      esc(label) +
      "</b></p><p>" +
      (x.portfolio ? "Portfólio" : "Currículo") +
      " · " +
      esc(x.pinned.name) +
      " · " +
      count +
      (count === 1 ? " foto" : " fotos") +
      (x.importJob
        ? "</p><p>A leitura está pausada. Escolha o mesmo PDF para continuar."
        : "") +
      "</p><p>Os textos e as fotos ficarão em " +
      esc(space) +
      " neste aparelho. Nenhum documento será substituído. O envio automático começa desligado.</p>",
    "Salvar como novo",
  );
  if (ok && active()) return copy;
}
