import {
  PDFDocument,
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
export const colors = {
  berry: "982653",
  navy: "203955",
  plum: "604680",
  slate: "253242",
  mint: "18726a",
  sea: "136762",
  ocean: "175b88",
  forest: "285648",
  peach: "994c40",
  wine: "82283d",
  sand: "655648",
  clay: "a4432a",
};
const color = (hex) =>
  rgb(...hex.match(/../g).map((v) => parseInt(v, 16) / 255));
const white = color("ffffff"),
  paper = color("eff3f4"),
  ink = color("1e2936");
const W = 595.28,
  H = 841.89;
export async function generate(d, m, portfolio = false) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(kit);
  const serif = m.category === "Elegante";
  const [normal, strong] = await Promise.all(
    (serif ? [lora, serifBold] : [inter, bold]).map((x) =>
      pdf.embedFont(x, { subset: true }),
    ),
  );
  const accent = color(colors[m.color]),
    side = (Math.abs(m.side) * W) / 100,
    left = m.side > 0;
  const dark = ["solid", "angle", "split", "window", "corner"].includes(m.head);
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
          color: color("0fa36b"),
        });
      if (["frame", "row", "window"].includes(m.head)) {
        rect(p, 0, 0, W, m.head === "frame" ? 18 : 6, accent);
        rect(p, 0, H - 10, W, 10, accent);
      }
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
  function column(x, w, y, fg = ink) {
    let i = 0;
    function room(h) {
      if (y + h > H - 35) {
        y = 37;
        i++;
      }
      return page(i);
    }
    function text(value, size = m.size, font = normal, c = fg, center = false) {
      const leading = size * (side || size > 14 ? 1.44 : 1.3);
      for (const line of wrap(value, font, size, w)) {
        const p = room(leading);
        p.drawText(line, {
          x: x + (center ? (w - font.widthOfTextAtSize(line, size)) / 2 : 0),
          y: H - y - size,
          size,
          font,
          color: c,
        });
        y += leading;
      }
    }
    function section(label, value, levels = false) {
      if (!value?.trim()) return;
      if (!side && ["label", "time"].includes(m.style)) {
        const labelWidth = 112;
        const headingLines = wrap(label, strong, 11, labelWidth - 8);
        let p = room(headingLines.length * 16 + 34);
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
        text(value);
        x -= labelWidth + 14;
        w += labelWidth + 14;
        if (oldI === i) y = Math.max(y, oldY + headingLines.length * 16);
        y += 5;
        return;
      }
      let heading = m.style === "tag" ? label.toUpperCase() : label;
      let style = m.style,
        box = ["bar", "tag", "stripe"].includes(style),
        offset = ["dot", "time"].includes(style) ? 14 : box ? 6 : 0;
      let fs = Math.min(12, w > 140 ? 12 : 10),
        lines = wrap(heading, strong, fs, w - offset - 4);
      let height = lines.length * fs * 1.32 + 8;
      const p = room(height + 49);
      y += side ? 10 : 4;
      const tint = fg === white ? white : accent;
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
      } else rect(p, x, y + height - 1, w, style === "label" ? 0.6 : 1, tint);
      for (const [j, line] of lines.entries())
        p.drawText(line, {
          x: x + offset,
          y: H - y - 4 - fs - j * fs * 1.32,
          font: strong,
          size: fs,
          color: box
            ? fg === white || style === "stripe"
              ? accent
              : white
            : tint,
        });
      y += height + (side ? 6 : 4);
      for (const entry of value.split("\n")) {
        const parts = levels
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
        } else text(entry);
        y += 3;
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
  const sz =
    portrait || monogram ? (inSide ? Math.min(side - 44, 118) : 76) : 0;
  const full = ["banner", "box"].includes(m.head);
  let hx = full ? 30 : mainX,
    hw = full ? W - 60 : mainW,
    hy = 34;
  const right = ["end", "row", "corner"].includes(m.head);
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
  let size = m.head === "center" ? 24 : 26;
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
  if (sz) {
    let py = 31;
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
  let title = column(hx, hw, hy);
  title.text(d.name, size, strong, inverse ? white : accent, center);
  title.text(d.role, 13, normal, inverse ? white : ink, center);
  let start = hh + (m.head === "window" ? 18 : 0);

  const grid = !side && m.style === "grid";
  const main = column(mainX, grid ? (mainW - 22) / 2 : mainW, start);
  const rightGrid = grid
    ? column(mainX + (mainW + 22) / 2, (mainW - 22) / 2, start)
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
  aux.section("Contato", contact);
  const skills = () => {
    aux.section("Habilidades", d.skills, true);
    aux.section("Idiomas", d.languages, true);
  };
  if (side || grid) skills();
  main.section("Perfil", d.bio);
  let first = m.category === "Primeiro Emprego";
  if (first) main.section("Formação e cursos", d.education);
  main.section("Experiência", d.experience);
  if (!first) main.section("Formação e cursos", d.education);
  if (!side && !grid) skills();
  main.section("Projetos", d.projects);
  if (portfolio || m.category === "Portfólio Visual") {
    const width = grid ? (mainW - 46) / 4 : (mainW - 12) / 2;
    for (let j = 0; j < (d.gallery || []).length; j += 2) {
      let pp = main.room(148);
      for (let n = 0; n < 2 && d.gallery[j + n]; n++) {
        const img = await pdf.embedJpg(d.gallery[j + n]),
          r = Math.min(width / img.width, 132 / img.height);
        pp.drawImage(img, {
          x: mainX + n * (width + 12),
          y: H - main.y - img.height * r,
          width: img.width * r,
          height: img.height * r,
        });
      }
      main.y += 148;
    }
  }
  return pdf.save();
}
