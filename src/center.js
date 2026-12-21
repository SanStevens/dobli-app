import { workManager } from "./work-editor";
import { readWorks, removeWorkPhoto } from "./works.mjs";
import { recordGroup } from "./record-editor";
import { copyRecords, setText } from "./records.mjs";
import { paperCheck } from "./paper-check";
import * as lib from "./library";
import { createStore } from "zustand/vanilla";
import {
  UserRound,
  FileText,
  FolderOpen,
  Type,
  Contrast,
  Volume2,
  Activity,
  RefreshCw,
  LockKeyhole,
  FileKey2,
  Settings,
  Heart,
  BookOpen,
  ImagePlus,
  Cloud,
  Store,
  Trash2,
  Download,
  Check,
  PenLine,
} from "lucide";
import { esc } from "./site";
import { jpeg, read } from "./read";
import { ask } from "./feedback";
import { catalog } from "./catalog";

const fields = {
  name: "Nome",
  role: "Profissão",
  area: "Área",
  email: "E-mail",
  contact: "Telefone",
  city: "Cidade",
  bio: "Resumo",
  experience: "Experiências",
  education: "Formação",
  courses: "Cursos",
  certificates: "Certificados",
  skills: "Habilidades",
  languages: "Idiomas",
  projects: "Projetos",
  linkedin: "LinkedIn",
  networks: "Outras redes",
};
const sections = [
  ["Apresentação", "name", "role", "area", "bio"],
  ["Contato e redes", "email", "contact", "city", "linkedin", "networks"],
  ["Experiência e projetos", "experience", "projects"],
  ["Formação e certificados", "education", "courses", "certificates"],
  ["Habilidades e idiomas", "skills", "languages"],
];
const fmt = (n) =>
  n < 1048576
    ? Math.ceil(n / 1024) + " KB"
    : (n / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) +
      " MB";
const normal = () => ({ draft: null, changes: null, filter: "favorites" });
const ui = createStore(normal);
export const resetCenter = () => ui.setState(normal());
export const pages = [
  "hub",
  "personal",
  "origins",
  "vault",
  "privacy",
  "storage",
  "updates",
  "book",
  "collection",
  "documents",
  "pickfile",
  "picktext",
];
const asData = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
export async function archiveFile(file, certificate = false) {
  const generation = lib.generation();
  if (
    !file.size ||
    file.size > 16 * 1024 * 1024 ||
    !/[.](pdf|docx|txt|jpe?g|png)$/i.test(file.name)
  )
    throw Error("file");
  const data = await asData(file);
  if (generation !== lib.generation()) return false;
  return lib.keep(
    {
      id: lib.uid(),
      kind: "file",
      name: file.name,
      certificate,
      size: file.size,
      hasImages: true,
    },
    { data },
  );
}
async function original(id) {
  const x = lib.find(id);
  const { data } = await lib.pictures(id);
  const ext = x.name.split(".").pop().toLowerCase();
  const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (v) =>
    v.charCodeAt(0),
  );
  const type = {
    pdf: "application/pdf",
    txt: "text/plain",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
  }[ext];
  return new File([bytes], x.name, { type });
}
function subset(data) {
  const values = { gallery: [...(data.gallery || [])] };
  for (const k of [...Object.keys(fields), "photo"])
    if (data[k]) values[k] = data[k];
  if (data.workGroups !== undefined)
    values.workGroups = readWorks(data.workGroups, values.gallery.length);
  return copyRecords(values, data);
}
export function center({
  btn,
  opt,
  svg,
  title,
  go,
  render,
  account,
  notice,
  docName,
}) {
  const { profile, files, texts, quiet, favorites, recent } = lib.state();
  const { draft, changes, filter } = ui.getState();
  const button = (a, t, icon, cls = "") =>
    btn(a, (icon ? svg(icon) : "") + t, cls);
  const item = (a, i, t, h) => opt(a, i, t, h);
  const who = account ? esc(account) : "Modo visitante";

  function view(page) {
    const usage = ["privacy", "storage"].includes(page) ? lib.usage() : null;
    if (page === "hub")
      return (
        '<section class="identity"><i>' +
        svg(UserRound) +
        "</i><div><h1>" +
        esc(profile?.fields.name || "Meu Dobli") +
        "</h1><small>" +
        who +
        "</small></div></section>" +
        item(
          "personal",
          UserRound,
          "Meu Perfil Dobli",
          profile
            ? "Editar informações e fotos"
            : "Preencher uma vez e usar quando quiser",
        ) +
        item(
          "documents",
          FolderOpen,
          "Meus documentos",
          lib.all().length + " neste aparelho",
        ) +
        item(
          "collection",
          Heart,
          "Favoritos e recentes",
          "Rever os modelos que escolhi",
        ) +
        item(
          "vault",
          FileText,
          "Arquivos e certificados",
          files.length === 1
            ? "1 arquivo guardado"
            : files.length + " arquivos guardados",
        ) +
        item(
          "book",
          BookOpen,
          "Textos aprovados",
          texts.length === 1
            ? "1 texto para reutilizar"
            : texts.length + " textos para reutilizar",
        ) +
        item(
          "cloud",
          Cloud,
          account ? "Minha conta e cópias" : "Entrar ou criar conta",
          "Cópias privadas na nuvem",
        ) +
        item(
          "privacy",
          Settings,
          "Privacidade e preferências",
          "Acessibilidade, modelos e dados",
        )
      );
    if (page === "documents")
      return (
        title("Meus documentos") +
        ["Currículos", "Portfólios"]
          .map((t, i) =>
            item(
              "listKind:" + i,
              i ? Store : FileText,
              t,
              lib.sorted(!!i).length + " neste aparelho",
            ),
          )
          .join("") +
        item(
          "importLocal",
          FileKey2,
          "Abrir uma cópia",
          "Recupere um arquivo .dobli com sua senha.",
        ) +
        item(
          "trash",
          Trash2,
          "Ver lixeira",
          lib.state().trash.length
            ? "Recupere seus documentos."
            : "A lixeira está vazia.",
        )
      );
    if (page === "personal")
      return (
        title("Meu Perfil Dobli") +
        (lib.state().sync.profile?.enabled
          ? "<p>Envio automático ativo. Ao salvar, os dados e as fotos vão para a sua conta.</p>"
          : "<p>O perfil fica neste aparelho. Você escolhe quando usá-lo.</p>") +
        (lib.all().length
          ? button("origins", "Preencher com um documento", FolderOpen)
          : "") +
        '<div class="portrait">' +
        (draft.photo
          ? '<img alt="Foto de perfil" src="' + draft.photo + '">'
          : "") +
        button(
          "profilePhoto",
          draft.photo ? "Trocar foto" : "Adicionar foto",
          ImagePlus,
        ) +
        (draft.photo ? button("dropPhoto", "Remover foto") : "") +
        "</div>" +
        sections
          .map(
            ([label, ...keys], i) =>
              '<details class="fold" ' +
              (!i ? "open" : "") +
              "><summary>" +
              label +
              "</summary>" +
              keys
                .map((k) =>
                  recordGroup(
                    draft,
                    k,
                    "<label>" +
                      fields[k] +
                      ([
                        "bio",
                        "experience",
                        "projects",
                        "education",
                        "courses",
                        "certificates",
                        "skills",
                        "languages",
                        "networks",
                      ].includes(k)
                        ? '<textarea rows="3" data-person="' +
                          k +
                          '">' +
                          esc(draft[k]) +
                          "</textarea>"
                        : '<input data-person="' +
                          k +
                          '" value="' +
                          esc(draft[k]) +
                          '">') +
                      "</label>",
                  ),
                )
                .join("") +
              "</details>",
          )
          .join("") +
        workManager(draft, true) +
        (draft.gallery.length < 12
          ? button("profileWork", "Adicionar fotos avulsas", ImagePlus)
          : "<small>Você chegou a 12 fotos. Remova uma foto avulsa para liberar espaço.</small>") +
        button("saveProfile", "Salvar meu perfil", Check, "primary") +
        (profile ? button("deleteLocal:profile", "Excluir perfil", Trash2) : "")
      );
    if (page === "origins")
      return (
        title("Escolha um documento") +
        lib
          .all()
          .map((x) =>
            item(
              "fromDoc:" + x.id,
              FileText,
              esc(docName(x)),
              x.portfolio ? "Portfólio" : "Currículo",
            ),
          )
          .join("")
      );
    if (page === "updates")
      return (
        title("Atualizar documentos?") +
        "<p>Confira as alterações. Escolha onde aplicar. Os sites publicados e as cópias manuais continuam como estão.</p>" +
        Object.entries(changes)
          .map(
            ([k, { next, old }]) =>
              '<section class="draft"><b>' +
              fields[k] +
              "</b><small>Antes · " +
              esc(old) +
              "</small><p>Agora · " +
              esc(next || "Remover") +
              "</p></section>",
          )
          .join("") +
        matches()
          .map((x) =>
            paperCheck({
              value: x.id,
              title: docName(x),
              detail:
                matching(x)
                  .map((k) => fields[k])
                  .join(", ") +
                (lib.state().sync[x.id]?.enabled
                  ? " · Sincronização ativa"
                  : ""),
              coral: x.portfolio,
            }),
          )
          .join("") +
        button("allMatches", "Selecionar todos") +
        button("applyUpdates", "Atualizar selecionados", Check, "primary") +
        button("skipUpdates", "Manter como estão")
      );
    if (page === "vault" || page === "pickfile")
      return (
        title(
          page === "vault" ? "Arquivos e certificados" : "Ler arquivo guardado",
        ) +
        "<p>Originais privados neste aparelho. PDF, Word (.docx), TXT, JPG ou PNG de até 16 MB.</p>" +
        (page === "vault"
          ? button("archiveDoc", "Guardar documento", FolderOpen, "primary") +
            button("archiveCert", "Guardar certificado", FileText)
          : "") +
        (files.length
          ? files
              .map(
                (x) =>
                  '<section class="draft"><small>' +
                  (x.certificate ? "Certificado" : "Documento") +
                  " · " +
                  fmt(x.size) +
                  "</small><b>" +
                  esc(x.name) +
                  "</b>" +
                  (page === "vault"
                    ? button("getFile:" + x.id, "Salvar uma cópia", Download) +
                      button("deleteLocal:" + x.id, "Excluir", Trash2)
                    : button("readSaved:" + x.id, "Ler e revisar", FileText)) +
                  "</section>",
              )
              .join("")
          : "<p>Nenhum arquivo guardado ainda.</p>")
      );
    if (page === "book" || page === "picktext")
      return (
        title("Textos aprovados") +
        (texts.length
          ? texts
              .map(
                (x) =>
                  '<section class="draft"><p>' +
                  esc(x.text) +
                  "</p>" +
                  (page === "book"
                    ? button("deleteLocal:" + x.id, "Excluir", Trash2)
                    : button("useText:" + x.id, "Revisar e usar", PenLine)) +
                  "</section>",
              )
              .join("")
          : "<p>Ao aceitar uma sugestão, marque a opção de guardar o texto para usar em outros documentos.</p>")
      );
    if (page === "privacy")
      return (
        title("Privacidade e preferências") +
        "<p>" +
        who +
        "</p>" +
        '<section class="draft"><h2>Dados locais</h2><p>O visitante usa um espaço compartilhado por quem abre o aplicativo neste aparelho. Dados antigos ficam nesse espaço. Ao sair de uma conta, os documentos dela deixam de aparecer.</p><p>Você escolhe o que enviar em cada cópia ou sincronização. Os arquivos originais ficam aqui.</p></section>' +
        item(
          "storage",
          FolderOpen,
          "Gerenciar armazenamento",
          fmt(usage.total) + " estimados",
        ) +
        "<h2>Acessibilidade</h2>" +
        button(
          "large",
          lib.state().large ? "Usar texto padrão" : "Aumentar texto",
          Type,
        ) +
        button(
          "contrast",
          lib.state().contrast ? "Usar contraste padrão" : "Aumentar contraste",
          Contrast,
        ) +
        button(
          "speak",
          lib.state().speak
            ? "Desativar leitura"
            : "Ativar leitura em voz alta",
          Volume2,
        ) +
        button(
          "quiet",
          quiet ? "Usar movimento do sistema" : "Reduzir movimento",
          Settings,
        ) +
        "<h2>Modelos e diagnóstico</h2>" +
        button("catalogUpdate", "Atualizar modelos", RefreshCw) +
        button(
          "diagnostics",
          lib.state().diagnostics
            ? "Desativar envio de erros"
            : "Permitir envio de erros",
          Activity,
        ) +
        (lib.state().diagnostics
          ? button("testError", "Enviar erro fictício", Activity)
          : "") +
        button("clearRecent", "Limpar modelos recentes", Trash2)
      );
    if (page === "storage")
      return (
        title("Armazenamento") +
        "<p>" +
        who +
        '</p><section class="draft"><small>Espaço local estimado</small><h2>' +
        fmt(usage.total) +
        "</h2>" +
        [
          ["Documentos", usage.docs],
          ["Lixeira", usage.trash],
          ["Originais", usage.files],
          ["Perfil e textos", usage.profile],
        ]
          .map(
            ([t, n]) =>
              '<div class="row"><span>' +
              t +
              "</span><b>" +
              fmt(n) +
              "</b></div>",
          )
          .join("") +
        "<small>A estimativa pode excluir imagens de versões anteriores e dados técnicos do banco.</small></section>" +
        button("vault", "Gerenciar arquivos", FolderOpen) +
        button("documents", "Gerenciar documentos", FileText) +
        button("trash", "Ver lixeira", Trash2) +
        button("wipe", "Apagar dados deste espaço", Trash2)
      );
    if (page === "collection") {
      const keys = filter === "favorites" ? favorites : recent;
      return (
        title("Meus modelos") +
        '<div class="row buttons">' +
        button(
          "collectionTab:favorites",
          "Favoritos",
          Heart,
          filter === "favorites" ? "chosen" : "",
        ) +
        button(
          "collectionTab:recent",
          "Recentes",
          null,
          filter === "recent" ? "chosen" : "",
        ) +
        "</div>" +
        (keys.length
          ? keys
              .map((key) => catalog.find((x) => x.key === key))
              .filter(Boolean)
              .map((x) =>
                item(
                  "startDesign:" + x.key,
                  x.portfolio ? Store : FileText,
                  esc(x.name),
                  (x.portfolio ? "Portfólio" : "Currículo") +
                    " · Criar com este modelo",
                ),
              )
              .join("")
          : "<p>Escolha um modelo no editor ou toque no coração para encontrá-lo aqui.</p>")
      );
    }
  }
  function matching(x) {
    return Object.keys(changes || {}).filter(
      (k) => x.fields[k] === changes[k].old,
    );
  }
  function matches() {
    return lib.all().filter((x) => matching(x).length);
  }
  async function run(a, v, ctx) {
    const token = lib.generation();
    if (a === "personal" || a === "fromDoc") {
      const id = a === "personal" ? "profile" : v;
      if (
        a === "fromDoc" &&
        !(await ask(
          "Preencher o perfil?",
          "<p>O documento vai substituir os campos e fotos da edição. Confira antes de salvar.</p>",
          "Preencher para revisar",
        ))
      )
        return;
      const x = lib.find(id),
        media = x ? await lib.pictures(id) : {};
      ui.setState({ draft: subset({ ...x?.fields, ...media }) });
      return a === "personal" ? go("personal") : ctx.back();
    }
    if (a === "saveProfile") {
      if ((draft.name?.length || 0) > 160 || (draft.role?.length || 0) > 160)
        return notice("Use até 160 caracteres no nome e na profissão.");
      if (!draft.name?.trim())
        return notice("Preencha seu nome em Apresentação.");
      if (
        !(await ask(
          lib.state().sync.profile?.enabled
            ? "Salvar e sincronizar?"
            : "Salvar neste aparelho?",
          (lib.state().sync.profile?.enabled
            ? "<p>Salvar aqui e enviar as informações e fotos para "
            : "<p>Guardar as informações e fotos deste perfil em ") +
            who +
            "? Você decide quando usar em um documento.</p>",
          "Confirmar e salvar",
        ))
      )
        return;
      const { gallery, photo, ...data } = draft;
      const changes = {};
      for (const k of Object.keys(fields))
        if (profile?.fields[k] && profile.fields[k] !== data[k])
          changes[k] = { old: profile.fields[k], next: data[k] || "" };
      if (
        !(await lib.keep(
          {
            id: "profile",
            kind: "profile",
            fields: data,
            hasImages: !!(photo || gallery.length),
          },
          { gallery, photo },
        ))
      )
        return notice("Não foi possível salvar o perfil.");
      ui.setState({ changes, draft: null });
      const affected = lib
        .all()
        .some((x) =>
          Object.keys(changes).some((k) => x.fields[k] === changes[k].old),
        );
      notice("Perfil salvo neste aparelho.");
      return ctx.replace(affected ? "updates" : "hub");
    }
    if (a === "allMatches") {
      document
        .querySelectorAll(".part input")
        .forEach((c) => (c.checked = true));
      return;
    }
    if (a === "skipUpdates") return ctx.replace("hub");
    if (a === "applyUpdates") {
      const ids = Array.from(
        document.querySelectorAll(".part input:checked"),
        (x) => x.value,
      );
      if (!ids.length)
        return notice("Escolha os documentos que deseja atualizar.");
      if (
        !(await ask(
          "Atualizar " + ids.length + " documento(s)?",
          "<p>Apenas os campos iguais aos valores anteriores serão alterados.</p>" +
            (ids.some((id) => lib.state().sync[id]?.enabled)
              ? "<p>Os documentos com sincronização ativa também serão atualizados na sua conta.</p>"
              : ""),
          "Aplicar alterações",
        ))
      )
        return;
      let count = 0;
      for (const x of matches().filter((x) => ids.includes(x.id))) {
        const updated = { ...x.fields };
        for (const key of matching(x)) setText(updated, key, changes[key].next);
        copyRecords(updated, profile.fields, matching(x));
        const {
          fields,
          raw,
          proposal,
          model,
          theme,
          chosen,
          pinned,
          updated: time,
          step,
          hidden,
        } = x;
        const media = await lib.bundle(x.id);
        const mediaId = lib.uid();
        const archives = {
          ...media.archives,
          [mediaId]: { photo: media.photo, gallery: media.gallery },
        };
        for (const key of Object.keys(archives))
          if (
            key !== mediaId &&
            !x.versions?.slice(0, 2).some((t) => t.mediaId === key)
          )
            delete archives[key];
        if (
          await lib.keep(
            {
              ...x,
              fields: updated,
              versions: [
                {
                  fields,
                  raw,
                  proposal,
                  model,
                  theme,
                  chosen,
                  pinned,
                  updated: time,
                  mediaId,
                  custom: x.custom,
                  imported: x.imported,
                  picked: x.picked,
                  step,
                  hidden,
                },
                ...(x.versions || []),
              ].slice(0, 3),
            },
            { ...media, archives },
          )
        )
          count++;
      }
      notice(count + " de " + ids.length + " documentos atualizados.");
      return ctx.replace("hub");
    }
    if (
      a === "profilePhoto" ||
      a === "profileWork" ||
      a === "archiveDoc" ||
      a === "archiveCert"
    ) {
      const image = a.startsWith("profile");
      if (
        !(await ask(
          image ? "Escolher imagens?" : "Guardar o original?",
          image
            ? "<p>Confira a seleção antes de salvar o perfil. Até 12 fotos de trabalhos.</p>"
            : "<p>O arquivo será guardado neste aparelho. Use apenas arquivos que você tem permissão para armazenar.</p>",
          "Autorizar e escolher",
        ))
      )
        return;
      const picker = document.createElement("input");
      picker.type = "file";
      picker.accept = image ? "image/*" : ".pdf,.png,.jpg,.jpeg,.txt,.docx";
      picker.multiple = a === "profileWork";
      picker.onchange = async () => {
        try {
          if (
            !ctx.active() ||
            token !== lib.generation() ||
            !picker.files.length
          )
            return;
          if (image) {
            if (a === "profilePhoto")
              draft.photo = await jpeg(picker.files[0], true);
            else {
              if (picker.files.length > 12 - draft.gallery.length)
                return notice(
                  "Escolha até " +
                    (12 - draft.gallery.length) +
                    " fotos desta vez.",
                );
              const additions = [];
              for (const file of picker.files) {
                if (!ctx.active() || token !== lib.generation()) return;
                additions.push(await jpeg(file));
              }
              if (!ctx.active() || token !== lib.generation()) return;
              draft.gallery = [...draft.gallery, ...additions];
            }
          } else if (!(await archiveFile(picker.files[0], a === "archiveCert")))
            throw Error();
          if (ctx.active()) render();
        } catch {
          notice("Confira o tipo e o tamanho do arquivo.");
        }
      };
      picker.click();
      return;
    }
    if (a === "dropPhoto" || a === "dropWork") {
      if (await ask("Retirar da edição?", "", "Retirar")) {
        if (a === "dropPhoto") delete draft.photo;
        else removeWorkPhoto(draft, +v);
        render();
      }
      return;
    }
    if (a === "deleteLocal") {
      if (
        (await ask(
          "Excluir deste aparelho?",
          "<p>Os documentos que já usam estes dados serão mantidos.</p>",
          "Excluir",
        )) &&
        (await lib.forget(v))
      )
        return v === "profile" ? ctx.replace("hub") : render();
      return;
    }
    if (a === "readSaved") {
      if (
        !(await ask(
          "Ler este arquivo?",
          "<p>O texto será incluído no rascunho para revisão.</p>",
          "Ler no aparelho",
        ))
      )
        return;
      let info = null;
      const text = await read(await original(v), () => {}, {
        preview: ctx.scanPreview,
        stop: () => !ctx.active(),
        review: (result) => {
          info = result;
        },
      });
      if (ctx.active() && text !== null) {
        if (!text.trim())
          return notice("Não encontrei texto. Tente outro arquivo.");
        ctx.importText(text, info);
      }
      return;
    }
    if (a === "getFile") return ctx.download(await original(v));
    if (a === "quiet") {
      await lib.preference({ quiet: !quiet });
      return render();
    }
    if (a === "clearRecent") {
      await lib.preference({ recent: [] });
      return notice("Lista de recentes limpa.");
    }
    if (a === "wipe") {
      if (
        !(await ask(
          "Apagar dados locais?",
          "<p>Isso exclui documentos, lixeira, arquivos, perfil, textos e preferências de " +
            who +
            " neste aparelho. Não há como desfazer. Cópias na nuvem e outros espaços ficam intactos.</p>",
          "Apagar dados deste espaço",
        ))
      )
        return;
      await lib.clear();
      return ctx.clean();
    }
    if (a === "collectionTab") {
      ui.setState({ filter: v });
      return render();
    }
    if (pages.includes(a)) return go(a);
  }
  return { view, run };
}
export const profileDraft = () => ui.getState().draft;
export function editPerson(k, value) {
  if (ui.getState().draft) ui.getState().draft[k] = value;
}
export function reviewProfile(data) {
  ui.setState({ draft: subset(data) });
}
