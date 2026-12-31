import {
  createElement,
  ArrowLeft,
  ArrowRight,
  Search,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  ChevronDown,
  FileText,
  Globe,
  MapPin,
  Map as MapIcon,
  Building2,
  LockKeyhole,
  Plus,
  X,
} from "lucide";
import { esc } from "../site";
import { pose } from "../visual";
import { paperCheck } from "../paper-check";
import { reviewVacancy } from "../vacancy-dialog";
import { state, preference } from "../library";
import { groups } from "./refine.mjs";
import {
  suggestLocation,
  areaSummary,
  reachLabels,
  nearest,
  cityOf,
} from "./range.mjs";
import { criteria } from "./policy.mjs";
import { related, jobProfile, revealsName, ready } from "./profile.mjs";
import { durations, windows, modes, validTerm, fold } from "./policy.mjs";
import { areaLabel, countryName, regionName, validArea } from "./geography.mjs";
import { choicesFor, filterChoices, updateArea } from "./locations.mjs";
import { openOpportunities } from "./opportunities";

const icon = (i) => createElement(i).outerHTML;
const button = (id, label, i, cls = "") =>
  `<button type="button" data-find="${id}" class="${cls}">${i ? icon(i) : ""}${label}</button>`;
const talk = (text, art = "guia") =>
  `<div class="jobSpeech">${pose(art)}<div>${text}</div></div>`;
const option = (k, v, label, on) =>
  `<button type="button" data-find="${k}-${v}" aria-pressed="${on}">${on ? icon(Check) : ""}${esc(label)}</button>`;
const footer = (msg) =>
  `<small class="jobPrivacy">${icon(LockKeyhole)}${msg}</small>`;

// This session has no persistence. The search adapter only receives explicit filters.
export function findWork(documents, isCurrent = () => true) {
  const d = document.createElement("dialog");
  d.className = "review jobDialog findWork";
  d.setAttribute("aria-labelledby", "findTitle");
  const $ = (s) => d.querySelector(s);
  const action = (k) => $('[data-find="' + k + '"]');
  let doc,
    profile,
    stage,
    output,
    roles = [],
    advanced = false,
    days = 7,
    mode = "all",
    geo = { country: "BR", region: "", place: "" },
    showPage = false;
  let prefs = {},
    cache = new Map(),
    extraState = "",
    suggested;
  const excluded = new Set(["boards", "posts", "remote"]);
  const choices = documents.filter((x) => ready(x.fields));
  const screen = (key, title, content, back = true) => {
    stage = key;
    d.innerHTML = `<div class="jobHead">${back ? button("back", "<span>Voltar</span>", ArrowLeft) : icon(BriefcaseBusiness)}<h2 id="findTitle" tabindex="-1">${title}</h2>${button("close", "<span>Fechar</span>", X)}</div><div class="jobContent">${content}</div>`;
    d.scrollTop = 0;
    $("#findTitle").focus({ preventScroll: true });
  };
  const send = (value) => {
    output = value;
    d.close();
  };
  function start() {
    if (!choices.length) {
      screen(
        "empty",
        "Procurar emprego",
        talk(
          "Vamos preparar seu currículo agora mesmo! Depois de aprovar o modelo, você volta aqui para escolher os cargos.",
          "escrever",
        ) +
          (documents.length
            ? button("resume", "Continuar meu currículo", FileText, "primary")
            : "") +
          button(
            "create",
            documents.length
              ? "Criar outro currículo"
              : "Preparar meu currículo",
            ArrowRight,
            documents.length ? "" : "primary",
          ) +
          footer("Você decide quando buscar e se quer se candidatar."),
        false,
      );
      return;
    }
    if (choices.length === 1) return select(0);
    screen(
      "choose",
      "Procurar emprego",
      talk("Qual currículo você quer usar para procurar vagas?") +
        choices
          .map((x, i) =>
            button(
              "cv-" + i,
              `<span>${esc(x.label || x.fields.name)}<small>${esc(x.fields.role || "Currículo")} · ${esc(new Date(x.updated).toLocaleDateString("pt-BR"))}</small></span>${icon(ChevronRight)}`,
              FileText,
              "findDoc",
            ),
          )
          .join(""),
      false,
    );
  }
  function select(i) {
    doc = choices[i];
    profile = null;
    roles = [];
    extraState = "";
    geo = { country: "BR", region: "", place: "" };
    mode = "all";
    days = 7;
    advanced = false;
    cache.clear();
    prefs = {};
    suggested = suggestLocation(doc.fields.city);
    excluded.clear();
    for (const k of ["posts", "remote", "boards"]) excluded.add(k);
    screen(
      "confirm",
      "Usar este currículo?",
      talk(
        "Confira os dados que vou usar neste aparelho para sugerir cargos.",
        "ler",
      ) +
        `<section class="jobBlock"><h3>${esc(doc.label || doc.fields.name)}</h3><p>${esc(doc.fields.role || doc.fields.area || "Currículo")}</p>
        <details><summary>${icon(ChevronRight)} Conferir meu perfil</summary>
        ${Object.entries({
          experience: "Experiência",
          education: "Formação",
          skills: "Habilidades",
          languages: "Idiomas",
          courses: "Cursos",
          certificates: "Certificados",
          projects: "Projetos",
          bio: "Resumo",
        })
          .map(([k, l]) =>
            doc.fields[k]?.trim()
              ? "<b>" + l + "</b><p>" + esc(doc.fields[k]) + "</p>"
              : "",
          )
          .join("")}
        </details></section>` +
        footer(
          "A busca só começa depois de você conferir os filtros. O Dobli não envia seu currículo nem faz candidaturas.",
        ) +
        button("use", "Usar este currículo", Check, "primary") +
        button("edit", "Revisar currículo", FileText),
      choices.length > 1,
    );
  }
  function roleScreen() {
    profile ??= jobProfile(doc.fields, doc.goal);
    screen(
      "roles",
      "Quais cargos?",
      talk(
        "Escolha um cargo ou escreva outro. Na busca avançada, você pode combinar até cinco.",
      ) +
        (state().employment.saved
          ? button("restoreSearch", "Rever busca salva", Search, "jobAsk")
          : "") +
        paperCheck({
          id: "findAdvanced",
          title: "Busca avançada",
          detail: "Pesquisar até 5 cargos de uma vez",
          checked: advanced,
        }) +
        '<div class="findChosen"></div><div class="findRoles"></div>' +
        '<label>Escrever outro cargo<input id="manualRole" type="text" maxlength="62" autocomplete="off" placeholder="Ex.: Assistente de loja"></label>' +
        button("add", "Adicionar cargo", Plus, "jobAsk") +
        '<small id="roleMessage" role="status"></small>' +
        button("filters", "Escolher localização", ArrowRight, "primary"),
    );
    const draw = () => {
      const full = advanced && roles.length === 5;
      $(".findChosen").textContent = advanced
        ? roles.length + " de 5 cargos escolhidos"
        : "Busca padrão · 1 cargo";
      $(".findRoles").innerHTML = profile.options
        .map(({ value, reason }, i) => {
          const on = roles.includes(value);
          return `<button type="button" data-find="role-${i}" aria-pressed="${on}" ${!on && full ? "disabled" : ""}><span>${esc(value)}<small>${esc(reason)}</small></span>${icon(on ? Check : Plus)}</button>`;
        })
        .join("");
      action("filters").disabled = !roles.length;
      action("add").disabled = full;
      $("#roleMessage").textContent = full
        ? "Para trocar um cargo, desmarque outro."
        : "";
    };
    $("#findAdvanced").onchange = (e) => {
      if (!e.target.checked && roles.length > 1) {
        e.target.checked = true;
        $("#roleMessage").textContent =
          "Deixe só um cargo marcado para voltar à busca padrão.";
        return;
      }
      advanced = e.target.checked;
      draw();
    };
    $(".findRoles").onclick = (e) => {
      const target = e.target.closest("button");
      if (!target) return;
      const value =
        profile.options[Number(target.dataset.find.split("-")[1])].value;
      if (roles.includes(value)) roles = roles.filter((r) => r !== value);
      else if (!advanced) roles = [value];
      else if (roles.length < 5) roles.push(value);
      draw();
      action(target.dataset.find)?.focus({ preventScroll: true });
    };
    action("add").onclick = () => {
      const value = $("#manualRole").value.trim().replace(/\s+/g, " ");
      if (!validTerm(value) || revealsName(value, doc.fields.name)) {
        $("#roleMessage").textContent =
          "Escreva só o cargo, sem nome, telefone ou link.";
        return;
      }
      let i = profile.options.findIndex((x) => fold(x.value) === fold(value));
      if (i < 0)
        i = profile.options.push({ value, reason: "Você adicionou" }) - 1;
      const title = profile.options[i].value;
      for (const term of related(value))
        if (
          !revealsName(term, doc.fields.name) &&
          !profile.options.some((x) => fold(x.value) === fold(term))
        )
          profile.options.push({ value: term, reason: "Cargo relacionado" });

      if (!roles.includes(title))
        roles = advanced ? [...roles, title] : [title];
      $("#manualRole").value = "";
      draw();
      action("role-" + i)?.scrollIntoView({ block: "nearest" });
      $("#roleMessage").textContent = title + " selecionado.";
    };
    $("#manualRole").onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        action("add").click();
      }
    };
    draw();
  }
  function locationStep() {
    const br = geo.country === "BR",
      hasRegions = choicesFor("region", geo).length > 0;
    const field = (type, title, value, symbol) =>
      button(
        "geo-" + type,
        `<span><small>${esc(title)}</small>${esc(value)}</span>${icon(ChevronRight)}`,
        symbol,
        "findField",
      );
    screen(
      "location",
      "Onde procurar?",
      talk("Escolha o país e, se quiser, o estado. A cidade é opcional.") +
        (suggested && !geo.region && br
          ? button(
              "suggestCity",
              "Usar " +
                esc(suggested.place) +
                " · " +
                suggested.region +
                " do currículo",
              MapPin,
              "jobAsk",
            )
          : "") +
        '<section class="findGeo">' +
        field("country", "País", countryName(geo.country), Globe) +
        (hasRegions
          ? field(
              "region",
              br ? "Estado" : "Estado ou região",
              geo.region
                ? regionName(geo) + (br ? " · " + geo.region : "")
                : "País inteiro",
              MapIcon,
            )
          : "") +
        (br
          ? geo.region
            ? field(
                "place",
                "Cidade (opcional)",
                geo.place || "Todas as cidades",
                Building2,
              )
            : ""
          : "") +
        "</section>" +
        (!br
          ? `<label>Cidade (opcional)<input id="findPlace" autocomplete="off" maxlength="70" placeholder="Todas as cidades" value="${esc(geo.place)}"></label>`
          : "") +
        (br
          ? button("expand", "Ampliar região de busca", MapIcon, "jobAsk") +
            (geo.extra || geo.radius || geo.reach
              ? "<small>" + esc(areaSummary(geo)) + "</small>"
              : "")
          : "") +
        '<small id="placeMessage" role="status"></small>' +
        footer("Sem GPS. Só usamos o local que você escolher.") +
        button("period", "Escolher período", ArrowRight, "primary"),
    );
    if ($("#findPlace"))
      $("#findPlace").oninput = (e) => {
        geo.place = e.target.value;
      };
  }
  function broaden() {
    const base = cityOf(geo),
      more = geo.extra || [];
    const regions = choicesFor("region", geo);
    if (!extraState) extraState = geo.region;
    const nearby = geo.radius ? nearest(geo) : [];
    screen(
      "expand",
      "Ampliar região",
      talk(
        "Você pode combinar cidades ou escolher uma distância em linha reta. A distância por estrada pode variar.",
      ) +
        (base
          ? '<section class="jobBlock rangeBlock"><h3>' +
            esc(geo.place) +
            " · " +
            geo.region +
            '</h3><div class="findGrid">' +
            [0, 10, 25, 50, 100]
              .map((n) =>
                option(
                  "radius",
                  n,
                  n ? "Até " + n + " km" : "Só esta cidade",
                  n === Number(geo.radius || 0) && !more.length,
                ),
              )
              .join("") +
            option("state", "all", "Estado inteiro", false) +
            "</div>" +
            (geo.radius
              ? "<details><summary>" +
                icon(ChevronDown) +
                " Ver cidades próximas (" +
                nearby.length +
                ")</summary><p>" +
                nearby.map((t) => esc(t.place) + " · " + t.region).join(", ") +
                "</p></details>"
              : "") +
            "<b>Combinar até 5 cidades</b>" +
            more
              .map((t, i) =>
                button("removeCity-" + i, esc(t.place) + " · " + t.region, X),
              )
              .join("") +
            (more.length < 4
              ? '<label>Estado da próxima cidade<select id="extraState">' +
                regions
                  .map(
                    (t) =>
                      '<option value="' +
                      t.id +
                      '" ' +
                      (extraState === t.id ? "selected" : "") +
                      ">" +
                      esc(t.name) +
                      "</option>",
                  )
                  .join("") +
                "</select></label>" +
                button("another", "Adicionar cidade", Plus, "jobAsk")
              : "") +
            "<small>Escolher cidades substitui o raio de busca.</small></section>"
          : button("base", "Escolher uma cidade de referência", MapPin)) +
        '<section class="jobBlock rangeBlock"><h3>Vagas remotas</h3>' +
        Object.entries(reachLabels)
          .map(([key, label]) =>
            option("reach", key, label, (geo.reach || "local") === key),
          )
          .join("") +
        "<small>Ao escolher presencial ou híbrido, a busca deixa de incluir vagas remotas.</small></section>" +
        button("location", "Conferir localização", Check, "primary"),
    );
    if ($("#extraState"))
      $("#extraState").onchange = (e) => (extraState = e.target.value);
  }
  function pickArea(type) {
    const items =
      type === "extra"
        ? choicesFor("place", { ...geo, region: extraState }).filter(
            (t) =>
              ![geo, ...(geo.extra || [])].some(
                (x) => x.region === extraState && x.place === t.name,
              ),
          )
        : choicesFor(type, geo);
    const title =
      type === "region"
        ? geo.country === "BR"
          ? "estado"
          : "região"
        : type === "country"
          ? "país"
          : "cidade";
    const all = type === "region" ? "País inteiro" : "Todas as cidades";
    screen(
      "picker",
      "Escolher " + title,
      `<label class="findQuery">${icon(Search)}<input id="findGeoSearch" type="search" maxlength="70" autocomplete="off" aria-label="Filtrar por nome" placeholder="Digite para filtrar"></label>
    <div class="geoOptions"></div>` + button("expandGeo", "Ver mais", Plus),
    );
    let count = 24;
    const draw = () => {
      const input = $("#findGeoSearch").value;
      const visible = filterChoices(items, input);
      const batch = visible.slice(0, count);
      if (!input && type !== "country" && type !== "extra")
        batch.unshift({ id: "", name: all });
      $(".geoOptions").innerHTML =
        batch
          .map(({ id, name }, i) =>
            option(
              "area",
              i,
              name +
                (type === "region" && geo.country === "BR" && id
                  ? " · " + id
                  : ""),
              geo[type] === id,
            ),
          )
          .join("") ||
        '<small role="status">Não encontrei esse nome. Confira a escrita ou tente outra busca.</small>';
      action("expandGeo").hidden = visible.length <= count;
      $(".geoOptions").onclick = (e) => {
        const target = e.target.closest("button");
        if (!target) return;
        const id = batch[+target.dataset.find.split("-")[1]].id;
        if (type === "extra") {
          delete geo.radius;
          geo.extra = [...(geo.extra || []), { region: extraState, place: id }];
          return broaden();
        }
        if (geo[type] !== id) {
          delete geo.radius;
          delete geo.extra;
          extraState = "";
          if (type === "country") delete geo.reach;
        }
        updateArea(geo, type, id);
        locationStep();
        action("geo-" + type)?.focus({ preventScroll: true });
      };
    };
    $("#findGeoSearch").oninput = () => {
      count = 24;
      d.scrollTop = 0;
      draw();
    };
    action("expandGeo").onclick = () => {
      count += 24;
      draw();
    };
    draw();
  }
  function filters() {
    geo.place = geo.place.trim().replace(/\s+/g, " ");
    if (
      !validArea(geo.country, geo.region, geo.place) ||
      (geo.country !== "BR" &&
        geo.place &&
        revealsName(geo.place, doc.fields.name))
    ) {
      $("#placeMessage").textContent =
        "Informe apenas o nome da cidade, sem dados pessoais.";
      return;
    }
    screen(
      "filters",
      "Quando e como?",
      button(
        "location",
        `<span>${esc(areaSummary(geo))}<small>Alterar localização</small></span>${icon(ChevronRight)}`,
        MapPin,
        "findField",
      ) +
        `
     <b>Quando a vaga saiu?</b><div class="findGrid" role="group" aria-label="Data de publicação">${windows.map((n) => option("days", n, durations[n], days === n)).join("")}</div>
     <b>Como quer trabalhar?</b><div class="findGrid" role="group" aria-label="Modalidade">${Object.entries(
       modes,
     )
       .map(([k, label]) => option("mode", k, label, k === mode))
       .join("")}</div>
     ` +
        (advanced ? advancedFields() : "") +
        '<small role="status" id="filterError"></small>' +
        button("saveSearch", "Guardar busca neste aparelho", Check, "jobAsk") +
        footer(
          "Você vai ver os links antes de usar a internet. Nenhuma candidatura será enviada.",
        ) +
        button("directory", "Ver oportunidades", ArrowRight, "primary"),
    );
  }
  function advancedFields() {
    return (
      '<details class="jobBlock moreFilters"><summary>Refinar a busca' +
      icon(ChevronDown) +
      '</summary><div class="rangeBlock"><small>Esses filtros são locais. Nos links externos, confira os critérios no site.</small>' +
      Object.entries(groups)
        .map(
          ([k, [label, ...list]]) =>
            "<label>" +
            label +
            '<select data-refine="' +
            k +
            '"><option value="0">Qualquer</option>' +
            list
              .map(
                (v, i) =>
                  '<option value="' +
                  (i + 1) +
                  '" ' +
                  (prefs[k] === i + 1 ? "selected" : "") +
                  ">" +
                  v +
                  "</option>",
              )
              .join("") +
            "</select></label>",
        )
        .join("") +
      "<small>Posts dependem da disponibilidade do índice. Você também pode usar os links de recrutadores.</small>" +
      ["min", "max"]
        .map(
          (k, i) =>
            "<label>Salário mensal " +
            (i ? "máximo" : "mínimo") +
            ' em reais<input data-refine="' +
            k +
            '" inputmode="numeric" maxlength="7" value="' +
            (prefs[k] || "") +
            '" placeholder="Opcional"></label>',
        )
        .join("") +
      paperCheck({
        id: "strict",
        title: "Exigir informações completas",
        detail: "Ocultar anúncios sem os dados escolhidos",
        checked: !!prefs.strict,
      }) +
      "</div></details>"
    );
  }
  d.oninput = (e) => {
    const key = e.target.dataset.refine;
    if (key) {
      if (["min", "max"].includes(key))
        e.target.value = e.target.value.replace(/\D/g, "");
      prefs[key] = Number(e.target.value);
    }
    if (e.target.id === "strict") prefs.strict = e.target.checked;
  };
  function current() {
    return { roles: [...roles], days, mode, ...geo };
  }
  function validPay() {
    if (advanced && prefs.max && prefs.min > prefs.max) {
      $("#filterError").textContent =
        "O salário máximo precisa ser igual ou maior que o mínimo.";
      return false;
    }
    return true;
  }
  function back() {
    if (stage === "confirm" && choices.length > 1) start();
    else if (stage === "roles") select(choices.indexOf(doc));
    else if (stage === "location") roleScreen();
    else if (stage === "expand") locationStep();
    else if (stage === "picker" || stage === "filters") locationStep();
    else d.close();
  }
  return new Promise((resolve) => {
    d.onclick = (e) => {
      const key = e.target.closest("button")?.dataset.find;
      if (!key) return;
      const [cmd, val] = key.split("-");
      switch (cmd) {
        case "back":
          back();
          break;
        case "close":
          d.close();
          break;
        case "create":
          send({ prepare: true });
          break;
        case "resume":
          send({ prepare: true, id: documents[0].id });
          break;
        case "edit":
          send({ prepare: true, id: doc.id });
          break;
        case "cv":
          select(+val);
          break;
        case "use":
        case "roles":
          roleScreen();
          break;
        case "filters":
        case "location":
          locationStep();
          break;
        case "geo":
          pickArea(val);
          break;
        case "suggestCity":
          geo = { ...suggested };
          locationStep();
          break;
        case "expand":
          broaden();
          break;
        case "base":
          pickArea(geo.region ? "place" : "region");
          break;
        case "state":
          delete geo.extra;
          delete geo.radius;
          geo.place = "";
          locationStep();
          break;
        case "radius":
          delete geo.extra;
          delete geo.radius;
          if (+val) geo.radius = +val;
          broaden();
          break;
        case "another":
          pickArea("extra");
          break;
        case "removeCity":
          geo.extra.splice(+val, 1);
          if (!geo.extra.length) delete geo.extra;
          broaden();
          break;
        case "reach": {
          const y = d.scrollTop;
          delete geo.reach;
          if (val !== "local") geo.reach = val;
          if (
            (val === "none" && mode === "remote") ||
            (val !== "none" && ["onsite", "hybrid"].includes(mode))
          )
            mode = "all";
          broaden();
          d.scrollTop = y;
          break;
        }
        case "saveSearch": {
          if (!validPay()) break;
          const saved = structuredClone({
            filters: current(),
            prefs: advanced ? prefs : {},
            advanced,
          });
          preference({ employment: { ...state().employment, saved } }).then(
            (ok) => {
              if ($("#filterError"))
                $("#filterError").textContent = ok
                  ? "Busca salva neste aparelho."
                  : "Não consegui salvar. Tente de novo.";
            },
          );
          break;
        }
        case "restoreSearch": {
          try {
            const saved = structuredClone(state().employment.saved);
            const {
              roles: r,
              days: n,
              mode: m,
              ...local
            } = criteria(saved.filters);
            if (r.some((t) => revealsName(t, doc.fields.name))) throw Error();
            for (const value of r)
              if (!profile.options.some((t) => t.value === value))
                profile.options.push({ value, reason: "Busca salva" });
            roles = r;
            days = n;
            mode = m;
            geo = local;
            advanced = saved.advanced;
            prefs = saved.prefs;
            roleScreen();
          } catch {
            $("#roleMessage").textContent =
              "Não consegui recuperar a busca. Confira os cargos.";
          }
          break;
        }
        case "directory":
          if (!validPay()) break;
          showPage = true;
          d.close();
          break;
        case "period":
          filters();
          break;
        case "mode":
        case "days":
          if (cmd === "mode") {
            mode = val;
            if (
              ["onsite", "hybrid"].includes(val) ||
              (val === "remote" && geo.reach === "none")
            ) {
              delete geo.reach;
              filters();
              break;
            }
          } else days = Number(val);
          for (const b of e.target
            .closest(".findGrid")
            .querySelectorAll("button")) {
            b.setAttribute("aria-pressed", String(b.dataset.find === key));
            b.querySelector("svg")?.remove();
          }
          action(key).insertAdjacentHTML("afterbegin", icon(Check));
          break;
      }
    };
    d.oncancel = (e) => {
      e.preventDefault();
      back();
    };
    d.onclose = async () => {
      d.remove();
      if (!isCurrent()) return resolve();
      if (!showPage) return resolve(output);
      showPage = false;
      const result = await openOpportunities({
        filters: current(),
        prefs: advanced ? prefs : {},
        cache,
        common: profile.common,
        excluded,
        compare: (initialLink) =>
          reviewVacancy({ data: doc.fields, goal: doc.goal, initialLink }),
      });
      if (!isCurrent()) return resolve();
      if (result.summary)
        return resolve({ id: doc.id, summary: result.summary });
      if (result.next === "close") return resolve();
      // Restore the setup step without reselecting a CV or losing manual roles.
      if (result.next === "roles") roleScreen();
      else filters();
      document.body.append(d);
      d.showModal();
      $("#findTitle").focus();
    };
    document.body.append(d);
    start();
    d.showModal();
    $("#findTitle").focus();
  });
}
