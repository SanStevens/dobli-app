// IDs are stable in saved formatting. Original inks retain their v1 values.
const groups = [
  [
    "Corporativa",
    [
      ["navy", "Marinho", "203955"],
      ["petrol", "Petróleo", "13485C"],
      ["slate", "Grafite", "253242"],
      ["steel", "Aço", "465C73"],
      ["denim", "Jeans", "34548B"],
      ["cobalt", "Cobalto", "2348A0"],
    ],
  ],
  [
    "Natural",
    [
      ["forest", "Floresta", "285648"],
      ["olive", "Oliva", "525E34"],
      ["moss", "Musgo", "35633A"],
      ["mint", "Eucalipto", "18726a"],
      ["green", "Verde", "0B7A4E"],
      ["pine", "Pinheiro", "11493B"],
    ],
  ],
  [
    "Sofisticada",
    [
      ["wine", "Vinho", "82283d"],
      ["plum", "Ameixa", "604680"],
      ["coffee", "Café", "58372E"],
      ["bordeaux", "Bordô", "5E2137"],
      ["fig", "Figo", "683855"],
      ["cedar", "Cedro", "71483C"],
    ],
  ],
  [
    "Criativa",
    [
      ["coral", "Coral", "B53F32"],
      ["peach", "Terracota", "994c40"],
      ["berry", "Framboesa", "982653"],
      ["lavender", "Lavanda", "735093"],
      ["clay", "Argila", "a4432a"],
      ["rose", "Rosa antigo", "924661"],
    ],
  ],
  [
    "Minimalista",
    [
      ["black", "Preto", "151515"],
      ["charcoal", "Carvão", "343339"],
      ["grey", "Cinza", "535A60"],
      ["sand", "Pedra", "655648"],
      ["ink", "Tinta", "12211B"],
      ["smoke", "Fumaça", "424C56"],
    ],
  ],
  [
    "Contemporânea",
    [
      ["ocean", "Oceano", "175b88"],
      ["sea", "Turquesa", "136762"],
      ["emerald", "Esmeralda", "00644E"],
      ["indigo", "Índigo", "393C89"],
      ["azure", "Azul profundo", "00678B"],
      ["iris", "Íris", "544D9C"],
    ],
  ],
];
export const colorGroups = groups.map(([name, tones]) => ({
  name,
  keys: tones.map(([id]) => id),
}));
const rgb = (hex) => hex.match(/../g).map((s) => parseInt(s, 16));
export function contrast(a, b) {
  const lum = (h) =>
    rgb(h).reduce((v, n, i) => {
      const x = n / 255;
      return (
        v +
        [0.2126, 0.7152, 0.0722][i] *
          (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
      );
    }, 0.05);
  const r = lum(a) / lum(b);
  return Math.max(r, 1 / r);
}
function mix(a, b, t) {
  const right = rgb(b);
  return rgb(a)
    .map((v, i) =>
      Math.round(v * (1 - t) + right[i] * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
}
export const schemes = Object.fromEntries(
  groups.flatMap(([group, tones]) =>
    tones.map(([id, name, accent]) => {
      const paper = mix(
        accent,
        group === "Sofisticada" ? "FFF8EC" : "FFFFFF",
        0.91,
      );
      return [
        id,
        {
          name,
          group,
          accent,
          paper,
          ink: mix(accent, "12171A", 0.75),
          heading: mix(accent, "10151A", 0.17),
          line: mix(accent, "FFFFFF", 0.38),
          secondary: mix(accent, "FFFFFF", 0.75),
        },
      ];
    }),
  ),
);
export const layouts = {
  classic: "Clássico de coluna única",
  executive: "Executivo horizontal",
  left: "Coluna à esquerda",
  right: "Coluna à direita",
  asym: "Divisão assimétrica",
  timeline: "Linha do tempo",
  editorial: "Editorial",
  minimal: "Minimalista",
  grid: "Modular",
  portrait: "Foto em destaque",
  academic: "Acadêmico",
  ats: "Leitura linear para ATS",
};
// Ordered by relevance. A design can serve several occupations.
export const preferences = {
  Tecnologia: ["grid", "minimal", "ats", "left", "right", "asym"],
  Beleza: ["portrait", "editorial", "asym", "right", "grid"],
  Saúde: ["classic", "ats", "minimal", "academic", "right"],
  "Comércio e Vendas": ["executive", "right", "portrait", "timeline", "left"],
  "Criativo e Design": ["asym", "grid", "portrait", "editorial", "minimal"],
  Serviços: ["classic", "left", "timeline", "portrait", "ats"],
  Estudante: ["academic", "timeline", "classic", "minimal", "ats"],
  Administração: ["executive", "left", "classic", "ats", "right"],
  "Finanças e Contabilidade": [
    "minimal",
    "executive",
    "ats",
    "classic",
    "left",
  ],
  "Pesquisa e Marketing": [
    "editorial",
    "grid",
    "asym",
    "executive",
    "portrait",
  ],
  "Logística e Produção": ["timeline", "left", "ats", "grid", "classic"],
  Educação: ["academic", "classic", "editorial", "timeline", "right"],
  "Engenharia e Construção": ["grid", "ats", "right", "minimal", "timeline"],
  Alimentação: ["portrait", "right", "classic", "asym", "left"],
  Direito: ["editorial", "executive", "classic", "minimal", "academic"],
};
export function structureKey(m) {
  return [
    m.side ? Math.sign(m.side) : 0,
    m.head,
    m.style,
    m.detail || "",
    m.face || "",
    m.gridShare || "",
    m.order?.join(","),
  ].join("/");
}

// Re-rank a short window, never read a PDF or unmarshal the full catalogue.
// Respect the initial favourite, then vary direction, family and palette.
export function varied(ranked, limit = 3) {
  const queue = ranked.slice(
    0,
    limit === 3 ? ranked.length : Math.max(48, limit),
  );
  const result = [];
  while (queue.length && result.length < limit) {
    const recent = result.slice(-2);
    let best = 0,
      top = -Infinity;
    for (const [i, item] of queue.entries()) {
      const a = item.card;
      let value = item.rank;
      for (const { card: b } of recent) {
        if (a.layoutGroup && a.layoutGroup === b.layoutGroup)
          value -= limit === 3 ? 100 : 22;
        if (a.color === b.color) value -= limit === 3 ? 100 : 20;
        else if (schemes[a.color]?.group === schemes[b.color]?.group)
          value -= 5;
        if (Math.sign(a.side) === Math.sign(b.side)) value -= 4;
        if (a.head === b.head) value -= 2;
        if (a.style === b.style) value -= 2;
      }
      if (value > top) {
        best = i;
        top = value;
      }
    }
    result.push(queue.splice(best, 1)[0]);
  }
  return result;
}
export function affinity(card, area) {
  const groups = preferences[area] || [];
  const i = groups.indexOf(card.layoutGroup);
  return i < 0 ? 0 : groups.length - i;
}
