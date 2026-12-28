import {
  schemes,
  layouts,
  preferences,
  contrast,
  structureKey,
} from "./src/cv-design.mjs";
// Fixed descriptors for edition 2. Each row specifies ID, ink, header,
// section treatment, column width (negative = right) and optional motif.
const sets = {
  classic: [
    [75, "charcoal", "center", "rule", 0, "compass"],
    [3, "denim", "frame", "dot"],
    [11, "ink", "center", "rule", 0, "underline"],
    [14, "coffee", "center", "line", 0, "compass"],
    [17, "coral", "center", "bar"],
    [40, "pine", "plain", "line", 0, "warm"],
    [51, "navy", "frame", "rule"],
    [62, "iris", "row", "line", 0, "underline"],
    [76, "forest", "plain", "line", 0, "rim"],
    [99, "clay", "plain", "stripe", 0, "plate"],
  ],
  executive: [
    [83, "clay", "solid", "rule", 31, "ribbon"],
    [1, "petrol", "banner", "rule", -30],
    [10, "berry", "row", "tag"],
    [21, "bordeaux", "box", "dots", 35],
    [42, "azure", "banner", "tag", -31],
    [59, "steel", "banner", "bar"],
    [65, "cobalt", "row", "rule", 0, "underline"],
    [73, "wine", "row", "stripe"],
    [87, "indigo", "banner", "rule", 0, "right"],
    [101, "pine", "banner", "dot", 32, "right"],
  ],
  left: [
    [0, "sea", "wave", "line", 34],
    [5, "azure", "solid", "dots", 34],
    [13, "steel", "pale", "rule", 33],
    [25, "moss", "solid", "dot", 35],
    [29, "slate", "solid", "rule", 34],
    [31, "plum", "rail", "tag", 34],
    [34, "olive", "pale", "rule", 30, "spine"],
    [49, "smoke", "rail", "rule", 28],
    [64, "emerald", "row", "line", 32],
    [79, "ocean", "solid", "dot", 30, "steps"],
    [1000002, "ocean", "solid", "rule", 32, "spine"],
  ],
  right: [
    [15, "navy", "solid", "rule", -36],
    [23, "moss", "row", "line", -33],
    [32, "indigo", "corner", "dot", -37],
    [50, "rose", "solid", "line", -34],
    [54, "plum", "pale", "rule", -34],
    [57, "forest", "rail", "rule", -32],
    [63, "lavender", "frame", "rule", -30],
    [71, "petrol", "row", "rule", -34],
    [81, "cedar", "split", "bar", -32, "bands"],
    [94, "iris", "solid", "bar", -35, "bands"],
    [103, "berry", "pale", "tag", -34, "ribbon"],
    [1000001, "peach", "pale", "tag", -34, "round"],
  ],
  asym: [
    [19, "charcoal", "solid", "rule", 26, "bands"],
    [24, "ocean", "angle", "dot", 38],
    [27, "sea", "pale", "dot", -41],
    [28, "indigo", "split", "bar", 36],
    [39, "cobalt", "angle", "stripe", 35],
    [45, "fig", "solid", "dot", 44, "spine"],
    [47, "black", "split", "dot", -40],
    [55, "smoke", "split", "rule", 39],
    [68, "wine", "split", "bar", -44],
    [69, "lavender", "angle", "tag", 36],
    [98, "green", "pale", "time", 39, "curve"],
  ],
  timeline: [
    [6, "plum", "solid", "time", 30],
    [7, "azure", "row", "time"],
    [16, "cedar", "seal", "time"],
    [20, "wine", "end", "time"],
    [38, "sea", "center", "time"],
    [56, "cobalt", "row", "time", -34],
    [58, "emerald", "solid", "time", -33],
    [77, "green", "solid", "time", 34, "spine"],
    [78, "fig", "solid", "time", -33, "silver"],
    [91, "berry", "end", "time", 0, "round"],
    [95, "peach", "plain", "time", 0, "warm"],
    [1000000, "green", "plain", "time", 0, "splitline"],
  ],
  editorial: [
    [2, "slate", "rail", "line", 32],
    [8, "fig", "mono", "label"],
    [12, "indigo", "mono", "rule"],
    [22, "rose", "center", "stripe"],
    [30, "wine", "solid", "rule", 36],
    [41, "cedar", "row", "bar"],
    [72, "coffee", "row", "rule", -34],
    [97, "lavender", "pale", "time", 34, "ribbon"],
    [104, "bordeaux", "end", "stripe", 0, "facets"],
  ],
  minimal: [
    [88, "fig", "plain", "dots", 0, "splitline"],
    [26, "ink", "row", "line", 0, "cap"],
    [85, "slate", "end", "stripe", 0, "cap"],
    [90, "olive", "plain", "dot", 0, "marker"],
    [107, "steel", "end", "rule", 0, "foot"],
    [108, "smoke", "plain", "label", 0, "silver"],
  ],
  grid: [
    [9, "petrol", "center", "grid"],
    [35, "clay", "box", "grid"],
    [46, "cobalt", "banner", "grid"],
    [48, "iris", "banner", "grid", 0, "splitline"],
    [60, "plum", "end", "grid"],
    [66, "ocean", "end", "grid", 0, "compass"],
    [70, "green", "row", "grid", 0, "ledge"],
    [82, "indigo", "plain", "grid", 0, "ledge"],
    [86, "navy", "end", "grid", 0, "underline"],
    [92, "petrol", "row", "grid", 0, "cap"],
    [105, "rose", "center", "grid", 0, "rim"],
  ],
  portrait: [
    [4, "plum", "window", "bar", 34],
    [36, "ocean", "window", "time", 39],
    [44, "bordeaux", "solid", "dots", 36, "rim"],
    [52, "coral", "solid", "dots", -37],
    [61, "moss", "solid", "line", 36],
    [80, "olive", "solid", "rule", 35, "inset"],
    [93, "rose", "solid", "dots", 32, "rings"],
    [100, "emerald", "solid", "line", -35, "rings"],
    [102, "fig", "end", "bar", 0, "marker"],
  ],
  academic: [
    [43, "coffee", "plain", "label", 0, "underline"],
    [53, "olive", "pale", "line", 33],
    [74, "ocean", "center", "label"],
    [89, "clay", "row", "bar", 0, "coral"],
    [96, "sand", "plain", "dots", 0, "facets"],
  ],
  ats: [
    [18, "grey", "row", "rule"],
    [37, "sand", "center", "line"],
    [67, "black", "plain", "line"],
    [33, "steel", "row", "line"],
    [84, "mint", "plain", "rule"],
    [106, "forest", "center", "rule"],
    [109, "charcoal", "plain", "rule", 0, "compact"],
  ],
};
const reading = {
  academic: ["education", "projects", "bio", "experience"],
  editorial: ["bio", "projects", "experience", "education"],
  portrait: ["bio", "projects", "education", "experience"],
  timeline: ["experience", "education", "bio", "projects"],
  grid: ["bio", "experience", "projects", "education"],
};
// The same hierarchy must remain recognisable without a photo or accent colour.
const refinements = {
  9: { gridShare: 62 },
  35: { gridShare: 55 },
  46: { gridShare: 58 },
  60: { gridShare: 54 },
  66: { gridShare: 65, order: ["experience", "projects", "education", "bio"] },
  70: { gridShare: 60 },
  82: { gridShare: 56, order: ["bio", "education", "experience", "projects"] },
  86: { gridShare: 64 },
  92: { gridShare: 53 },
  105: { gridShare: 57, head: "seal" },
  76: { head: "box", style: "tag" },
  33: {
    order: [
      "contact",
      "bio",
      "skills",
      "experience",
      "projects",
      "education",
      "languages",
    ],
    size: 11,
  },
  84: {
    order: [
      "contact",
      "experience",
      "education",
      "skills",
      "languages",
      "projects",
      "bio",
    ],
    size: 10.5,
  },
  106: {
    order: [
      "contact",
      "bio",
      "education",
      "projects",
      "skills",
      "experience",
      "languages",
    ],
    face: "lora",
  },
  109: {
    order: [
      "contact",
      "skills",
      "bio",
      "experience",
      "education",
      "projects",
      "languages",
    ],
    size: 11,
  },
};
export function newEditions(entries) {
  const base = new Map(
    entries
      .filter((x) => x.version === 1)
      .map((x) => [x.id, JSON.parse(x.raw)]),
  );
  const rows = [];
  const build = (layoutGroup, [id, color, head, style, side = 0, detail]) => {
    const old = base.get(id);
    if (!old) throw Error("Modelo ausente " + id);
    const areas = Object.keys(preferences).filter(
      (area) =>
        preferences[area].includes(layoutGroup) || old.areas?.includes(area),
    );
    const face =
      ["academic", "editorial"].includes(layoutGroup) ||
      (old.category === "Elegante" && ![2, 44].includes(id))
        ? "lora"
        : "inter";
    const order =
      old.category === "Primeiro Emprego"
        ? ["bio", "education", "projects", "experience"]
        : reading[layoutGroup];
    const photo =
      layoutGroup === "ats" ? "none" : head === "mono" ? "initials" : old.photo;
    rows.push({
      ...old,
      version: 2,
      layoutGroup,
      color,
      head,
      style,
      side,
      detail,
      face,
      areas,
      order,
      photo,
      ...refinements[id],
    });
  };
  for (const [group, items] of Object.entries(sets))
    for (const row of items) build(group, row);

  return rows.sort((a, b) => a.id - b.id);
}
export function validateDesigns(rows) {
  const seen = new Map(),
    count = new Map(),
    byCategory = new Map();
  for (const [key, s] of Object.entries(schemes)) {
    for (const [a, b] of [
      [s.heading, s.paper],
      [s.ink, s.paper],
      [s.accent, "FFFFFF"],
      [s.ink, "FFFFFF"],
    ])
      if (contrast(a, b) < 4.5) throw Error("Contraste insuficiente " + key);
  }
  for (const m of rows) {
    const id = m.id + "@" + m.version;
    if (
      !Object.hasOwn(schemes, m.color) ||
      !Object.hasOwn(layouts, m.layoutGroup) ||
      !m.areas?.length ||
      m.areas.some((x) => !Object.hasOwn(preferences, x)) ||
      !Number.isFinite(m.side) ||
      !Number.isFinite(m.size) ||
      Math.abs(m.side) > 46 ||
      m.size < 9.5 ||
      m.size > 13
    )
      throw Error("Configuração inválida " + id);
    if (m.order) {
      const required = ["bio", "experience", "education", "projects"];
      if (m.order.length === 7) required.push("contact", "skills", "languages");
      if (
        m.order.length !== required.length ||
        !required.every((k) => m.order.includes(k))
      )
        throw Error("Ordem inválida " + id);
    }
    if (
      m.gridShare != null &&
      (!(m.gridShare >= 45 && m.gridShare <= 65) || m.style !== "grid")
    )
      throw Error("Grade inválida " + id);
    const signature = structureKey(m);
    if (seen.has(signature))
      throw Error("Estrutura repetida " + seen.get(signature) + " e " + id);
    seen.set(signature, id);
    const key = m.category + "/" + m.color;
    count.set(key, (count.get(key) || 0) + 1);
    byCategory.set(m.category, (byCategory.get(m.category) || 0) + 1);
  }
  for (const m of rows)
    if (
      count.get(m.category + "/" + m.color) >
      Math.max(1, Math.ceil(byCategory.get(m.category) / 10))
    )
      throw Error("Cor repetida em excesso " + m.category + " " + m.color);
}
