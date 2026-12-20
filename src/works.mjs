// Only indices are stored in the document. Media lives in the existing photo store.
// An absent workGroups means a classic gallery. An empty list means all photos private.
export function readWorks(value, count) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 12) return [];
  const used = new Set(),
    groups = [];
  for (const g of value) {
    if (
      !g ||
      typeof g.title !== "string" ||
      !g.title.trim() ||
      g.title.length > 100 ||
      typeof g.description !== "string" ||
      g.description.length > 1200 ||
      !Array.isArray(g.photos) ||
      !g.photos.length ||
      g.photos.length > count
    )
      return [];
    for (const i of g.photos) {
      if (!Number.isInteger(i) || i < 0 || i >= count || used.has(i)) return [];
      used.add(i);
    }
    groups.push({
      title: g.title,
      description: g.description,
      photos: [...g.photos],
      compare: g.compare === true && g.photos.length >= 2,
      show: g.show === true,
    });
  }
  return groups;
}
export function selectWorks(source, chosen) {
  const gallery = [],
    workGroups = [];
  for (const [index, g] of (
    readWorks(source.workGroups, source.gallery.length) || []
  ).entries()) {
    if (!chosen.includes(index)) continue;
    workGroups.push({
      ...g,
      show: true,
      photos: g.photos.map((i) => gallery.push(source.gallery[i]) - 1),
    });
  }
  return { gallery, workGroups };
}
export function removeWorkPhoto(data, index) {
  if (!data.gallery[index]) return;
  if (data.workGroups) {
    if (data.workGroups.some((g) => g.photos.includes(index))) return false;
    data.workGroups = data.workGroups.map((g) => ({
      ...g,
      photos: g.photos.map((i) => (i > index ? i - 1 : i)),
    }));
  }
  data.gallery = data.gallery.filter((_, i) => i !== index);
  return true;
}
// Project text and photos pass the same filter for thumbnails, live views, HTML and PDF.
export function publicWorks(data, hidden) {
  if (data.workGroups === undefined) return data;
  const groups = readWorks(data.workGroups, data.gallery.length);
  delete data.workGroups;
  const originals = data.gallery;
  data.gallery = [];
  if (hidden.includes("projects")) return data;
  const works = [];
  for (const g of groups) {
    if (!g.show) continue;
    const photos = hidden.includes("gallery")
      ? []
      : g.photos.map((i) => originals[i]);
    works.push({
      title: g.title,
      description: g.description,
      count: photos.length,
      compare: g.compare && photos.length > 1,
    });
    data.gallery.push(...photos);
  }
  if (works.length) data.works = works;
  return data;
}
export function moveItem(list, from, to) {
  const next = list.slice();
  if (from >= 0 && from < list.length && to >= 0 && to < list.length)
    [next[from], next[to]] = [next[to], next[from]];
  return next;
}
