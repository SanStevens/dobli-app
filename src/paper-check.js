import { esc } from "./site";

// The native input owns the state, keyboard behavior and accessible name.
// The paper illustration is decorative and follows :checked, including bulk changes.
export function paperCheck({ title, detail, id, name, value, checked, coral }) {
  const attrs = Object.entries({ id, name, value })
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => " " + k + '="' + esc(v) + '"')
    .join("");
  return `<label class="part paperCheck${coral ? " paperCoral" : ""}">
    <input type="checkbox"${attrs}${checked ? " checked" : ""}>
    <span class="paperMark" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="32" height="32" stroke-linejoin="round" stroke-linecap="round">
        <path class="paperBody" d="M9 2H20Q22 2 23.5 3.5L28.5 8.5Q30 10 30 12V23Q30 30 23 30H9Q2 30 2 23V9Q2 2 9 2Z"/>
        <path class="paperFold" d="M20.5 2.6V7Q20.5 11.5 25 11.5H29.4Z"/>
        <path class="paperTick" d="M8.5 16.5L14 22L23.5 12.5" pathLength="1" fill="none" stroke-width="3.2"/>
      </svg>
    </span>
    <span class="paperLabel">${esc(title)}${detail ? " <small>" + esc(detail) + "</small>" : ""}</span>
  </label>`;
}
