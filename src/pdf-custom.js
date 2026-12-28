import { parseLevel } from "./levels.mjs";
import { schemes } from "./cv-design.mjs";
import { styledLines, drawStyled, linkArea } from "./print-text";
import { printWorks } from "./work-print";
import {
  PDFDocument,
  LineCapStyle,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  clip,
  endPath,
  drawEllipsePath,
} from "pdf-lib";
import kit from "@pdf-lib/fontkit";
import inter from "../assets/inter400.ttf";
import bold from "../assets/inter700.ttf";
import lora from "../assets/lora400.ttf";
import serifBold from "../assets/lora700.ttf";
import { colors } from "./print-engine";
export { colors };
const color = (hex) =>
  rgb(...hex.match(/../g).map((v) => parseInt(v, 16) / 255));
const white = color("ffffff");
const W = 595.28,
  H = 841.89;
// Second edition for opt-in formatting. The original generator stays frozen.
export async function generateCustom(d, m, portfolio, prefs) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(kit);
  const serif = prefs.font
    ? prefs.font === "lora"
    : m.face
      ? m.face === "lora"
      : m.category === "Elegante";
  const [normal, strong] = await Promise.all(
    (serif ? [lora, serifBold] : [inter, bold]).map((x) =>
      pdf.embedFont(x, { subset: true }),
    ),
  );
  const scheme = m.layoutGroup ? schemes[m.color] : null;
  const motif = m.detail,
    coral = color(scheme?.line || "ff6b4a"),
    mint = color(scheme?.paper || "e3f5ec"),
    green = color(scheme?.accent || "0fa36b");
  const paper = scheme
    ? mint
    : motif === "warm"
      ? color("fff8ec")
      : motif
        ? mint
        : color("eff3f4");
  const ink = scheme ? color(scheme.ink) : color(motif ? "12211b" : "1e2936");
  const accent = color(colors[m.color]),
    side = (Math.abs(m.side) * W) / 100,
    left = m.side > 0;
  const dark = ["solid", "angle", "split", "window", "corner"].includes(m.head);
  const headingInk = scheme ? color(scheme.heading) : accent;
  const mainX = left ? side + 22 : 32,
    mainW = W - side - (side ? 54 : 64),
    sideX = left ? 19 : W - side + 18;
  const pages = [];
  function rect(p, x, y, w, h, c) {
    p.drawRectangle({ x, y: H - y - h, width: w, height: h, color: c });
  }
  function dot(p, x, y, r, c) {
    p.drawCircle({ x, y: H - y, size: r, color: c });
  }
  function page(i) {
    if (!pages[i]) {
      let p = pdf.addPage([W, H]);
      pages.push(p);
      if (side) rect(p, left ? 0 : W - side, 0, side, H, dark ? accent : paper);
      if (m.head === "rail" || m.head === "wave")
        rect(p, 0, 0, m.head === "rail" ? 12 : 4, H, accent);
      if (m.head === "wave") {
        rect(p, 0, 0, side, 78, accent);
        p.drawEllipse({
          x: side / 2,
          y: H - 76,
          xScale: side / 2,
          yScale: 30,
          color: accent,
        });
        rect(p, 0, H - 16, side, 16, accent);
      }
      if (m.head === "angle")
        p.drawSvgPath("M0 0 L140 0 L0 128 Z", {
          x: 0,
          y: H,
          color: scheme ? color(scheme.heading) : color("0fa36b"),
        });
      if (["frame", "row", "window"].includes(m.head)) {
        rect(p, 0, 0, W, m.head === "frame" ? 18 : 6, accent);
        rect(p, 0, H - 10, W, 10, accent);
      }
      const edge = left ? side : W - side;
      if (motif === "inset")
        p.drawRectangle({
          x: side + 10,
          y: 14,
          width: W - side - 24,
          height: H - 28,
          borderWidth: 1,
          borderColor: green,
        });
      if (motif === "spine") rect(p, edge - 2, 0, 4, H, green);
      if (motif === "steps")
        for (let j = 0; j < 3; j++)
          rect(
            p,
            0,
            H - 12 - j * 6,
            side * (1 - j / 4),
            4,
            j === 1 ? coral : mint,
          );
      if (motif === "curve") {
        p.drawEllipse({
          x: side / 2,
          y: H * 0.56,
          xScale: side * 0.56,
          yScale: 130,
          color: white,
        });
        rect(p, 0, 0, 7, H, green);
      }
      if (motif === "silver")
        rect(p, 13, 0, 3, H, scheme ? color(scheme.line) : color("a8b3ae"));
      if (motif === "foot" || motif === "corner")
        p.drawSvgPath("M0 0 L-90 0 L0 -24 Z", {
          x: W,
          y: 0,
          color: motif === "foot" ? ink : green,
        });
      if (motif === "facets" || motif === "marker") {
        p.drawSvgPath("M0 0 L110 0 L0 28 Z", { x: 0, y: H, color: coral });
        rect(p, 0, 0, 8, H, green);
      }
      if (motif === "bands") {
        rect(p, 0, 0, W, 12, green);
        rect(p, left ? side : 0, 12, mainW + 54, 5, coral);
      }
      if (motif === "cap" || motif === "plate")
        rect(p, 0, 0, W, motif === "cap" ? 14 : 23, accent);
      if (motif === "compass") {
        rect(p, W / 2 - 56, 18, 112, 1, ink);
        dot(p, W / 2, 18, 4, ink);
      }
      if (motif === "compact") rect(p, 32, H - 27, W - 64, 1, ink);
      if (motif === "warm")
        rect(p, 0, 0, 18, H, scheme ? mint : color("ffe9e2"));
      if (motif === "splitline") rect(p, 0, 0, W * 0.38, 9, coral);
      if (i) rect(p, mainX, 23, mainW, 1, accent);
    }
    return pages[i];
  }
  // Measure the actual embedded glyphs, including words without spaces.
  function wrap(value, font, size, max) {
    const out = [],
      width = (s) => font.widthOfTextAtSize(s, size);
    for (const para of String(value || "")
      .normalize("NFC")
      .split(/\n/)) {
      let line = "";
      for (let word of para.trim().split(/\s+/)) {
        if (!word) continue;
        if (line && width(line + " " + word) > max) {
          out.push(line);
          line = "";
        }
        if (width(word) > max) {
          for (const ch of word) {
            if (width(line + ch) > max) {
              out.push(line);
              line = "";
            }
            line += ch;
          }
        } else line += (line ? " " : "") + word;
      }
      if (line) out.push(line);
    }
    return out;
  }
  const targets = new Map(prefs.targets);
  const meter = prefs.meter || m.meter;
  function drawMeter(p, x, cy, width, progress, light) {
    const fill = light ? white : accent;
    const stroke = (length, thickness, opacity) => {
      const radius = thickness / 2;
      p.drawLine({
        start: { x: x + radius, y: H - cy },
        end: { x: x + length - radius, y: H - cy },
        color: fill,
        thickness,
        opacity,
        lineCap: LineCapStyle.Round,
      });
    };
    const size = meter === "pill" ? 3.5 : meter === "marker" ? 1.8 : 1.5;
    stroke(width, size, light ? 0.3 : 0.18);
    stroke(width * progress, size, 1);
    if (meter === "marker")
      dot(p, x + Math.min(width - 2.5, width * progress), cy, 2.5, fill);
  }
  function column(x, w, y, fg = ink) {
    let i = 0;
    function room(h) {
      if (y + h > H - 35) {
        y = 37;
        i++;
      }
      return page(i);
    }
    function text(
      value,
      explicitSize,
      font = normal,
      c = fg,
      center = false,
      href,
      tail = 0,
    ) {
      const size = explicitSize ?? m.size;
      const leading =
        size *
        (side || size > 14 ? 1.44 : 1.3) *
        (explicitSize === undefined ? prefs.spacing : 1);
      const styled =
        d.typeset === "v1" &&
        explicitSize === undefined &&
        !href &&
        styledLines(value, normal, strong, size, w);
      const lines = styled || wrap(value, font, size, w);
      if (tail && lines.length * leading + tail <= H - 72)
        room(lines.length * leading + tail);
      else if (lines.length > 1) room(leading * 2);
      for (const [index, line] of lines.entries()) {
        if (lines.length - index === 2) room(leading * 2 + tail);
        const p = room(leading + (index === lines.length - 1 ? tail : 0));
        if (styled) drawStyled(p, line, x, H - y - size, size, c);
        else {
          if (href)
            linkArea(
              pdf,
              p,
              href,
              x,
              H - y - size,
              font.widthOfTextAtSize(line, size),
              size,
            );
          p.drawText(line, {
            x: x + (center ? (w - font.widthOfTextAtSize(line, size)) / 2 : 0),
            y: H - y - size,
            size,
            font,
            color: c,
          });
        }
        y += leading;
      }
    }
    function section(label, value, levels = false) {
      if (!value?.trim()) return;
      const entryText = (entry) => {
        const rated = levels && meter && parseLevel(entry);
        if (rated) {
          const { title, level, label: description } = rated;
          if (meter === "words") return text(title + " · " + description);
          // Short labels share a baseline. In sidebars the bar stays under the last line.
          const width = Math.min(meter === "line" ? 82 : 74, w * 0.62);
          const offset = Math.min(154, w - width - 6);
          const inline =
            w >= 222 &&
            !title.includes("*") &&
            normal.widthOfTextAtSize(title, m.size) <= offset - 10;
          if (inline) {
            text(title);
            drawMeter(
              page(i),
              x + offset,
              y - m.size * (1.3 * prefs.spacing - 0.63),
              width,
              level / 5,
              fg === white,
            );
          } else {
            text(title, undefined, normal, fg, false, undefined, 9);
            drawMeter(page(i), x, y + 3.5, width, level / 5, fg === white);
            y += 9;
          }
          return;
        }
        text(
          entry,
          undefined,
          normal,
          fg,
          false,
          label === "Contato" ? targets.get(entry.trim()) : undefined,
        );
      };
      if (!side && ["label", "time"].includes(m.style)) {
        const labelWidth = 112;
        const headingLines = wrap(label, strong, 11, labelWidth - 8);
        let p = room(
          Math.max(
            headingLines.length * 16 + 34,
            d.typeset ? 15 + 2 * m.size * 1.3 * prefs.spacing : 0,
          ),
        );
        y += 8;
        rect(p, x, y, w, 0.6, paper);
        y += 7;
        let oldY = y,
          oldI = i;
        headingLines.forEach((line, j) =>
          p.drawText(line, {
            x,
            y: H - y - 11 - j * 16,
            font: strong,
            size: 11,
            color: accent,
          }),
        );
        if (m.style === "time") dot(p, x + labelWidth + 1, y + 8, 3.5, accent);
        x += labelWidth + 14;
        w -= labelWidth + 14;
        if (d.typeset || (levels && meter))
          for (const line of value.trim().split("\n")) {
            if (line.trim()) entryText(line);
            else y += m.size * 0.45 * prefs.spacing;
          }
        else text(value);
        x -= labelWidth + 14;
        w += labelWidth + 14;
        if (oldI === i) y = Math.max(y, oldY + headingLines.length * 16);
        y += 5;
        return;
      }
      let heading =
        m.style === "tag" || (m.layoutGroup === "ats" && m.style === "line")
          ? label.toUpperCase()
          : label;
      let style = m.style,
        box = ["bar", "tag", "stripe"].includes(style),
        offset = ["dot", "time"].includes(style) ? 14 : box ? 6 : 0;
      let fs = Math.min(12, w > 140 ? 12 : 10),
        lines = wrap(heading, strong, fs, w - offset - 4);
      let height = lines.length * fs * 1.32 + 8;
      const p = room(
        height +
          Math.max(
            49,
            (side ? 10 : 4) * prefs.spacing +
              (side ? 6 : 4) +
              2 * m.size * (side ? 1.44 : 1.3) * prefs.spacing,
          ),
      );
      y += (side ? 10 : 4) * prefs.spacing;
      const tint = fg === white ? white : headingInk;
      if (motif === "coral") rect(p, x - 4, y, 4, height, coral);
      if (box)
        rect(
          p,
          x,
          y,
          style === "tag"
            ? Math.min(w, strong.widthOfTextAtSize(heading, fs) + 14)
            : w,
          height,
          fg === white || style === "stripe" ? paper : accent,
        );
      else if (offset) {
        dot(p, x + 5, y + 10, 4, tint);
        if (style === "time") rect(p, x + 4.5, y + 11, 1, 13, tint);
      } else if (m.layoutGroup === "grid") rect(p, x, y, w, height, paper);
      else if (
        m.layoutGroup !== "minimal" &&
        (m.layoutGroup !== "ats" || m.style === "rule")
      )
        rect(p, x, y + height - 1, w, style === "label" ? 0.6 : 1, tint);
      for (const [j, line] of lines.entries())
        p.drawText(line, {
          x: x + offset,
          y: H - y - 4 - fs - j * fs * 1.32,
          font: strong,
          size: fs,
          color: box
            ? fg === white || style === "stripe"
              ? headingInk
              : white
            : tint,
        });
      y += height + (side ? 6 : 4);
      for (const entry of (d.typeset ? value.trim() : value).split("\n")) {
        if (d.typeset && !entry.trim()) {
          y += m.size * 0.45 * prefs.spacing;
          continue;
        }
        const parts =
          levels && !meter && m.layoutGroup !== "ats"
            ? entry.match(/^(.+?)\s*[:–-]\s*([1-5])\/5$/)
            : null;
        if (parts) {
          room(32);
          text(parts[1]);
          let pp = room(12);
          for (let j = 0; j < 5; j++) {
            if (style === "dots")
              dot(
                pp,
                x + 4 + j * 13,
                y + 4,
                3,
                j < +parts[2] ? tint : color("9aa9b3"),
              );
            else
              rect(
                pp,
                x + (j * w) / 5,
                y + 2,
                w / 5 - 2,
                4,
                j < +parts[2] ? tint : color("9aa9b3"),
              );
          }
          y += 12;
        } else if (
          motif &&
          style === "time" &&
          label === "Experiência" &&
          !(d.typeset && /^\s*(?:•|\d+\.) /.test(entry)) &&
          entry.trim()
        ) {
          const pp = room(
            d.typeset ? Math.max(22, 2 * m.size * 1.44 * prefs.spacing) : 22,
          );
          dot(pp, x + 5, y + 6, 3, green);
          const oy = y,
            oi = i;
          x += 16;
          w -= 16;
          text(entry);
          x -= 16;
          w += 16;
          if (oi === i)
            rect(pp, x + 4.6, oy + 10, 0.8, Math.max(1, y - oy - 8), green);
        } else entryText(entry);
        y += 3 * prefs.spacing;
      }
    }
    return {
      text,
      section,
      room,
      get y() {
        return y;
      },
      set y(v) {
        y = v;
      },
      get index() {
        return i;
      },
    };
  }
  const p = page(0),
    center = ["center", "seal", "box"].includes(m.head);
  const portrait =
    d.photo &&
    m.photo !== "none" &&
    m.photo !== "initials" &&
    m.head !== "mono";
  const monogram =
    m.photo === "initials" || m.head === "mono" || m.head === "seal";
  const inSide = side && !["banner", "row", "box", "window"].includes(m.head);
  const largePhoto = m.layoutGroup === "portrait";
  const sz =
    portrait || monogram
      ? inSide
        ? Math.min(side - (scheme ? 48 : 44), largePhoto ? 152 : 118)
        : largePhoto
          ? 105
          : 76
      : 0;
  const full = ["banner", "box"].includes(m.head);
  let hx = full ? 30 : mainX,
    hw = full ? W - 60 : mainW,
    hy = 34;
  const right = ["end", "row", "corner"].includes(m.head) || motif === "right";
  let px = inSide
    ? sideX + (side - 36 - sz) / 2
    : center
      ? W / 2 - sz / 2
      : right
        ? hx + hw - sz
        : hx;
  if (sz && !inSide) {
    if (center) hy += sz + 10;
    else {
      hw -= sz + 16;
      if (!right) hx += sz + 16;
    }
  }
  const inverse = ["banner", "window"].includes(m.head);
  let size =
    { editorial: 30, ats: 21, academic: 23, minimal: 28, executive: 27 }[
      m.layoutGroup
    ] ?? (m.head === "center" ? 24 : 26);
  while (size > 17 && wrap(d.name, strong, size, hw).length > 2) size--;
  const hh = Math.max(
    hy +
      wrap(d.name, strong, size, hw).length * size * 1.44 +
      wrap(d.role, normal, 13, hw).length * 18.72 +
      20,
    sz && !inSide ? sz + 50 : 0,
  );
  if (inverse)
    rect(
      p,
      full ? 0 : mainX - 8,
      full ? 0 : 17,
      full ? W : mainW + 16,
      hh,
      accent,
    );
  if (m.head === "box")
    p.drawRectangle({
      x: 22,
      y: H - hh,
      width: W - 44,
      height: hh - 18,
      borderWidth: 1,
      borderColor: accent,
      color: white,
    });
  if (motif === "ribbon") {
    rect(p, hx - 6, hy - 9, hw + 12, hh - hy, mint);
    rect(p, hx - 6, hh - 9, hw + 12, 3, coral);
  }
  if (motif === "underline" || motif === "ledge" || motif === "splitline")
    rect(p, mainX, hh - 5, mainW, 2, accent);
  if (motif === "right") rect(p, 0, hh - 6, W, 6, coral);
  if (motif === "round") rect(p, mainX, hh - 8, mainW, 4, green);
  if (sz) {
    let py = 31;
    if (m.photo === "circle" && motif) {
      const cx = px + sz / 2,
        cy = py + sz / 2;
      dot(
        p,
        cx,
        cy,
        sz / 2 + 5,
        motif === "round" || motif === "right" ? coral : green,
      );
      dot(p, cx, cy, sz / 2 + 3, white);
    } else if (motif === "rings" || motif === "plate")
      rect(p, px - 4, py - 4, sz + 8, sz + 8, coral);
    if (portrait) {
      let im = await pdf.embedJpg(d.photo),
        r = Math.max(sz / im.width, sz / im.height);
      p.pushOperators(pushGraphicsState());
      if (m.photo === "circle")
        p.pushOperators(
          ...drawEllipsePath({
            x: px + sz / 2,
            y: H - py - sz / 2,
            xScale: sz / 2,
            yScale: sz / 2,
          }).slice(1, -1),
          clip(),
          endPath(),
        );
      p.drawImage(im, {
        x: px + (sz - im.width * r) / 2,
        y: H - py - (sz + im.height * r) / 2,
        width: im.width * r,
        height: im.height * r,
      });
      p.pushOperators(popGraphicsState());
    } else {
      if (m.photo === "initials" && m.head !== "mono")
        dot(
          p,
          px + sz / 2,
          H - (H - py - sz / 2),
          sz / 2,
          inSide && dark ? white : accent,
        );
      else rect(p, px, py, sz, sz, inSide && dark ? white : accent);
      column(px, sz, py + sz * 0.28).text(
        d.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((s) => s[0])
          .join("")
          .toUpperCase(),
        sz * 0.3,
        strong,
        inSide && dark ? accent : white,
        true,
      );
    }
  }
  if (m.layoutGroup === "editorial") {
    rect(p, mainX, hh - 7, mainW, 1.4, accent);
    rect(p, mainX, hh - 3, mainW, 0.55, accent);
  }
  if (m.layoutGroup === "academic")
    rect(p, mainX, hh - 5, mainW * 0.28, 3, accent);
  const gridWidth = (mainW - 22) * ((m.gridShare ?? 50) / 100);
  if (m.layoutGroup === "grid")
    rect(
      p,
      mainX + gridWidth + 10.5,
      hh + 6,
      1,
      Math.max(0, H - hh - 55),
      color(scheme.secondary),
    );
  let title = column(hx, hw, hy);
  title.text(d.name, size, strong, inverse ? white : accent, center);
  title.text(d.role, 13, normal, inverse ? white : ink, center);
  let start = hh + (m.head === "window" ? 18 : 0);

  const grid = !side && m.style === "grid";
  const main = column(mainX, grid ? gridWidth : mainW, start);
  const rightGrid = grid
    ? column(mainX + gridWidth + 22, mainW - 22 - gridWidth, start)
    : null;
  const aux = side
    ? column(
        sideX,
        side - 38,
        full
          ? start
          : Math.max(m.head === "wave" ? 116 : 38, inSide && sz ? sz + 46 : 36),
        dark ? white : ink,
      )
    : rightGrid || main;
  const contact = [d.email, d.contact, d.city, d.linkedin, d.networks]
    .filter(Boolean)
    .join("\n");
  const blocks = {
    contact: [aux, "Contato", contact],
    skills: [aux, "Habilidades", d.skills, true],
    languages: [aux, "Idiomas", d.languages, true],
    bio: [main, "Perfil", d.bio],
    experience: [main, "Experiência", d.experience],
    education: [main, "Formação e cursos", d.education],
    projects: [main, "Projetos", d.projects],
  };
  for (const key of prefs.order) {
    const [col, label, value, levels] = blocks[key];
    col.section(label, value, levels);
    if (key === "projects" && d.works)
      await printWorks(
        d,
        pdf,
        main,
        mainX,
        grid ? gridWidth : mainW,
        H,
        strong,
        accent,
      );
  }
  if (!d.works && (portfolio || m.category === "Portfólio Visual")) {
    const width = grid ? (gridWidth - 12) / 2 : (mainW - 12) / 2;
    for (let j = 0; j < (d.gallery || []).length; j += 2) {
      const space = H - 35 - main.y;
      const imageHeight = space >= 80 ? Math.min(132, space - 10) : 132;
      let pp = main.room(imageHeight + 10);
      for (let n = 0; n < 2 && d.gallery[j + n]; n++) {
        const img = await pdf.embedJpg(d.gallery[j + n]),
          r = Math.min(width / img.width, imageHeight / img.height);
        pp.drawImage(img, {
          x: mainX + n * (width + 12),
          y: H - main.y - img.height * r,
          width: img.width * r,
          height: img.height * r,
        });
      }
      main.y += imageHeight + 10;
    }
  }
  return pdf.save();
}
