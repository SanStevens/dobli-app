import { prepareEditions } from "./catalog";
import { editions } from "./cloud";
import { ask } from "./feedback";

const key = "dobli.catalog.v1";
let stored = [],
  busy = false;
export async function readNew(after = 0) {
  const all = [];
  let batch;
  do {
    batch = await editions(after);
    for (const x of batch) {
      if (!Number.isSafeInteger(x.edition) || x.edition <= after)
        throw Error("order");
      after = x.edition;
      all.push(x);
    }
  } while (batch.length === 100);
  return all;
}
export function loadCatalog() {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    prepareEditions(data)();
    stored = data;
  } catch {
    /* Keep the bundled catalog available offline. */
  }
}
export async function updateCatalog(notice) {
  if (busy) return;
  busy = true;
  try {
    const rows = await readNew(stored.at(-1)?.edition);
    if (!rows.length) return notice("Seus modelos estão atualizados.");
    const apply = prepareEditions(rows);
    if (
      !(await ask(
        "Atualizar modelos?",
        "<p>Novas versões disponíveis · " +
          rows.length +
          ". Os documentos salvos mantêm o visual escolhido.</p>",
        "Instalar modelos",
      ))
    )
      return;
    const data = [...stored, ...rows];
    if (
      (JSON.parse(localStorage.getItem(key) || "[]").at(-1)?.edition || 0) >
      (data.at(-1)?.edition || 0)
    )
      throw Error("reload");
    localStorage.setItem(key, JSON.stringify(data));
    apply();
    stored = data;
    notice("Modelos atualizados neste aparelho.");
  } catch {
    notice("Não consegui atualizar. Seus modelos continuam disponíveis.");
  } finally {
    busy = false;
  }
}
