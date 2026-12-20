import { backupFields } from "./records.mjs";
import * as lib from "./library";
import { syncRemote } from "./cloud";
import { ask } from "./feedback";
import { esc } from "./site";

const current = () => lib.state().sync;
const label = (x) =>
  (x.kind === "profile"
    ? "Perfil Dobli"
    : x.label ||
      x.fields.name ||
      (x.portfolio ? "Meu portfólio" : "Meu currículo")
  )
    .trim()
    .slice(0, 160) || "Documento";
const stable = () => ["saved", "ready"].includes(lib.state().status);
const valid = (token) => token === lib.generation() && !!lib.state().scope;
let working = false,
  timer,
  notify,
  dialog;
async function record(id, link, token) {
  if (!valid(token)) throw Error("scope");
  const sync = { ...current() };
  if (link) sync[id] = link;
  else delete sync[id];
  if (!(await lib.preference({ sync })) || !valid(token)) throw Error("prefs");
}
async function capture(x) {
  const { photo, gallery } = await lib.pictures(x.id);
  const payload = {
    schema: 1,
    fields: backupFields(x.fields),
    images: { photo, gallery },
    ...(x.kind === "profile"
      ? { kind: "profile" }
      : {
          portfolio: x.portfolio,
          raw: x.raw || "",
          custom: x.custom || {},
          hidden: x.hidden || [],
          key: x.chosen ? x.pinned.key : null,
          designVersion: x.chosen ? x.pinned.version : 1,
        }),
  };
  const bytes = new TextEncoder().encode(JSON.stringify([label(x), payload]));
  if (bytes.length > 8000000) throw Error("size");
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return { payload, digest: Array.from(new Uint8Array(hash)).join(".") };
}
async function push(api, x, revision, token, manual) {
  const id = x.id;
  const { digest, payload } = await capture(x);
  if (!valid(token) || x !== lib.find(id) || !stable()) throw Error("retry");
  if (!manual && !current()[id]?.enabled) return;
  if (
    current()[id]?.revision === revision &&
    current()[id]?.digest === digest
  ) {
    if (manual)
      await record(
        id,
        { revision, digest, enabled: true, version: x.version },
        token,
      );
    return;
  }
  const row = await api.save(id, revision, label(x), payload);
  if (!valid(token) || !lib.find(id) || (!manual && !current()[id]?.enabled))
    return;
  await record(
    id,
    { revision: row.revision, digest, enabled: true, version: x.version },
    token,
  );
}
function schedule() {
  clearTimeout(timer);
  if (
    !lib.state().scope ||
    !stable() ||
    !Object.values(current()).some((v) => v.enabled)
  )
    return;
  timer = setTimeout(background, 1800);
}
async function background() {
  if (working) {
    schedule();
    return;
  }
  if (dialog?.open || !stable() || !lib.state().scope || !navigator.onLine)
    return;
  working = true;
  const token = lib.generation(),
    api = syncRemote(lib.state().scope);
  try {
    for (const [id, link] of Object.entries(current())) {
      if (!valid(token) || !stable()) break;
      const x = lib.find(id);
      if (!link.enabled || !x || x.version === link.version) continue;
      try {
        await push(api, x, link.revision, token, false);
      } catch (e) {
        if (!valid(token)) break;
        if (e.message !== "retry")
          notify(
            e.message === "size"
              ? "Reduza as fotos para sincronizar até 8 MB."
              : "Salvo aqui. Confira as versões em Sincronizar aparelhos.",
          );
      }
    }
  } finally {
    working = false;
  }
}
export function startSync(notice) {
  notify = notice;
  lib.shelf.subscribe((s, prev) => {
    if (
      s.status !== prev.status ||
      s.items !== prev.items ||
      s.profile !== prev.profile
    )
      schedule();
  });
  window.addEventListener("online", schedule);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) schedule();
  });
}

export async function syncPanel(decode, onChange) {
  const token = lib.generation();
  if (!valid(token)) return;
  if (working || !stable())
    return notify("Aguarde o salvamento e tente de novo.");
  const api = syncRemote(lib.state().scope);
  const d = (dialog = document.createElement("dialog"));
  d.className = "review sync";
  d.setAttribute("aria-label", "Sincronizar aparelhos");
  d.innerHTML =
    '<h2>Sincronizar aparelhos</h2><p>Escolha o que enviar automaticamente nesta conta. Para receber alterações, consulte a nuvem e confirme a versão.</p><p role="status"></p><div></div><button data-op="refresh">Consultar a nuvem</button><button data-op="close">Fechar</button>';
  const box = d.querySelector("div"),
    status = d.querySelector("[role=status]");
  let rows = [],
    loaded = false,
    busy = false;
  const button = (op, name) =>
    '<button data-op="' + op + '">' + name + "</button>";
  const lookup = (id) => rows.find((r) => r.item_key === id);
  function paint() {
    if (!valid(token)) return d.close();
    const ids = new Set([
      ...lib.all().map((x) => x.id),
      ...(lib.state().profile ? ["profile"] : []),
      ...rows.map((x) => x.item_key),
    ]);
    box.innerHTML =
      [...ids]
        .filter((id) => /^(profile|[a-f0-9]{32})$/.test(id))
        .map((id) => {
          const x = lib.find(id),
            r = lookup(id),
            link = current()[id];
          const different = r && link?.revision !== r.revision;
          const text = !loaded
            ? "Sem conexão"
            : different && x
              ? "Versões diferentes"
              : !x
                ? lib.discarded(id)
                  ? "Na nuvem e na lixeira deste aparelho"
                  : "Só na nuvem"
                : link?.enabled
                  ? r
                    ? "Envio automático ativo"
                    : "Cópia removida da nuvem"
                  : "Envio desligado";
          return (
            '<section class="draft" data-id="' +
            id +
            '"><h2>' +
            esc(x ? label(x) : r.label) +
            "</h2><p>" +
            text +
            "</p>" +
            (x
              ? "<small>Aparelho · " +
                new Date(x.updated).toLocaleString("pt-BR") +
                "</small>"
              : "") +
            (r
              ? "<small>Nuvem · " +
                esc(r.label) +
                " · " +
                new Date(r.updated_at).toLocaleString("pt-BR") +
                "</small>"
              : "") +
            (x && link?.enabled ? button("pause", "Pausar envio") : "") +
            (x && loaded && (!link?.enabled || different || !r)
              ? button("send", r ? "Enviar minha versão" : "Ativar e enviar")
              : "") +
            (r
              ? button(
                  lib.discarded(id) ? "copy" : "receive",
                  lib.discarded(id)
                    ? "Trazer como cópia"
                    : x
                      ? "Usar versão da nuvem"
                      : "Trazer para o aparelho",
                ) +
                (x && id !== "profile"
                  ? button("copy", "Trazer como cópia")
                  : "") +
                button("delete", "Excluir da nuvem")
              : "") +
            "</section>"
          );
        })
        .join("") || "<p>Salve um perfil ou documento para começar.</p>";
  }
  async function refresh() {
    loaded = false;
    rows = [];
    status.textContent = "Consultando…";
    try {
      rows = await api.list();
      loaded = true;
      status.textContent = "Lista atualizada.";
    } catch {
      status.textContent =
        "Não consegui consultar a nuvem. Você pode pausar o envio aqui.";
    }
    paint();
  }
  async function perform(op, id) {
    if (op === "refresh") return refresh();
    const x = lib.find(id),
      r = lookup(id),
      link = current()[id],
      profile = id === "profile";
    if (op === "pause") {
      await record(id, null, token);
      paint();
      status.textContent = "Envio pausado. A cópia na nuvem foi mantida.";
      return;
    }
    const prompts = {
      send: [
        "Ativar envio automático?",
        "Enviar o nome, os dados preenchidos, o texto livre e as fotos atuais e futuras deste item para sua conta enquanto o app estiver aberto? Os arquivos originais ficam aqui." +
          (r ? " A versão na nuvem será substituída." : ""),
        "Ativar e enviar",
      ],
      receive: [
        "Usar esta versão?",
        "Baixar os dados e as fotos para este aparelho? " +
          (x
            ? profile
              ? "O perfil atual será substituído."
              : "Sua versão atual será guardada como cópia local."
            : "") +
          (link?.enabled
            ? " O envio continuará ativo."
            : " O envio automático ficará desligado."),
        "Confirmar e baixar",
      ],
      copy: [
        "Criar uma cópia local?",
        "Baixar os dados e imagens como outro documento, com o envio desligado?",
        "Baixar cópia",
      ],
      delete: [
        "Excluir esta versão da nuvem?",
        "O envio será pausado aqui. Os dados deste aparelho e os backups separados serão mantidos.",
        "Excluir da nuvem",
      ],
    };
    const [title, body, ok] = prompts[op];
    if (
      !(await ask(title, "<p>" + body + "</p>", ok)) ||
      !valid(token) ||
      !d.open
    )
      return;
    if (op === "send") await push(api, x, r?.revision, token, true);
    else if (op === "delete") {
      await api.remove(id, r.revision);
      await record(id, null, token);
    } else {
      const row = await api.fetch(id, r.revision);
      if (!valid(token) || !d.open || x !== lib.find(id)) throw Error("retry");
      const { snapshot, images } = decode(row.payload);
      if (x && profile) {
        const fields = new Set([
          ...Object.keys(x.fields),
          ...Object.keys(snapshot.fields),
        ]);
        const changed = [...fields].filter(
          (k) =>
            k !== "records" &&
            k !== "workGroups" &&
            (x.fields[k] || "") !== (snapshot.fields[k] || ""),
        );
        const differences = changed
          .map(
            (k) =>
              "<p><s>" +
              esc(x.fields[k] || "Em branco") +
              "</s> → <b>" +
              esc(snapshot.fields[k] || "Em branco") +
              "</b></p>",
          )
          .join("");
        if (
          !(await ask(
            "Conferir o perfil",
            differences +
              "<p>As fotos e os projetos deste perfil serão substituídos pelos da nuvem.</p>" +
              (snapshot.fields.workGroups || [])
                .map(
                  (g) =>
                    "<p>" +
                    esc(g.title) +
                    " · " +
                    g.photos.length +
                    " foto(s) · " +
                    (g.show ? "Selecionado" : "Fora da seleção") +
                    "</p>",
                )
                .join(""),
            "Usar este perfil",
          )) ||
          !valid(token) ||
          !d.open
        )
          return;
      }
      if ((snapshot.kind === "profile") !== profile) throw Error("schema");
      if (x && !profile && op !== "copy") {
        const media = await lib.bundle(id);
        if (
          !valid(token) ||
          !(await lib.keep(
            {
              ...x,
              id: lib.uid(),
              label: ("Antes de sincronizar · " + label(x)).slice(0, 100),
            },
            media,
          ))
        )
          throw Error("copy");
      }
      const target = op === "copy" ? lib.uid() : id;
      const next = {
        ...snapshot,
        id: target,
        label: row.label,
        hasImages: !!(images.photo || images.gallery.length),
      };
      if (
        !valid(token) ||
        x !== lib.find(id) ||
        !(await lib.keep(next, images))
      )
        throw Error("save");
      if (op !== "copy") {
        const local = lib.find(id);
        const { digest } = await capture(local);
        await record(
          id,
          {
            enabled: !!link?.enabled,
            revision: row.revision,
            version: local.version,
            digest,
          },
          token,
        );
      }
      onChange();
    }
    await refresh();
    if (loaded)
      status.textContent =
        op === "delete"
          ? "Versão excluída."
          : op === "send"
            ? "Envio automático ativo."
            : "Salvo neste aparelho.";
  }
  function setBusy(value) {
    busy = value;
    d.querySelectorAll("button").forEach((b) => {
      b.disabled = value;
    });
  }
  d.onclick = async (e) => {
    const b = e.target.closest("button");
    if (!b || busy || !valid(token)) return;
    if (b.dataset.op === "close") return d.close();
    setBusy(true);
    try {
      await perform(b.dataset.op, b.closest("section")?.dataset.id);
    } catch (err) {
      if (!valid(token)) return;
      await refresh();
      status.textContent =
        err.message === "size"
          ? "Reduza as fotos para sincronizar até 8 MB."
          : err.message === "Versão indisponível"
            ? "Atualize os modelos antes de baixar."
            : "Não consegui concluir. Confira as versões e tente novamente.";
    } finally {
      setBusy(false);
    }
  };
  d.oncancel = (e) => {
    if (busy) e.preventDefault();
  };
  d.onclose = () => {
    d.remove();
    schedule();
  };
  document.body.append(d);
  d.showModal();
  setBusy(true);
  await refresh();
  setBusy(false);
}
