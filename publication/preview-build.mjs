export const host = process.env.DOBLI_PREVIEW_HOST || "";
if (
  host &&
  (!/^dobli-teste-[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(host) ||
    process.env.DOBLI_PUBLICATION_STAGE ||
    process.env.EXPO_PUBLIC_DOBLI_URL ||
    process.env.TEST_MODE)
)
  throw Error(
    "Use um endereço de teste separado, sem publicação ou automação.",
  );
export const previewDefine = { DOBLI_PREVIEW_HOST: JSON.stringify(host) };
