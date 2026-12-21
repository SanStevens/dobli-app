import { createElement, X, ArrowLeftRight, Maximize2, Check } from "lucide";
import { esc } from "./site";
import { mountPages } from "./preview-pages";

const icon = (g) => createElement(g).outerHTML;

// Comparison owns its viewers. Never move or resize the editor's live preview.
export function compareDesigns({
  current,
  alternative,
  web,
  site,
  print,
  choose,
  replace,
  portfolio,
}) {
  const dialog = document.createElement("dialog");
  dialog.className = "compare designPair" + (portfolio ? " p" : "");
  dialog.setAttribute("aria-labelledby", "pairTitle");
  const pair = [alternative, current];
  const dispose = [];
  dialog.innerHTML = `<header><button aria-label="Fechar">${icon(X)}</button><h2 id="pairTitle">Comparar modelos</h2></header>
 <nav aria-label="Visualização"><button data-view="both" aria-pressed="true">${icon(ArrowLeftRight)}Juntos</button>
 ${pair.map((x, i) => `<button data-view="${i}" aria-pressed="false" aria-label="Ampliar ${esc(x.name)}">${icon(Maximize2)}${i ? "B" : "A"}</button>`).join("")}</nav>
 <div class="pairGrid">${pair
   .map(
     (
       x,
       i,
     ) => `<section><h3>${i ? "B" : "A"} · ${esc(x.name)}</h3><small>${i ? "Modelo atual" : "Alternativa"} · v${x.version}</small>
 <div class="pairPaper" aria-label="Prévia de ${esc(x.name)}" aria-busy="true" tabindex="0"><small>Montando a prévia…</small></div>
 <button data-pick="${i}" disabled>${i ? icon(Check) + "Manter B" : "Escolher A"}</button></section>`,
   )
   .join("")}</div>
 <button class="swapDesign">Comparar com outro modelo</button>`;
  const panes = [...dialog.querySelectorAll("section")];
  const live = () => dialog.open && dialog.isConnected;
  dialog.querySelector("header button").onclick = () => dialog.close();
  dialog.querySelector(".swapDesign").onclick = () => {
    dialog.close();
    replace();
  };
  dialog.querySelector("nav").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const view = b.dataset.view;
    for (const button of dialog.querySelectorAll("nav button"))
      button.setAttribute("aria-pressed", String(button === b));
    panes.forEach(
      (pane, i) => (pane.hidden = view !== "both" && view !== String(i)),
    );
  };
  dialog.onclose = () => {
    for (const stop of dispose) stop();
    dialog.remove();
  };
  document.body.append(dialog);
  dialog.showModal();
  pair.forEach(async (style, i) => {
    const pane = panes[i],
      host = pane.querySelector(".pairPaper"),
      button = pane.querySelector("button");
    button.onclick = () => {
      if (!live()) return;
      dialog.close();
      if (!i) choose(style.id);
    };
    const ready = () => {
      if (!live()) return;
      host.setAttribute("aria-busy", "false");
      button.disabled = !host.querySelector("iframe,canvas");
    };
    try {
      if (web) {
        const html = await site(style);
        if (!live()) return;
        const frame = document.createElement("iframe");
        frame.setAttribute("sandbox", "allow-scripts");
        frame.title = style.name;
        frame.addEventListener("load", ready, { once: true });
        frame.srcdoc = html;
        host.classList.add("pairSite");
        host.replaceChildren(frame);
        const resize = () => {
          if (!host.clientWidth) return;
          const scale = Math.min(1, host.clientWidth / 360);
          frame.style.width = host.clientWidth / scale + "px";
          frame.style.height = host.clientHeight / scale + "px";
          frame.style.transform = "scale(" + scale + ")";
        };
        const observer = new ResizeObserver(resize);
        observer.observe(host);
        resize();
        dispose.push(() => observer.disconnect());
      } else {
        const bytes = await print(style);
        if (!live()) return;
        dispose.push(mountPages(host, bytes, false, ready));
      }
    } catch {
      if (live()) {
        host.textContent = "Não consegui abrir este modelo. Experimente outro.";
        ready();
      }
    }
  });
}
