export function ask(title, body, label) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "review";
    dialog.innerHTML =
      "<h2></h2>" +
      body +
      '<button class="primary"></button><button>Cancelar</button>';
    dialog.querySelector("h2").textContent = title;
    const [ok, no] = dialog.querySelectorAll("button");
    ok.textContent = label;
    ok.onclick = () => dialog.close("approve");
    no.onclick = () => dialog.close();
    dialog.onclose = () => {
      const data = Object.fromEntries(
        [...dialog.querySelectorAll("textarea")].map((t) => [t.name, t.value]),
      );
      for (const field of dialog.querySelectorAll(
        "input[type=checkbox]:checked",
      ))
        data[field.name] = true;
      dialog.remove();
      resolve(dialog.returnValue === "approve" ? data : null);
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}
const reduced = () =>
  document.documentElement.classList.contains("quiet") ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export function celebrate(icon, flight = false, container = document.body) {
  const el = document.createElement("div");
  el.className = "celebrate" + (flight ? " fly" : "");
  el.innerHTML = icon;
  if (!reduced())
    for (let i = 0; i < 14; i++) {
      const paper = document.createElement("i");
      paper.style.setProperty("--angle", (i * 360) / 14 + "deg");
      el.append(paper);
    }
  container.append(el);
  setTimeout(() => el.remove(), 820);
}
document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest("button");
  if (!btn || reduced()) return;
  const ring = document.createElement("div");
  ring.className = "ring";
  ring.style.left = e.clientX + "px";
  ring.style.top = e.clientY + "px";
  (btn.closest("dialog") || document.body).append(ring);
  setTimeout(() => ring.remove(), 400);
});
