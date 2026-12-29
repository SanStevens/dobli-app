// Only preview builds can change the editor origin. Do not infer it from Host.
export const preview =
  typeof DOBLI_PREVIEW_HOST === "string" && !!DOBLI_PREVIEW_HOST;
export const editorOrigin =
  "https://" + (preview ? DOBLI_PREVIEW_HOST : "dobli.kavri.site");
