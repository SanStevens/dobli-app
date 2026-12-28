import { validGoal } from "./guidance.mjs";
import { publicAddress } from "./links";
import { publicWorks } from "./works.mjs";
import * as lib from "./library";
import { design } from "./catalog";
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
    data: { gallery: [], typeset: "v1" },
    step: "start",
    history: [],
    portfolio: false,
    raw: "",
    proposal: "",
    goal: "",
    picked: [],
    activityArea: "",
    model: 0,
    theme: 0,
    filter: "",
    subfilter: "",
    pdfView: false,
    imported: "",
    readingInfo: null,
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
    publicPlan: null,
    deleteToken: "",
    link: "",
    published: "",
    outdated: false,
  };
  // Keep the opened edition when comparing alternatives in this session.
  let openedDesign = null;
  const editionFor = (portfolio, id) => {
    const latest = design(portfolio, id);
    return openedDesign?.key === latest.key ? openedDesign : latest;
  };
  const selected = () =>
    editionFor(
      editor.portfolio,
      editor.portfolio ? editor.theme : editor.model,
    );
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
    delete data.records;
    delete data.courses;
    delete data.certificates;
    publicWorks(data, editor.portfolio ? editor.hidden : []);
    if (editor.portfolio)
      for (const k of editor.hidden) {
        if (k === "gallery") data.gallery = [];
        else delete data[k];
      }
    return data;
  }
  let archives = {},
    initialImages,
    undo = [],
    redo = [],
    last = null,
    group = "",
    at = 0;
  const snapshot = () => ({
    data: { ...editor.data, gallery: [...editor.data.gallery] },
    raw: editor.raw,
    proposal: editor.proposal,
    imported: editor.imported,
    readingInfo: editor.readingInfo,
    picked: [...editor.picked],
    activityArea: editor.activityArea,
    goal: editor.goal,
    areaFromRole: editor.areaFromRole,
    model: editor.model,
    theme: editor.theme,
    chosen: editor.chosen,
    filter: editor.filter,
    subfilter: editor.subfilter,
    custom: editor.custom,
    hidden: editor.hidden,
    pinned: editor.pinned,
    step: editor.step,
    history: [...editor.history],
  });
  function same(a, b) {
    const { data: x, step: xs, history: xh, pinned: xp, ...u } = a;
    const { data: y, step: ys, history: yh, pinned: yp, ...v } = b;
    return (
      JSON.stringify(u) === JSON.stringify(v) &&
      Object.keys({ ...x, ...y }).every((k) =>
        k === "gallery"
          ? x.gallery.length === y.gallery.length &&
            x.gallery.every((img, i) => img === y.gallery[i])
          : x[k] === y[k],
      )
    );
  }
  function travel(back) {
    const from = back ? undo : redo,
      to = back ? redo : undo;
    if (!from.length) return;
    to.push(snapshot());
    const previous = from.pop();
    Object.assign(editor, previous, { fileBytes: null, previousDesign: null });
    if (editor.step === "export" || editor.step === "publish")
      editor.step = "models";
    last = snapshot();
    group = "";
    clearCache();
  }
  const canTravel = () => [undo.length > 0, redo.length > 0];
  function checkpoint(field = "") {
    if (!editorSteps.includes(editor.step)) return;
    const { gallery, photo, ...fields } = editor.data;
    if (
      !editor.current &&
      !editor.raw &&
      !editor.imported &&
      !editor.importJob &&
      !editor.picked.length &&
      !photo &&
      !gallery.length &&
      !Object.entries(fields).some(([k, v]) => k !== "typeset" && v)
    ) {
      last = snapshot();
      return;
    }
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
    // Never carry an external address over to a changed document or a copy.
    if (editor.link && !editor.deleteToken) {
      const saved = lib.find(editor.current);
      if (
        changed ||
        !saved ||
        saved.pinned?.key !== style.key ||
        saved.pinned?.version !== style.version ||
        JSON.stringify(saved.fields) !== JSON.stringify(fields) ||
        JSON.stringify(saved.custom) !== JSON.stringify(editor.custom) ||
        JSON.stringify(saved.hidden) !== JSON.stringify(editor.hidden)
      )
        editor.link = "";
    }
    const next = snapshot();
    if (last && !same(next, last)) {
      if (!field || field !== group || Date.now() - at > 800)
        undo = [...undo, last].slice(-30);
      redo = [];
      group = field;
      at = Date.now();
    }
    last = next;
    let archived = false;
    if (
      editor.beforeEdit &&
      (editor.raw !== editor.beforeEdit.raw ||
        editor.proposal !== editor.beforeEdit.proposal ||
        changed ||
        style.key !== editor.beforeEdit.pinned?.key ||
        editor.imported !== editor.beforeEdit.imported ||
        JSON.stringify(editor.hidden) !==
          JSON.stringify(editor.beforeEdit.hidden) ||
        JSON.stringify(editor.custom) !==
          JSON.stringify(editor.beforeEdit.custom) ||
        JSON.stringify(fields) !== JSON.stringify(editor.beforeEdit.fields))
    ) {
      const mediaId = lib.uid();
      editor.versions = [
        { ...editor.beforeEdit, mediaId },
        ...editor.versions,
      ].slice(0, 3);
      archives = { ...archives, [mediaId]: initialImages };
      for (const key of Object.keys(archives))
        if (!editor.versions.some((x) => x.mediaId === key))
          delete archives[key];
      archived = true;
      editor.beforeEdit = null;
    }
    const data = {
      id: editor.current,
      ...(editor.publicPlan ? { publicPlan: editor.publicPlan } : {}),
      ...(editor.link && !editor.deleteToken
        ? { externalAddress: editor.link }
        : {}),
      hidden: editor.hidden,
      versions: editor.versions,
      custom: editor.custom,
      label: editor.label,
      portfolio: editor.portfolio,
      fields,
      raw: editor.raw,
      proposal: editor.proposal,
      imported: editor.imported,
      readingInfo: editor.readingInfo,
      importJob: editor.importJob,
      picked: [...editor.picked],
      activityArea: editor.activityArea,
      goal: editor.goal,
      areaFromRole: editor.areaFromRole,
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
      changed || archived
        ? { photo, gallery: [...gallery], archives }
        : undefined,
    );
  }
  function activate(x = {}, media = { gallery: [] }) {
    undo = [];
    redo = [];
    last = null;
    group = "";
    archives = media.archives || {};
    initialImages = { photo: media.photo, gallery: [...media.gallery] };
    editor.custom = x.custom || {};
    editor.current = x.id || "";
    editor.publicPlan = x.publicPlan || null;
    editor.publicationStatus = null;
    editor.hidden = x.hidden || [];
    editor.previousDesign = null;
    editor.versions = x.versions || [];
    editor.beforeEdit = x.id
      ? {
          fields: x.fields,
          custom: editor.custom,
          imported: x.imported || "",
          goal: validGoal(x.goal),
          picked: x.picked || [],
          activityArea: x.activityArea || "",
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
    editor.data = {
      ...(!x.id && !x.fields ? { typeset: "v1" } : {}),
      ...x.fields,
      photo: media.photo,
      gallery: [...media.gallery],
    };
    editor.lastImages = [editor.data.photo, ...editor.data.gallery];
    editor.raw = x.raw || "";
    editor.proposal = x.proposal || "";
    editor.imported = x.imported || "";
    editor.readingInfo = x.readingInfo || null;
    editor.importJob = x.importJob || null;
    editor.goal = validGoal(x.goal);
    editor.picked = x.picked || [];
    editor.activityArea =
      typeof x.activityArea === "string" ? x.activityArea : "";
    editor.areaFromRole = !!x.areaFromRole;
    editor.model = x.model ?? 0;
    editor.theme = x.theme ?? 0;
    editor.filter = x.filter || "";
    editor.subfilter = x.subfilter || "";
    openedDesign = editor.pinned = x.pinned;
    editor.chosen = !!x.chosen;
    editor.pdfView = !!x.pdfView;
    if (
      !design(false, editor.model) ||
      !ordered().some((m) => m.id === editor.model)
    ) {
      editor.filter = editor.subfilter = "";
      editor.model = design(false, editor.model) ? editor.model : 0;
    }
    if (!design(true, editor.theme)) editor.theme = 0;
    clearCache();
    editor.fileBytes = null;
    editor.outdated = false;
    editor.deleteToken = editor.published = "";
    editor.link =
      x.id && typeof x.externalAddress === "string"
        ? publicAddress(x.externalAddress)
        : "";
    editor.history = ["home", ...(x.history || [])];
    editor.step = x.step || "choose";
  }

  return {
    editor,
    selected,
    editionFor,
    checkpoint,
    activate,
    visibleData,
    travel,
    canTravel,
  };
}
