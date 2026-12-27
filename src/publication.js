import {
  Check,
  Globe,
  Clock3,
  ShieldCheck,
  Copy,
  ZoomIn,
  ZoomOut,
  Send,
  Trash2,
  ArrowLeft,
  FileCheck2,
} from "lucide";
import QR from "qrcode";
import { hostFor, publicURL, validSlug } from "../publication/address.mjs";
import { esc } from "./site";
import { proposal } from "./links";
import { paperCheck } from "./paper-check";
import { mountPages } from "./preview-pages";
import { ask } from "./feedback";
import { fields } from "./profile-labels.mjs";
import { publicationRequest } from "./cloud";
import { generation, state, settled, failure } from "./library";
import pose from "../assets/poses/mostrar.webp";

const daysList = new Map([
  [7, "7 dias"],
  [30, "30 dias"],
  [90, "90 dias"],
  [0, "Sem prazo"],
]);
const labels = {
  ...fields,
  education: "Formação, cursos e certificados",
  gallery: "Fotos dos trabalhos",
  photo: "Foto de perfil",
};
const keys = [
  "bio",
  "experience",
  "education",
  "skills",
  "languages",
  "projects",
  "email",
  "contact",
  "city",
  "linkedin",
  "networks",
  "photo",
  "gallery",
];
const optional = new Set([
  "email",
  "contact",
  "city",
  "linkedin",
  "networks",
  "photo",
  "gallery",
]);
const addressFor = (r) => publicURL(r.kind, r.slug);
const date = (s) =>
  new Date(s).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
function bodyFor(output) {
  if (typeof output === "string") return output;
  let binary = "";
  for (let i = 0; i < output.length; i += 8192)
    binary += String.fromCharCode(...output.subarray(i, i + 8192));
  return btoa(binary);
}
// Project descriptions and photographs belong to the same indexed collection.
// Never pass the original document, attachment, draft text or metadata to a renderer.
function selectedData(source, chosen) {
  const data = { name: source.name, role: source.role, gallery: [] };
  for (const k of chosen) data[k] = source[k];
  if (source.works?.length) {
    if (chosen.has("projects")) {
      data.works = source.works.map((w) =>
        chosen.has("gallery") ? w : { ...w, count: 0, compare: false },
      );
    } else data.gallery = [];
  }
  return data;
}
export function openPublications({
  editor,
  svg,
  btn,
  make,
  source,
  save,
  copy,
  whatsapp,
  celebrate,
  onStatus,
}) {
  if (document.querySelector("dialog.publication")) return;
  const scope = generation(),
    doc = editor?.current,
    portfolio = editor?.portfolio;
  const kind = portfolio ? "perfil" : "cv",
    word = portfolio ? "portfólio" : "currículo";
  let live = PUBLICATION_ENABLED && !!state().scope;
  const valid = () =>
    d.open &&
    scope === generation() &&
    (!editor || (editor.current === doc && editor.portfolio === portfolio));
  const d = document.createElement("dialog");
  d.className = "review publication" + (portfolio ? " forSite" : "");
  d.setAttribute(
    "aria-label",
    editor ? "Preparar publicação" : "Minhas publicações",
  );
  document.body.append(d);
  const action = (a, t, style = "") => btn(a, t, style);
  const primary = (a, t) => action(a, t, "primary");
  const hint = (t) =>
    '<p class="pubHint">' + svg(ShieldCheck) + "<span>" + t + "</span></p>";
  const options = editor
    ? keys.filter(
        (k) => source[k]?.length || (k === "projects" && source.works?.length),
      )
    : [];
  const chosen = new Set(options.filter((k) => !optional.has(k)));
  const plan = editor?.publicPlan?.kind === kind ? editor.publicPlan : null;
  let slug = editor ? proposal(source.name, portfolio, plan).split("/")[1] : "";
  let days = daysList.has(plan?.days) ? plan.days : 30;
  let access = plan?.protected ? "set" : "open",
    password = null;
  const protection = () =>
    access === "open"
      ? "Sem senha"
      : access === "keep"
        ? "Manter senha"
        : "Com senha";
  let expiresTimer;
  let current,
    rows = [],
    output,
    dispose,
    locked = false,
    serial = 0;
  function cleanup() {
    ++serial;
    clearTimeout(expiresTimer);
    dispose?.();
    dispose = null;
    output = null;
  }
  function error(text) {
    const m = d.querySelector("[role=alert]");
    if (!m) return;
    m.textContent = text;
    m.focus({ preventScroll: true });
    m.scrollIntoView({ block: "nearest" });
  }
  function view(page, title, body, footer) {
    cleanup();
    d.dataset.phase = page;
    d.innerHTML = `<div class="pubScroll"><div class="pubLead"><img alt="" src="${pose}"><div><small>${editor ? (portfolio ? "Portfólio" : "Currículo") : "Conta Dobli"}</small><h2 tabindex="-1">${title}</h2></div></div>${body}<p role="alert" tabindex="-1"></p></div><div class="pubBar">${footer}</div>`;
    d.querySelector("h2").focus({ preventScroll: true });
    d.querySelector(".pubScroll").scrollTop = 0;
  }
  function stepOne() {
    view(
      "address",
      current ? "Manter meu endereço" : "Escolher endereço",
      `<div class="pubCard"><label for="pubSlug">${svg(Globe)} Link do ${word}</label>
      <div class="slugBox"><span>${hostFor(kind)}/</span><input id="pubSlug" type="text" spellcheck="false" autocapitalize="none" autocomplete="off" maxlength="48" value="${esc(slug)}" ${current ? "readonly" : ""}></div>
      <small>${current ? "O endereço continua o mesmo." : "Use de 3 a 48 letras minúsculas, números ou hífens. A disponibilidade será conferida ao publicar."}</small></div>
      <fieldset><legend>${svg(Clock3)} Por quanto tempo?</legend>
      ${[...daysList].map(([n, label]) => `<label><input type="radio" name="days" value="${n}" ${n === days ? "checked" : ""}><span>${label}</span></label>`).join("")}</fieldset>
      ${!live ? paperCheck({ name: "planProtection", title: "Planejar link com senha", detail: "Você cria a senha ao publicar.", checked: access === "set", coral: portfolio }) : ""}
      ${hint(live ? "O prazo conta a partir de cada publicação ou atualização confirmada." : "Prévia privada. Você pode testar e salvar o endereço neste aparelho. Nada vai para a internet.")}`,
      primary("fields", "Escolher o que mostrar") + action("close", "Cancelar"),
    );
  }
  function accessPage() {
    password = null;
    const choices = current?.protected
      ? [
          ["keep", "Manter a senha"],
          ["set", "Trocar a senha"],
          ["open", "Remover a senha"],
        ]
      : [
          ["open", "Abrir com o link"],
          ["set", "Exigir senha"],
        ];
    view(
      "access",
      "Quem pode abrir?",
      '<fieldset class="accessOptions"><legend>' +
        svg(ShieldCheck) +
        " Acesso ao link</legend>" +
        choices
          .map(
            ([value, label]) =>
              `<label><input type="radio" name="access" value="${value}" ${access === value ? "checked" : ""}><span>${label}</span></label>`,
          )
          .join("") +
        "</fieldset>" +
        '<div class="pubCard" id="passwordCard"><label for="pubPass">Crie uma senha para o link</label><input id="pubPass" type="password" autocomplete="new-password" maxlength="72"><small>Use pelo menos 12 caracteres. Evite a senha da sua conta.</small><label for="pubAgain">Repita a senha</label><input id="pubAgain" type="password" autocomplete="new-password" maxlength="72"></div><div id="accessHint"></div>',
      primary("checkAccess", "Conferir a prévia") +
        action("edit", svg(ArrowLeft) + "Voltar"),
    );
    accessHint();
  }
  function accessHint() {
    const card = d.querySelector("#passwordCard");
    if (!card) return;
    access = d.querySelector("[name=access]:checked").value;
    card.hidden = access !== "set";
    if (card.hidden)
      for (const input of card.querySelectorAll("input")) input.value = "";
    d.querySelector("#accessHint").innerHTML = hint(
      access === "open"
        ? "Qualquer pessoa com o link poderá ver e baixar uma cópia."
        : "Envie a senha separadamente. Ela não vai no link nem no QR code. Cinco erros bloqueiam a abertura por 10 minutos.",
    );
  }
  function fieldsPage() {
    password = null;
    view(
      "fields",
      "O que pode aparecer?",
      `<p>Seu nome e sua profissão aparecem na prévia. Escolha os outros dados.</p>
      <div class="pubCard"><b>${esc(source.name)}</b><p>${esc(source.role)}</p></div>
      ${options.map((k) => paperCheck({ name: k, title: labels[k], checked: chosen.has(k), coral: portfolio, detail: optional.has(k) ? "Só aparece se você marcar." : undefined })).join("")}
      ${hint("Confira se os textos e as fotos revelam dados pessoais. Suas escolhas aqui não alteram o original.")}`,
      primary("preview", live ? "Escolher o acesso" : "Conferir a prévia") +
        action("address", svg(ArrowLeft) + "Voltar"),
    );
    linkGallery();
  }
  function linkGallery() {
    const photos = d.querySelector('[name="gallery"]'),
      projects = d.querySelector('[name="projects"]');
    if (!source?.works?.length || !projects || !photos) return;
    photos.disabled = !projects.checked;
    if (!projects.checked) photos.checked = false;
    photos.closest("label").hidden = photos.disabled;
  }
  async function preview() {
    view(
      "preview",
      "Confira antes de mostrar",
      `<div class="pubCard"><b>${esc(hostFor(kind) + "/" + slug)}</b><small>${daysList.get(days)} · ${protection()} · ${live ? "Aguardando confirmação" : "Prévia privada"}</small></div>
      <div class="pubPreview" aria-busy="true"><p>Montando seu ${word}…</p></div>
      ${portfolio ? "" : action("zoomPdf", svg(ZoomIn) + "Ampliar leitura")}
      ${hint(live ? (access === "open" ? "Qualquer pessoa com o link poderá abrir e salvar uma cópia." : "Será preciso ter o link e a senha. Quem abrir poderá salvar uma cópia.") : "A proposta guarda o endereço, o prazo e a preferência de acesso neste aparelho. Nada foi reservado ou publicado.")}`,
      primary(
        "approve",
        live
          ? svg(Send) +
              (current?.status === "live"
                ? "Atualizar publicação"
                : "Publicar agora")
          : svg(Check) + "Salvar proposta",
      ) + action("edit", "Mudar informações"),
    );
    const n = serial,
      host = d.querySelector(".pubPreview"),
      ok = d.querySelector("[data-action=approve]");
    ok.disabled = true;
    function ready() {
      if (!valid() || n !== serial) return;
      host.setAttribute("aria-busy", "false");
      if (!host.querySelector("canvas,iframe")) return;
      if (new Blob([output]).size > (portfolio ? 8000000 : 6000000)) {
        error("O arquivo ficou grande. Reduza as fotos para publicar.");
        return;
      }
      ok.disabled = false;
    }
    try {
      const result = await make(selectedData(source, chosen));
      if (!valid() || n !== serial) return;
      output = result;
      if (portfolio) {
        const frame = document.createElement("iframe");
        frame.title = "Prévia do portfólio";
        frame.setAttribute("sandbox", "allow-scripts");
        frame.onload = ready;
        frame.srcdoc = result;
        host.replaceChildren(frame);
      } else {
        dispose = mountPages(host, result, false, ready);
      }
    } catch {
      if (valid() && n === serial)
        error("Não consegui montar a prévia. Volte e confira as informações.");
    }
  }
  function detail(row) {
    current = row;
    if (editor) {
      access = row.protected ? "keep" : "open";
      slug = row.slug;
      if (daysList.has(row.valid_days)) days = row.valid_days;
    }
    const active =
      row.status === "live" &&
      (!row.expires_at || Date.parse(row.expires_at) > Date.now());
    const address = addressFor(row);
    view(
      "detail",
      active
        ? "Publicação no ar"
        : row.status === "removed"
          ? "Fora do ar"
          : "Prazo encerrado",
      `<div class="pubCard"><b>${esc(address)}</b><small>${active ? (row.protected ? "Com senha · " : "Sem senha · ") : ""}${row.status === "removed" ? "Conteúdo retirado" : row.expires_at ? "Validade até " + date(row.expires_at) : "Sem prazo"}</small>
      ${active ? '<img class="pubQR" alt="QR code da publicação">' : ""}</div>
      ${row.status !== "removed" ? action("withdraw", svg(Trash2) + "Retirar do ar", "pubRemove") : ""}
      ${active ? hint("Este link mostra a última publicação confirmada. Alterações no rascunho ficam privadas.") + action("copyLive", svg(Copy) + "Copiar link") + action("waLive", "Enviar link no WhatsApp") : ""}`,
      (editor
        ? primary(
            "address",
            active ? "Preparar atualização" : "Preparar nova publicação",
          )
        : action("list", "Ver todas")) + action("close", "Fechar"),
    );
    if (active) {
      const target = d.querySelector(".pubQR");
      if (row.expires_at) {
        const tick = () => {
          if (!valid() || !target.isConnected) return;
          const ms = Date.parse(row.expires_at) - Date.now();
          if (ms > 0) expiresTimer = setTimeout(tick, Math.min(ms, 86400000));
          else detail({ ...row, status: "expired" });
        };
        tick();
      }
      QR.toDataURL(address, { width: 512, margin: 4 })
        .then((img) => (target.src = img))
        .catch(() => target.remove());
    }
  }
  function list() {
    view(
      "list",
      "Minhas publicações",
      rows
        .map((r, i) =>
          action(
            "row:" + i,
            svg(r.kind === "cv" ? FileCheck2 : Globe) +
              `<span>${esc(addressFor(r))}<small>${{ live: "No ar", expired: "Expirada", removed: "Fora do ar" }[r.status]} · ${date(r.changed_at)}</small></span>`,
            "pubItem",
          ),
        )
        .join("") || "<p>Você ainda não publicou nenhum documento.</p>",
      action("close", "Fechar"),
    );
  }
  async function refresh() {
    if (!live) return stepOne();
    view(
      "loading",
      "Consultando publicações",
      "<p role='status'>Conferindo os endereços desta conta…</p>",
      action("close", "Cancelar"),
    );
    try {
      const pilot = await publicationRequest("publication_pilot");
      if (!valid()) return;
      if (!pilot && editor) {
        live = false;
        return stepOne();
      }
      rows = await publicationRequest("my_publications");
      if (!valid()) return;
      current = rows.find((r) => r.kind === kind && r.document_key === doc);
      if (editor) onStatus(current);
      if (!editor) list();
      else if (current) detail(current);
      else stepOne();
    } catch {
      if (editor && valid()) onStatus(null);
      if (valid())
        view(
          "failed",
          "Não consegui consultar",
          "<p>Confira sua conexão e tente novamente.</p>",
          primary("list", "Tentar de novo") + action("close", "Fechar"),
        );
    }
  }
  async function perform(a, b) {
    if (a === "close") return d.close();
    if (a === "list") return refresh();
    if (a.startsWith("row:")) return detail(rows[Number(a.split(":")[1])]);
    if (a === "address") return stepOne();
    if (a === "fields") {
      slug = d.querySelector("#pubSlug").value.trim().toLowerCase();
      if (!validSlug(slug))
        return error(
          "Escolha outro endereço. Use letras sem acento, números e hífens entre as palavras.",
        );
      if (!live)
        access = d.querySelector("[name=planProtection]").checked
          ? "set"
          : "open";
      days = Number(d.querySelector("[name=days]:checked").value);
      return fieldsPage();
    }
    if (a === "edit") return fieldsPage();
    if (a === "zoomPdf") {
      const host = d.querySelector(".pubPreview");
      const zoom = host.classList.toggle("enlarged");
      b.innerHTML = zoom
        ? svg(ZoomOut) + "Ajustar à tela"
        : svg(ZoomIn) + "Ampliar leitura";
      if (!zoom) host.scrollLeft = 0;
      host.scrollIntoView({ block: "nearest" });
      return;
    }
    if (a === "preview") {
      chosen.clear();
      for (const k of options)
        if (d.querySelector('[name="' + k + '"]').checked) chosen.add(k);
      return live ? accessPage() : preview();
    }
    if (a === "checkAccess") {
      if (access === "set") {
        const input = d.querySelector("#pubPass").value;
        if ([...input.trim()].length < 12)
          return error("Use pelo menos 12 caracteres.");
        if (new TextEncoder().encode(input).length > 72)
          return error("Essa senha ficou longa. Use menos caracteres.");
        if (input !== d.querySelector("#pubAgain").value)
          return error("As senhas não conferem. Digite novamente.");
        password = input;
      }
      return preview();
    }
    if (a === "approve" && !live) {
      if (await save({ slug, days, protected: access === "set" })) {
        if (valid()) d.close();
      } else error("Não consegui salvar. Verifique o espaço no aparelho.");
      return;
    }
    if (!live) return;
    if (a === "copyLive" || a === "waLive") {
      if (
        current.status !== "live" ||
        (current.expires_at && Date.parse(current.expires_at) <= Date.now())
      )
        return refresh();
      const address = addressFor(current);
      if (a === "waLive") whatsapp(address);
      else if (await copy(address)) b.textContent = "Link copiado";
      return;
    }
    if (a === "withdraw") {
      if (
        !(await ask(
          "Retirar do ar?",
          "<p>O link e o QR code deixarão de abrir a publicação. Cópias já baixadas não serão apagadas.</p>",
          "Retirar do ar",
        )) ||
        !valid()
      )
        return;
      await publicationRequest("withdraw", {
        p_kind: current.kind,
        p_slug: current.slug,
        p_revision: current.revision,
      });
    } else if (a === "approve" && output) {
      if (!(await settled()) || failure(doc) || !valid())
        return error("Salve seu documento antes de publicar.");
      if (
        !(await ask(
          "Confirmar publicação?",
          "<p>" +
            esc(publicURL(kind, slug)) +
            "</p><p>O " +
            word +
            (access === "open"
              ? current?.protected
                ? " ficará sem senha. Qualquer pessoa com o link poderá abrir. "
                : " ficará disponível para qualquer pessoa com o link. "
              : " exigirá o link e a senha. ") +
            (days
              ? "Prazo de " + days + " dias."
              : "Sem data para sair do ar.") +
            (current?.status === "live"
              ? " A publicação anterior será substituída."
              : "") +
            "</p>",
          "Confirmar publicação",
        )) ||
        !valid()
      )
        return;
      await publicationRequest("publish", {
        p_kind: kind,
        p_slug: slug,
        p_document: doc,
        p_days: days,
        p_revision: current?.revision || null,
        p_content: bodyFor(output),
        p_access: access,
        p_password: password,
      });
    } else return;
    if (valid()) {
      await refresh();
      if (a === "approve" && valid() && d.querySelector(".pubQR"))
        celebrate(d.querySelector(".pubLead"));
    }
  }
  d.oninput = () => {
    const message = d.querySelector("[role=alert]");
    if (message) message.textContent = "";
  };
  d.onchange = () => {
    linkGallery();
    accessHint();
  };
  d.onclick = async (e) => {
    const b = e.target.closest("button[data-action]");
    if (!b || b.disabled || locked || !valid()) return;
    const a = b.dataset.action;
    if (a === "close" || a === "edit") {
      return perform(a, b);
    }
    locked = true;
    b.disabled = true;
    try {
      await perform(a, b);
    } catch (e) {
      if (!valid()) return;
      if (["address_limit", "file_limit"].includes(e.message)) {
        view(
          "limit",
          "Limite de publicações",
          "<p>" +
            (e.message === "file_limit"
              ? "O piloto permite até 8 arquivos. Retire uma publicação anterior ou vencida antes de adicionar outra."
              : "Você já reservou 24 endereços. Atualize um documento existente.") +
            "</p>",
          action("close", "Fechar"),
        );
      } else if (e.code === "23505") {
        stepOne();
        error("Este endereço já está em uso. Tente outro.");
      } else
        view(
          "failed",
          "Confira o estado do link",
          "<p>A versão pode ter mudado ou a conexão falhou. Consulte a lista antes de tentar novamente.</p>",
          primary("list", "Conferir publicações") + action("close", "Fechar"),
        );
    } finally {
      if (d.dataset.phase !== "preview") password = null;
      locked = false;
      b.disabled = false;
    }
  };
  d.oncancel = (e) => {
    if (locked) e.preventDefault();
  };
  d.onclose = () => {
    password = null;
    cleanup();
    d.remove();
  };
  d.showModal();
  refresh();
}
