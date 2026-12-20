import { foldText, optionsFor, baseRoles, networkStarts } from "./career.mjs";
import { contactLink } from "./import-links.mjs";
import { esc } from "./site";
function button(key, value, selected) {
  const on = foldText(value) === foldText(selected);
  return (
    '<button type="button" aria-pressed="' +
    on +
    '" class="' +
    (on ? "chosen" : "") +
    '" data-action="' +
    key +
    ":" +
    esc(value) +
    '">' +
    (on ? "✓ " : "") +
    esc(value) +
    "</button>"
  );
}
export function careers(data, key) {
  const { roles, areas, matches } = optionsFor(data);
  const job = key === "role",
    all = job ? roles : areas;
  const match = all.find((x) => foldText(x) === foldText(data[key]));
  const showing = job
    ? matches.length
      ? roles.slice(0, Math.min(matches.length + 1, 6))
      : [...baseRoles]
    : [...(matches.length ? matches.slice(0, 6) : areas.slice(0, 7)), "Outro"];
  if (match && !showing.includes(match)) showing.unshift(match);
  const more = all.filter((x) => !showing.includes(x));
  const group = (list) =>
    '<div class="chips">' +
    list.map((x) => button(key, x, match)).join("") +
    "</div>";
  return (
    (matches.length
      ? "<small>Sugestões com base nos seus dados.</small>"
      : "") +
    group(showing) +
    (more.length
      ? '<details class="moreChoices"><summary>Ver mais ' +
        (job ? "profissões" : "áreas") +
        "</summary>" +
        group(more) +
        "</details>"
      : "")
  );
}
export function syncRoles(root, value) {
  const group = root.querySelector(".careerOptions");
  if (!group) return;
  for (const b of group.querySelectorAll("button")) {
    const label = b.dataset.action.slice(5),
      active = foldText(label) === foldText(value);
    if (active !== b.classList.contains("chosen")) {
      b.classList.toggle("chosen", active);
      b.setAttribute("aria-pressed", String(active));
      b.textContent = (active ? "✓ " : "") + label;
    }
    if (active && b.closest("details") && !b.closest("details").open)
      group.querySelector(".chips").prepend(b);
  }
}
export function networks(data) {
  const relevant = optionsFor(data).matches;
  const names = Object.keys(networkStarts);
  const first = [
    ...new Set([
      ...(relevant.includes("Tecnologia") ? ["GitHub", "GitLab"] : []),
      ...(relevant.includes("Criativo e Design")
        ? ["Behance", "Dribbble"]
        : []),
      ...names.slice(0, 4),
    ]),
  ];
  const group = (list) =>
    '<div class="chips">' +
    list.map((x) => button("network", x, "")).join("") +
    "</div>";
  return (
    group(first) +
    '<details class="moreChoices"><summary>Ver mais redes</summary>' +
    group(names.filter((x) => !first.includes(x))) +
    "</details>"
  );
}
export function networkField(root, key) {
  const el = root.querySelector('[data-field="networks"]');
  const rows = el.value.split("\n");
  const host = contactLink(networkStarts[key])?.hostname.replace(/^www\./, "");
  let offset = 0;
  for (const row of rows) {
    const value = contactLink(row);
    if (
      row.trim() === networkStarts[key] ||
      (host && value?.hostname.replace(/^www\./, "") === host)
    ) {
      el.focus();
      el.setSelectionRange(offset, offset + row.length);
      return;
    }
    offset += row.length + 1;
  }
  el.value =
    (el.value.trimEnd() ? el.value.trimEnd() + "\n" : "") + networkStarts[key];
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.focus();
  el.setSelectionRange(el.value.length, el.value.length);
  el.scrollTop = el.scrollHeight;
}
