import { esc, site } from "./site";
import { behavior } from "./interactive.mjs";
import { workBehavior } from "./work-interaction.mjs";
import { workView, workStyle } from "./work-view";

// The two locked HTML families supply fixed slots for their own galleries.
// Render a placeholder to keep the models' navigation and image panels enabled.
export function projectSite(data, layout) {
  const deck = workView(data, esc, layout);
  const hasText = !!data.projects?.trim();
  let html;
  if (layout < 16) {
    html = site({ ...data, gallery: [""] }, layout);
    const slot = /<div class="gallery">[^]*?<\/div>/;
    if (!slot.test(html)) throw Error("Galeria indisponível");
    html = html.replace(slot, () => deck);
  } else {
    html = site(
      { ...data, projects: hasText ? data.projects : "Projeto", gallery: [] },
      layout,
    );
    const slot = /<div class="grid">[^]*?<\/div>/;
    if (!slot.test(html)) throw Error("Projetos indisponíveis");
    html = html.replace(slot, (original) => (hasText ? original : "") + deck);
  }
  return html
    .replace("</style>", () => workStyle + "</style>")
    .replace(behavior, () => workBehavior);
}
