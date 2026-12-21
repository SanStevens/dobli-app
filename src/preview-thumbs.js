import { renderSite, formatFor } from "./format";

// The strip is 88px wide. Decode and resize at most two visible works and the
// portrait once per strip. No derivative is saved or sent to the exporter.
async function small(src) {
  if (!src || src.length < 10000) return src;
  const image = new Image(),
    canvas = document.createElement("canvas");
  try {
    image.src = src;
    await image.decode();
    const ratio = Math.min(
      1,
      224 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    if (ratio === 1) return src;
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return src;
  } finally {
    image.removeAttribute("src");
    canvas.width = canvas.height = 0;
  }
}
export function portfolioStrip(rail, visible, styleFor, custom) {
  const waiting = new Set();
  let images,
    stopped = false;
  const live = (target) =>
    !stopped && target.isConnected && waiting.has(target);
  async function source() {
    const data = visible();
    const reduced = await Promise.all(
      [data.photo, ...data.gallery.slice(0, 2)].map(small),
    );
    return { ...data, photo: reduced[0], gallery: reduced.slice(1) };
  }
  async function show(target) {
    const style = styleFor(
      true,
      Number(target.dataset.model ?? target.dataset.action.split(":")[1]),
    );
    const data = await (images ??= source());
    if (!live(target)) return;
    const html = await renderSite(data, style, formatFor(custom, style));
    if (!live(target) || target.querySelector(".siteThumb")) return;
    const preview = document.createElement("div");
    preview.className = "siteThumb";
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "");
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    // A thumbnail has no interactive controls or motion.
    frame.srcdoc = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(
        "</style>",
        "*,*::before,*::after{animation:none!important;transition:none!important}</style>",
      );
    preview.append(frame);
    (target.querySelector(".miniCover") || target).prepend(preview);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (stopped) return;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) {
          waiting.delete(target);
          target.querySelector(".siteThumb")?.remove();
        } else if (!waiting.has(target)) {
          waiting.add(target);
          show(target).catch(() => waiting.delete(target));
        }
      }
    },
    { root: rail, rootMargin: "0px 60px" },
  );
  rail
    .querySelectorAll(".choice,[data-model]")
    .forEach((t) => observer.observe(t));
  return {
    disconnect() {
      stopped = true;
      observer.disconnect();
      waiting.clear();
      images = null;
    },
  };
}
