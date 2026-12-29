import {
  createElement,
  ArrowLeft,
  ArrowUpRight,
  X,
  BriefcaseBusiness,
  CalendarDays,
  MapPin,
  SlidersHorizontal,
  Globe,
  Search,
  ScanSearch,
  ChevronDown,
  LockKeyhole,
  Building2,
  MessagesSquare,
  Users,
  Landmark,
  Link2,
  Plus,
  RefreshCw,
  FileText,
} from "lucide";
import { esc } from "../site";
import { pose } from "../visual";
import { paperCheck } from "../paper-check";
import {
  durations,
  modes,
  catalogs,
  availableSources,
  trusted,
  publicPost,
  stamp,
} from "./policy.mjs";
import { areaLabel } from "./geography.mjs";
import { orderResults } from "./profile.mjs";
import { linkedInPosts, moreSearches } from "./search-links.mjs";
import { runSearch, viaWorker } from "../../publication/job-search.mjs";
import { publicJob } from "../../publication/job-source.mjs";

const icon = (i) => createElement(i).outerHTML;
const button = (key, text, i, cls = "", attrs = "") =>
  `<button type="button" data-find="${key}" class="${cls}" ${attrs}>${i ? icon(i) : ""}${text}</button>`;
const hint = (text) =>
  `<small class="oppHint">${icon(LockKeyhole)}${text}</small>`;
const date = (value) =>
  new Date(stamp(value)).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
const sources = {
  ...catalogs,
  boards: "Empresas via Greenhouse",
  posts: "Posts públicos do LinkedIn via Brave, se disponível",
};

function openLink(url) {
  if (!trusted(url, true)) return;
  if (window.ReactNativeWebView)
    window.ReactNativeWebView.postMessage(
      JSON.stringify({ action: "jobLink", data: url }),
    );
  else window.open(url, "_blank", "noopener,noreferrer");
}

function jobCard(r, i) {
  const credit =
    r.id === "jobs"
      ? button("credit-" + i, "Vagas via Joonow", ArrowUpRight, "oppCredit")
      : `<small>${esc(r.id === "boards" ? "Greenhouse" : catalogs[r.id])}</small>`;
  return `<article class="oppCard">
 <small class="oppDate">${date(r.date)}${modes[r.mode] ? " · " + modes[r.mode] : ""}</small>
 <h3>${esc(r.title)}</h3><p>${esc([r.company, r.location].filter(Boolean).join(" · "))}</p>
 ${r.found.length ? '<small class="oppMatch">Também no currículo · ' + r.found.slice(0, 4).map(esc).join(" · ") + "</small>" : ""}
 ${credit}
 <div class="oppActions">${button("open-" + i, "Abrir vaga", ArrowUpRight, "primary")}${button("compare-" + i, "Analisar vaga", ScanSearch)}</div></article>`;
}

// The editor owns the draft. This route owns only the current query and results.
let active;
export function backFromOpportunities() {
  if (!active) return false;
  active.back();
  return true;
}
export function closeOpportunities() {
  active?.end({ next: "close" });
}

export function openOpportunities({ filters, common, excluded, compare }) {
  if (active) return Promise.resolve({ next: "close" });
  const page = document.createElement("section");
  page.className = "opportunities findWork";
  page.dataset.screen = "opportunities";
  page.setAttribute("role", "main");
  page.setAttribute("aria-labelledby", "findTitle");
  const $ = (selector) => page.querySelector(selector);
  const editor = document.querySelector("main");
  const previousTitle = document.title;
  const choices = availableSources(filters, viaWorker());
  const selected = () => choices.filter((id) => !excluded.has(id));
  let view = "links",
    selectedRole = 0,
    data = null,
    batch = 8,
    request,
    hasHistory = false,
    done = false;
  let resolve;
  const completion = new Promise((r) => (resolve = r));

  function stop() {
    request?.abort();
    request = null;
  }
  function end(result, fromHistory = false) {
    if (done) return;
    done = true;
    stop();
    window.removeEventListener("popstate", pop);
    window.removeEventListener("keydown", keyboard);
    window.removeEventListener("online", connect);
    window.removeEventListener("offline", connect);
    page.remove();
    editor.inert = false;
    document.body.classList.remove("showOpportunities");
    document.title = previousTitle;
    active = null;
    if (
      !fromHistory &&
      hasHistory &&
      history.state?.dobliPage === "opportunities"
    )
      history.back();
    resolve(result);
  }
  function back() {
    if (view === "loading") {
      stop();
      render("review");
      return;
    }
    end({ next: "filters" });
  }
  function keyboard(e) {
    if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
    e.preventDefault();
    back();
  }
  function pop() {
    // No search terms or document identifiers are written to the URL or history.
    if (document.querySelector("dialog[open]")) {
      window.goBack();
      push();
      return;
    }
    end({ next: "filters" }, true);
  }
  function push() {
    if (window.ReactNativeWebView) return;
    try {
      history.pushState({ dobliPage: "opportunities" }, "");
      hasHistory = true;
    } catch {
      hasHistory = false;
    }
  }

  function header() {
    const multi = filters.roles.length > 1;
    const role = filters.roles[selectedRole];
    const title =
      view === "links" && multi
        ? `<label>Ver links para<select id="oneRole">${filters.roles.map((v, i) => '<option value="' + i + '" ' + (i === selectedRole ? "selected" : "") + ">" + esc(v) + "</option>").join("")}</select></label>`
        : `<h2>${esc(multi ? filters.roles.join(" · ") : role)}</h2>`;
    return `<aside class="oppSide">
     <div class="oppHeading"><h1 id="findTitle" tabindex="-1">Oportunidades</h1>${pose("mala")}</div>
     <div class="oppSummary">
      ${title}
      <span>${icon(MapPin)}${esc(areaLabel(filters))}</span>
      <span>${icon(CalendarDays)}${durations[filters.days]} · ${filters.mode === "all" ? "Todas as modalidades" : modes[filters.mode]}</span>
      <div class="oppEdit">${button("roles", "Trocar cargo" + (multi ? "s" : ""), BriefcaseBusiness)}${button("period", "Editar filtros", SlidersHorizontal)}</div>
     </div>
   </aside>`;
  }
  function linkRow(key, title, detail, symbol) {
    return button(
      key,
      `<span class="oppSymbol">${icon(symbol)}</span><span><b>${esc(title)}</b><small>${esc(detail)}</small></span>${icon(ArrowUpRight)}`,
      null,
      "oppLink",
    );
  }
  function directory() {
    const role = filters.roles[selectedRole],
      links = moreSearches(filters, role);
    const groups = [];
    links.forEach((item, i) => {
      if (item.group) groups.push({ label: item.group, content: [] });
      groups
        .at(-1)
        .content.push(
          linkRow(
            "scope-" + i,
            item.label,
            item.detail,
            [
              Search,
              Users,
              BriefcaseBusiness,
              Globe,
              Building2,
              Landmark,
              FileText,
            ][i] || Link2,
          ),
        );
    });
    groups[0].content.unshift(
      linkRow(
        "linkedin",
        "Ver posts no LinkedIn",
        filters.days === 3
          ? "Confira se os posts saíram nos últimos 3 dias."
          : "Publicações de empresas e recrutadores. Pode pedir login.",
        MessagesSquare,
      ),
    );
    return (
      hint(
        "Só o link que você abrir usará internet. Confira a data e o local no site.",
      ) +
      groups
        .map(
          (g) =>
            `<section class="oppGroup"><h2>${esc(g.label)}</h2><div>${g.content.join("")}</div></section>`,
        )
        .join("") +
      button("analyze", "Analisar uma vaga", ScanSearch, "oppSecondary")
    );
  }
  function review() {
    return `<section class="oppCard">
    <h2>Conferir a busca</h2>
    <p>Escolha onde procurar. Quanto menos fontes, menor o uso de internet.</p>
    <details id="findSources"><summary>Escolher fontes ${icon(ChevronDown)}</summary>
     ${choices.map((id) => paperCheck({ title: sources[id], name: "findSource", value: id, checked: !excluded.has(id) })).join("")}
    </details>
    <small id="findSelected"></small>
    ${hint("Só os cargos e filtros serão enviados. Seu currículo fica no aparelho e o Dobli não faz candidaturas.")}
    <small role="status" id="findStatus"></small>
    ${button("run", "Procurar vagas", Search, "primary")}
   </section>`;
  }
  function connect() {
    if (view !== "review") return;
    const selectedSources = selected(),
      offline = navigator.onLine === false;
    $("#findSelected").textContent = selectedSources.length
      ? selectedSources.map((id) => sources[id]).join(" · ")
      : "Marque ao menos uma fonte.";
    $("#findStatus").textContent = offline
      ? "Conecte-se para consultar as fontes. Os links já estão prontos."
      : "";
    $('[data-find="run"]').disabled = offline || !selectedSources.length;
  }
  function results() {
    const { items, posts, status, partial } = data;
    const missing = Object.entries(status)
      .filter(([, v]) => !v.ok && v.failed)
      .map(([id]) => sources[id]);
    const any =
      Object.values(status).some((v) => v.ok) || posts?.state === "ok";
    const detail = Object.entries(status)
      .map(
        ([id, v]) =>
          "<p>" +
          esc(sources[id]) +
          " · " +
          (v.limited
            ? "Limite atingido"
            : v.failed
              ? v.ok
                ? "Parcial"
                : "Indisponível"
              : "Consultada") +
          "</p>",
      )
      .join("");
    const count = items.length;
    const message = !any
      ? "Não consegui consultar as fontes. Tente novamente ou abra os links."
      : count
        ? count + (count === 1 ? " vaga encontrada" : " vagas encontradas")
        : "Nenhuma vaga com data confirmada. Tente outro período ou cargo.";
    return `<div class="oppResults">
   <h2 role="status">${message}</h2>
   ${any && missing.length ? "<small>Sem resposta de " + esc(missing.join(", ")) + ".</small>" : ""}
   <details><summary>${partial ? "Busca parcial · ver fontes" : "Ver fontes consultadas"}${icon(ChevronDown)}</summary>
    ${detail}${data.queriedPosts ? "<p>Posts públicos · " + (posts?.state === "ok" ? "Consultados" : "Índice indisponível") + "</p>" : ""}
    <small>Confira os prazos no anúncio original.</small>
   </details>
   ${posts?.items.length ? `<details><summary>Posts do LinkedIn (${posts.items.length}) ${icon(ChevronDown)}</summary><small>Confira a data no post original.</small>${posts.items.map((p, i) => linkRow("post-" + i, p.title, p.description, MessagesSquare)).join("")}</details>` : ""}
   <div class="findCards">${items.slice(0, batch).map(jobCard).join("")}</div>
   ${button("more", "Mostrar mais", Plus, "oppSecondary", batch >= count ? "hidden" : "")}
   ${button("again", "Revisar fontes e buscar de novo", RefreshCw, "oppSecondary")}
   </div>`;
  }
  function render(next) {
    view = next;
    const links = view === "links";
    const tabs = choices.length
      ? `<div class="oppTabs" role="group" aria-label="Tipo de busca">
     ${button("direct", "Links de vagas", Link2, "", 'aria-pressed="' + links + '"')}
     ${button("review", data && view !== "review" ? "Resultados" : "Buscar no Dobli", Search, "", 'aria-pressed="' + !links + '"')}
    </div>`
      : "";
    const body = links
      ? directory()
      : view === "review"
        ? review()
        : view === "results"
          ? results()
          : `<div class="oppCard oppLoading">${pose("ler")}<h2 role="status">Procurando vagas…</h2><p>Vou conferir as datas e tirar as repetições.</p>${button("stop", "Cancelar busca", X)}</div>`;
    page.innerHTML = `<div class="oppShell">
     <nav class="oppTop" aria-label="Navegação de vagas">${button("back", "Voltar", ArrowLeft)}<div class="logo">dobli</div>${button("close", "", X, "", 'aria-label="Fechar busca"')}</nav>
     <div class="oppLayout">${header()}<div class="oppBody">${tabs}${body}</div></div>
   </div>`;
    connect();
    page.scrollTop = 0;
    $("#findTitle").focus({ preventScroll: true });
  }
  async function run() {
    if (
      view !== "review" ||
      request ||
      !selected().length ||
      navigator.onLine === false
    )
      return;
    const f = { ...filters, sources: selected() };
    const current = (request = new AbortController());
    const timer = setTimeout(() => current.abort(), 22000);
    render("loading");
    try {
      const response = await runSearch(f, current.signal);
      if (request !== current || done) return;
      const status = response.status;
      data = {
        items: orderResults(response.rows, { common }, f),
        status,
        partial:
          response.partial || Object.values(status).some((v) => v.failed),
        queriedPosts: f.sources.includes("posts"),
        posts: {
          state: response.posts?.state,
          items: (response.posts?.items || []).filter((x) => publicPost(x.url)),
        },
      };
    } catch {
      if (request !== current || done) return;
      data = { items: [], status: {}, partial: true };
    } finally {
      clearTimeout(timer);
      if (request === current) request = null;
    }
    batch = 8;
    render("results");
  }
  page.onchange = (e) => {
    if (e.target.id === "oneRole") {
      selectedRole = Number(e.target.value);
      render("links");
      $("#oneRole").focus({ preventScroll: true });
    } else if (e.target.name === "findSource") {
      if (e.target.checked) excluded.delete(e.target.value);
      else excluded.add(e.target.value);
      connect();
    }
  };
  page.onclick = async (e) => {
    const key = e.target.closest("button")?.dataset.find;
    if (!key || done) return;
    const [cmd, n] = key.split("-"),
      role = filters.roles[selectedRole];
    const row = data?.items[+n];
    switch (cmd) {
      case "back":
      case "stop":
        return back();
      case "close":
        return end({ next: "close" });
      case "period":
        return end({ next: "filters" });
      case "roles":
        return end({ next: "roles" });
      case "direct":
        if (view !== "links") {
          stop();
          render("links");
        }
        return;
      case "review":
        if (view === "links") render(data ? "results" : "review");
        return;
      case "again":
        data = null;
        return render("review");
      case "run":
        return run();
      case "more": {
        const list = $(".findCards");
        const start = batch;
        batch += 8;
        data.items
          .slice(start, batch)
          .forEach((item, i) =>
            list.insertAdjacentHTML("beforeend", jobCard(item, start + i)),
          );
        $('[data-find="more"]').hidden = batch >= data.items.length;
        list.children[start]
          ?.querySelector("button.primary")
          ?.focus({ preventScroll: true });
        return;
      }
      case "linkedin":
        return openLink(linkedInPosts(filters, role));
      case "scope":
        return openLink(moreSearches(filters, role)[+n].url);
      case "post":
        return openLink(data.posts.items[+n].url);
      case "open":
        return openLink(row.url);
      case "credit":
        return openLink(row.credit);
      case "analyze":
      case "compare": {
        const summary = await compare(publicJob(row?.url) ? row.url : "");
        if (summary && !done) end({ summary });
        return;
      }
    }
  };
  active = { end, back };
  document.body.classList.add("showOpportunities");
  editor.inert = true;
  document.body.append(page);
  document.title = "Oportunidades · Dobli";
  if (!window.ReactNativeWebView) {
    push();
    window.addEventListener("popstate", pop);
  }
  window.addEventListener("keydown", keyboard);
  window.addEventListener("online", connect);
  window.addEventListener("offline", connect);
  render("links");
  return completion;
}
