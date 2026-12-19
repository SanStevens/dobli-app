import * as lib from "./library";
import { design, models, themes } from "./catalog";
export const editorSteps = [
  "choose",
  "linkedin",
  "import",
  "write",
  "tap",
  "suggest",
  "edit",
  "profile",
  "details",
  "pictures",
  "social",
  "models",
  "export",
  "publish",
];

export function createEditor(ordered, clearCache) {
  const editor = {
    data: { gallery: [] },
    step: "start",
    history: [],
    portfolio: false,
    raw: "",
    proposal: "",
    picked: [],
    model: 0,
    theme: 0,
    filter: "",
    subfilter: "",
    pdfView: false,
    imported: "",
    chosen: false,
    label: "",
    current: "",
    lastImages: [],
    pinned: null,
    beforeEdit: null,
    versions: [],
    previousDesign: null,
    hidden: [],
    fileBytes: null,
    deleteToken: "",
    link: "",
    published: "",
  };
  // Keep the opened edition when comparing alternatives in this session.
  let openedDesign = null;
  const selected = () => {
    const latest = design(
      editor.portfolio,
      editor.portfolio ? editor.theme : editor.model,
    );
    return openedDesign?.key === latest.key ? openedDesign : latest;
  };
  function visibleData() {
    const data = {
      ...editor.data,
      education: [
        editor.data.education,
        editor.data.courses,
        editor.data.certificates,
      ]
        .filter(Boolean)
        .join("\n"),
    };
    delete data.courses;
    delete data.certificates;
    if (editor.portfolio)
      for (const k of editor.hidden) {
        if (k === "gallery") data.gallery = [];
        else delete data[k];
      }
    return data;
  }
  function checkpoint() {
    if (!editorSteps.includes(editor.step)) return;
    const { gallery, photo, ...fields } = editor.data;
    if (
      !editor.current &&
      !editor.raw &&
      !editor.imported &&
      !editor.picked.length &&
      !photo &&
      !gallery.length &&
      !Object.values(fields).some(Boolean)
    )
      return;
    editor.current ||= lib.uid();
    const list = [photo, ...gallery];
    const changed =
      list.length !== editor.lastImages.length ||
      list.some((x, i) => x !== editor.lastImages[i]);
    editor.lastImages = list;
    const style = selected();
    if (!editor.pinned || editor.pinned.key !== style.key) {
      if (editor.chosen && editor.pinned) editor.previousDesign = editor.pinned;
      editor.pinned = style;
    }
    if (
      editor.beforeEdit &&
      (editor.raw !== editor.beforeEdit.raw ||
        editor.proposal !== editor.beforeEdit.proposal ||
        style.key !== editor.beforeEdit.pinned.key ||
        JSON.stringify(fields) !== JSON.stringify(editor.beforeEdit.fields))
    ) {
      editor.versions = [editor.beforeEdit, ...editor.versions].slice(0, 3);
      editor.beforeEdit = null;
    }
    const data = {
      id: editor.current,
      hidden: editor.hidden,
      versions: editor.versions,
      label: editor.label,
      portfolio: editor.portfolio,
      fields,
      raw: editor.raw,
      proposal: editor.proposal,
      imported: editor.imported,
      picked: [...editor.picked],
      step: editor.step,
      history: editor.history.filter((s) => editorSteps.includes(s)),
      model: editor.model,
      theme: editor.theme,
      filter: editor.filter,
      subfilter: editor.subfilter,
      pdfView: editor.pdfView,
      chosen: editor.chosen,
      pinned: editor.pinned,
      hasImages: !!(photo || gallery.length),
    };
    return lib.keep(
      data,
      changed ? { photo, gallery: [...gallery] } : undefined,
    );
  }
  function activate(x = {}, media = { gallery: [] }) {
    editor.current = x.id || "";
    editor.hidden = x.hidden || [];
    editor.previousDesign = null;
    editor.versions = x.versions || [];
    editor.beforeEdit = x.id
      ? {
          fields: x.fields,
          raw: x.raw,
          proposal: x.proposal,
          model: x.model,
          theme: x.theme,
          chosen: x.chosen,
          pinned: x.pinned,
          updated: x.updated,
          step: x.step,
          hidden: x.hidden || [],
        }
      : null;
    editor.label = x.label || "";
    editor.data = { ...x.fields, ...media };
    editor.lastImages = [editor.data.photo, ...editor.data.gallery];
    editor.raw = x.raw || "";
    editor.proposal = x.proposal || "";
    editor.imported = x.imported || "";
    editor.picked = x.picked || [];
    editor.model = x.model ?? 0;
    editor.theme = x.theme ?? 0;
    editor.filter = x.filter || "";
    editor.subfilter = x.subfilter || "";
    openedDesign = editor.pinned = x.pinned;
    editor.chosen = !!x.chosen;
    editor.pdfView = !!x.pdfView;
    if (
      !models[editor.model] ||
      !ordered().some((m) => m.id === editor.model)
    ) {
      editor.filter = editor.subfilter = "";
      editor.model = models[editor.model] ? editor.model : 0;
    }
    if (!themes[editor.theme]) editor.theme = 0;
    clearCache();
    editor.fileBytes = null;
    editor.link = editor.deleteToken = editor.published = "";
    editor.history = ["home", ...(x.history || [])];
    editor.step = x.step || "choose";
  }

  return { editor, selected, checkpoint, activate, visibleData };
}
