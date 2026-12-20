import { motionScript } from "./motion-script.mjs";
import motionCSS from "./site-motion.css";

// Indexed by the preserved layout, including derived editions. No user input
// enters the script. The timing belongs to the model, the intensity to the user.
const profiles = [
  ["lift", 490, 55], // Vitrine Social
  ["line", 390, 36],
  ["leaf", 610, 58],
  ["mosaic", 480, 43],
  ["lift", 560, 62],
  ["desk", 360, 48],
  ["line", 510, 42],
  ["frame", 580, 52],
  ["leaf", 535, 45],
  ["frame", 680, 72],
  ["line", 465, 48],
  ["panel", 315, 25],
  ["frame", 635, 65],
  ["mosaic", 445, 52],
  ["depth", 565, 55],
  ["line", 420, 35],
  ["line", 505, 52],
  ["orbit", 615, 62],
  ["lift", 520, 48],
  ["orbit", 545, 54],
  ["frame", 650, 64],
  ["depth", 620, 52],
  ["lift", 455, 42],
  ["mosaic", 510, 60],
  ["leaf", 475, 57],
  ["orbit", 480, 47],
];
export function withMovement(html, style, mode) {
  const profile = profiles[style.layout ?? style.id];
  if (!profile || style.motion === "none" || !["soft", "cinema"].includes(mode))
    return html;
  const [family, duration, gap] = profile;
  // Keep the original gallery, keyboard and navigation. Only one engine should animate.
  return html
    .replace(
      "const reduce=matchMedia('(prefers-reduced-motion: reduce)')",
      "const reduce={matches:true}",
    )
    .replace("</style>", () => motionCSS + "</style>")
    .replace(
      "</body>",
      () =>
        '<script data-dobli-motion="' +
        mode +
        '" data-family="' +
        family +
        '" data-duration="' +
        duration +
        '" data-gap="' +
        gap +
        '">' +
        motionScript +
        "</script></body>",
    );
}
