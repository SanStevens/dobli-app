import { editorOrigin } from "../publication/editor-origin.mjs";
import {
  createElement,
  ArrowLeft,
  X,
  FileSearch,
  LockKeyhole,
  Globe,
  Check,
  PenLine,
  ChevronRight,
  Sparkles,
  MessageCircle,
  ClipboardList,
  ScanSearch,
  RefreshCw,
  ArrowRight,
} from "lucide";
import {
  analyzeJob,
  draftForJob,
  practicePrompt,
  practiceFeedback,
  sectionNames,
  limit,
} from "./vacancy.mjs";
import { publicJob, readPublicJob } from "../publication/job-source.mjs";
import { paperCheck } from "./paper-check";
import { pose } from "./visual";
import { esc } from "./site";

const icon = (i) => createElement(i).outerHTML;
const button = (id, text, i, style = "") =>
  `<button type="button" data-job="${id}" class="${style}">${i ? icon(i) : ""}${text}</button>`;
const say = (text, image = "guia") =>
  `<div class="jobSpeech">${pose(image)}<div>${text}</div></div>`;
const urls = (value) => {
  const parts = value.trim().split(/\s+/);
  return parts.every((s) =>
    /^(?:[a-z]+:\/\/|www\.|(?:[\w-]+\.)+[a-z]{2,}\/)/i.test(s),
  )
    ? [
        ...new Set(
          parts.map((x) => (/^https?:\/\//i.test(x) ? x : "https://" + x)),
        ),
      ]
    : [];
};
const brief = (t) => (t.length > 180 ? t.slice(0, 178) + "…" : t);

// A single transient dialog. No ad, link or practice answer enters draft storage.
export function reviewVacancy({ data, goal, initialLink = "" }) {
  const d = document.createElement("dialog");
  d.className = "review jobDialog";
  d.setAttribute("aria-labelledby", "jobTitle");
  const $ = (s) => d.querySelector(s);
  const act = (id) => $('[data-job="' + id + '"]');
  let raw = initialLink,
    report,
    fetched,
    result,
    page,
    request,
    topic = 0,
    intro = "",
    draft = "",
    chosen = new Set();
  let editing = false;
  const screen = (key, title, body) => {
    page = key;
    d.innerHTML = `<div class="jobHead">${key === "start" ? icon(FileSearch) : button("back", "<span>Voltar</span>", ArrowLeft)}<h2 id="jobTitle" tabindex="-1">${title}</h2>${button("close", "<span>Fechar</span>", X)}</div><div class="jobContent">${body}</div>`;
    d.scrollTop = 0;
    $("#jobTitle").focus({ preventScroll: true });
  };
  function start() {
    screen(
      "start",
      "Analisar vaga",
      say(
        "Cole o anúncio aqui. Vou comparar o que a vaga pede com o seu currículo.",
        "ler",
      ) +
        `<label>Descrição ou link da vaga<textarea id="jobAd" rows="6" autocomplete="off" spellcheck="false" placeholder="Ex.: Procuramos atendente com experiência em loja e Excel.">${esc(raw)}</textarea></label>
      <div id="jobGuide" aria-live="polite"></div>
      <div id="jobStatus" role="status"></div>
      <div id="jobButtons"></div>
      <small class="jobPrivacy">${icon(LockKeyhole)}O anúncio fica só nesta janela. Seu currículo não é enviado.</small>`,
    );
    $("#jobAd").oninput = () => {
      raw = $("#jobAd").value;
      fetched = null;
      $("#jobStatus").textContent = "";
      refresh();
    };
    refresh();
  }
  function refresh() {
    if (page !== "start") return;
    const links = raw.length > limit ? [] : urls(raw),
      guide = $("#jobGuide"),
      actions = $("#jobButtons");
    if (links.length) {
      const supported = links.map(publicJob);
      const offline = navigator.onLine === false;
      guide.innerHTML = offline
        ? "<b>Você está sem conexão.</b> Cole o texto da vaga para analisar agora."
        : links.length > 5
          ? "Cole até cinco links por vez."
          : supported.some(Boolean)
            ? "Escolha uma vaga para buscar na internet. Só o endereço escolhido será consultado."
            : "Ainda não consigo ler esse link. Cole o texto da vaga aqui.";
      if (supported.some((job) => !job))
        guide.innerHTML +=
          "<small>Use links públicos da Gupy, Vagas.com.br, Greenhouse, Joonow ou Lever.</small>";
      actions.innerHTML =
        (!offline && links.length <= 5
          ? supported
              .map((job, i) =>
                job
                  ? button(
                      "lookup-" + i,
                      `<span>Buscar vaga · ${job.provider}<small>${esc(job.url.slice(8))}</small></span>`,
                      Globe,
                      "jobOnline",
                    )
                  : "",
              )
              .join("")
          : "") + button("clear", "Colar a descrição", PenLine);
    } else {
      guide.textContent =
        raw.length > limit
          ? "O texto é longo. Cole até 12 mil caracteres com as atividades e os requisitos."
          : "A análise de texto funciona sem internet.";
      actions.innerHTML = button(
        "analyze",
        "Comparar com meu currículo",
        ScanSearch,
        "primary",
      );
      act("analyze").disabled = raw.trim().length < 5 || raw.length > limit;
    }
  }
  async function lookup(index) {
    const job = publicJob(urls(raw)[index]);
    if (!job || request || navigator.onLine === false) return refresh();
    const controller = new AbortController();
    request = controller;
    const timer = setTimeout(() => controller.abort(), 10000);
    $("#jobAd").readOnly = true;
    $("#jobStatus").textContent = "Buscando o anúncio…";
    $("#jobButtons").innerHTML = button("stop", "Cancelar busca", X);
    try {
      const response = await readPublicJob(
        job.url,
        controller.signal,
        location.origin === editorOrigin ||
          (location.origin === "https://dobli.invalid" &&
            !!window.ReactNativeWebView),
      );
      if (!d.open || controller !== request) return;
      fetched = { ...response, job };
      screen(
        "read",
        "Conferir anúncio",
        say(
          "Encontrei esta descrição. Confira se é a vaga certa antes de comparar.",
          "ler",
        ) +
          `<div class="jobBlock"><b>${esc(fetched.title)}</b><small>${esc(job.url)}</small></div><label>Texto encontrado<textarea id="jobFetched" rows="8">${esc(fetched.text)}</textarea></label>` +
          button(
            "analyze",
            "Comparar com meu currículo",
            ScanSearch,
            "primary",
          ) +
          button("backToInput", "Voltar aos links", ArrowLeft),
      );
      $("#jobFetched").oninput = (e) => {
        fetched.text = e.target.value;
        act("analyze").disabled =
          fetched.text.trim().length < 5 || fetched.text.length > limit;
      };
    } catch {
      if (!d.open || controller !== request) return;
      $("#jobAd").readOnly = false;
      $("#jobStatus").textContent =
        "Não consegui ler o anúncio. O site pode exigir login ou bloquear a consulta. Tente de novo ou cole a descrição.";
      refresh();
    } finally {
      clearTimeout(timer);
      if (request === controller) request = null;
    }
  }
  function stop() {
    request?.abort();
    request = null;
  }
  function analyze() {
    const value = fetched?.text ?? raw;
    if (value.length > limit || !value.trim()) return;
    report = analyzeJob(value, data, goal);
    chosen.clear();
    intro = "";
    draft = "";
    topic = 0;
    editing = false;
    overview();
  }
  function overview() {
    const { matched, missing, lines } = report;
    const count = matched.length;
    const found = count + missing.length;
    const points = (items, match) =>
      items
        .map(
          (t) =>
            `<details class="jobPoint"><summary>${icon(ChevronRight)}<span>${esc(t.term)}${t.check && match ? "<small>Confira a exigência</small>" : ""}</span></summary>
      <small>${sectionNames[t.line.kind]} no anúncio</small><p>${esc(t.line.text)}</p>
      ${
        match
          ? t.sources
              .slice(0, 3)
              .map(
                (s) =>
                  `<small>Em ${esc(s.label.toLowerCase())}</small><p>${esc(s.text)}</p>`,
              )
              .join("")
          : "<p>Não encontrei esse termo em um trecho afirmativo. Se tiver essa experiência, conte um exemplo real.</p>"
      }
      ${t.check ? "<b>Confira o nível, o tempo ou a condição que a vaga pede.</b>" : ""}</details>`,
        )
        .join("");
    const group = (label, items, match) =>
      items.length
        ? `<div class="jobBlock ${match ? "jobMatch" : ""}"><h3>${label} <span>${items.length}</span></h3>${points(items, match)}</div>`
        : "";
    screen(
      "report",
      "Sua análise",
      say(
        count
          ? "Toque nos termos para comparar os trechos. Uma palavra em comum não confirma o nível de experiência."
          : found
            ? "Não encontrei os mesmos termos no seu currículo. Veja se algum aparece com outro nome."
            : "Não consegui comparar palavras específicas. Confira o anúncio e tente incluir mais detalhes.",
        "guia",
      ) +
        button("requirements", "O que a vaga pede?", ClipboardList, "jobAsk") +
        group("Também no currículo", matched, true) +
        group("Para conferir", missing, false) +
        (found
          ? "<small>O Dobli reconhece parte dos termos. Confira o anúncio completo antes de se candidatar.</small>"
          : "") +
        (lines.length
          ? button("practice", "Treinar entrevista", MessageCircle, "jobAsk") +
            button("pick", "Adaptar meu resumo", Sparkles, "primary")
          : "") +
        button("backToInput", "Analisar outra vaga", RefreshCw),
    );
  }
  function requirements() {
    const blocks = Object.entries(sectionNames)
      .map(([k, label]) => {
        const lines = report.lines.filter((l) => l.kind === k);
        return lines.length
          ? `<div class="jobBlock"><h3>${label}</h3><ul>${lines.map((l) => "<li>" + esc(l.text) + "</li>").join("")}</ul></div>`
          : "";
      })
      .join("");
    screen(
      "requirements",
      "O que a vaga pede?",
      say(
        blocks
          ? "Separei os trechos pelos títulos do anúncio. Confira se algo ficou fora de contexto."
          : "Não reconheci os requisitos. Tente colar o texto das atividades e qualificações.",
        "ler",
      ) +
        blocks +
        `<details class="jobBlock"><summary>Ver anúncio completo</summary><p>${esc(fetched?.text ?? raw)}</p></details>` +
        button("report", "Voltar à análise", ArrowLeft),
    );
  }
  function practice() {
    const topics = [...report.matched, ...report.missing];
    screen(
      "practice",
      "Treinar entrevista",
      say(esc(practicePrompt(topics[topic], goal)), "escrever") +
        '<label>Sua resposta<textarea id="jobPractice" rows="4" placeholder="Conte com suas palavras."></textarea></label><small>A resposta é só para treino. Ela sai ao trocar de pergunta ou fechar.</small>' +
        button("feedback", "Pedir uma dica", MessageCircle, "primary") +
        '<div role="status" id="jobTip"></div>' +
        (topics.length > 1
          ? button("next", "Próxima pergunta", ArrowRight)
          : "") +
        button("report", "Voltar à análise", ArrowLeft),
    );
    act("feedback").disabled = true;
    $("#jobPractice").oninput = (e) => {
      act("feedback").disabled = !e.target.value.trim();
      $("#jobTip").textContent = "";
    };
  }
  function pick() {
    const { choices } = report;
    screen(
      "pick",
      "Adaptar meu resumo",
      say(
        choices.length
          ? "Escolha os trechos que quer destacar. Vou usar apenas o que você marcar ou escrever aqui."
          : "Escreva o que você já fez ou aprendeu e quer destacar. Não vou copiar requisitos da vaga.",
        "escrever",
      ) +
        (data.bio?.trim()
          ? button("reuse", "Usar meu resumo como base", FileSearch)
          : "") +
        `<label>Suas palavras${choices.length ? " (opcional)" : ""}<textarea id="jobIntro" rows="3" placeholder="Ex.: Atendo clientes e organizo pedidos.">${esc(intro)}</textarea></label>` +
        choices
          .map((item, i) =>
            paperCheck({
              title: item.label,
              detail: brief(item.text),
              checked: chosen.has(i),
              value: String(i),
              name: "jobPick",
            }),
          )
          .join("") +
        button("preview", "Ver sugestão", Sparkles, "primary") +
        button("report", "Voltar à análise", ArrowLeft),
    );
    const update = () => {
      act("preview").disabled = !chosen.size && !intro.trim();
    };
    $("#jobIntro").oninput = (e) => {
      intro = e.target.value;
      update();
    };
    for (const input of d.querySelectorAll("[name=jobPick]"))
      input.onchange = () => {
        if (input.checked) chosen.add(+input.value);
        else chosen.delete(+input.value);
        update();
      };
    if (act("reuse"))
      act("reuse").onclick = () => {
        if (!intro.includes(data.bio.trim()))
          intro = [intro, data.bio.trim()].filter(Boolean).join("\n");
        $("#jobIntro").value = intro;
        update();
      };
    update();
  }
  function preview() {
    editing = false;
    draft = draftForJob(
      intro,
      report.choices.filter((_, i) => chosen.has(i)),
    );
    screen(
      "preview",
      "Confira seu resumo",
      say(
        data.bio?.trim()
          ? "Ao aceitar, você substitui apenas o resumo deste currículo."
          : "Ao aceitar, o texto entra no resumo deste currículo.",
        "mostrar",
      ) +
        (data.bio?.trim()
          ? `<details class="jobBlock"><summary>Ver resumo atual</summary><p>${esc(data.bio)}</p></details>`
          : "") +
        `<label>Sugestão do Dobli<textarea id="jobDraft" rows="6" readonly>${esc(draft)}</textarea></label><small id="jobCount" role="status"></small>` +
        '<div class="jobActions">' +
        button("accept", "Aceitar", Check, "primary") +
        button("edit", "Editar", PenLine) +
        "</div>" +
        button("keep", "Manter original"),
    );
    const update = () => {
      act("accept").disabled = !draft.trim();
      $("#jobCount").textContent =
        draft.length > 500
          ? "Seu resumo está longo. Você pode encurtá-lo em Editar."
          : "";
    };
    $("#jobDraft").oninput = (e) => {
      draft = e.target.value;
      update();
    };
    update();
  }
  function back() {
    if (request) {
      stop();
      start();
      return;
    }
    if (page === "start") d.close();
    else if (page === "read" || page === "report") {
      fetched = null;
      start();
    } else if (page === "preview") {
      if (editing) {
        intro = draft;
        chosen.clear();
      }
      pick();
    } else overview();
  }
  return new Promise((resolve) => {
    d.onclick = (e) => {
      const id = e.target.closest("button")?.dataset.job;
      if (!id) return;
      if (id.startsWith("lookup-")) return lookup(+id.slice(7));
      switch (id) {
        case "close":
        case "keep":
          d.close();
          break;
        case "back":
          back();
          break;
        case "backToInput":
        case "stop":
          stop();
          fetched = null;
          start();
          break;
        case "clear":
          raw = "";
          start();
          $("#jobAd").focus();
          break;
        case "analyze":
          analyze();
          break;
        case "requirements":
          requirements();
          break;
        case "report":
          overview();
          break;
        case "practice":
          practice();
          break;
        case "feedback":
          $("#jobTip").innerHTML = say(
            practiceFeedback($("#jobPractice").value),
          );
          break;
        case "next":
          topic = (topic + 1) % (report.matched.length + report.missing.length);
          practice();
          break;
        case "pick":
          pick();
          break;
        case "preview":
          preview();
          break;
        case "edit":
          editing = true;
          act("edit").hidden = true;
          $("#jobDraft").readOnly = false;
          $("#jobDraft").focus();
          act("accept").textContent = "Aceitar minha versão";
          break;
        case "accept":
          if (draft.trim()) {
            result = draft.trim();
            d.close();
          }
          break;
      }
    };
    d.oncancel = (e) => {
      e.preventDefault();
      back();
    };
    const connection = () => {
      if (!request) refresh();
    };
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    d.onclose = () => {
      stop();
      d.remove();
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
      resolve(result);
    };
    document.body.append(d);
    start();
    d.showModal();
    $("#jobTitle").focus();
  });
}
