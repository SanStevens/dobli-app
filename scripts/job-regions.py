"""Regenerate the offline search index from Debian iso-codes. No runtime download."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
data = Path("/usr/share/iso-codes/json")
def read(key):
    return json.loads((data / f"iso_{key}.json").read_text())[key]

names = {r["alpha_2"]: r.get("common_name", r["name"]) for r in read("3166-1")}
regions = {code: {} for code in names}
for item in read("3166-2"):
    if item.get("parent"):
        continue
    country, key = item["code"].split("-")
    regions[country][key] = item["name"]

lines = ["// Derived from Debian iso-codes (LGPL-2.1+). See docs/iso-codes.txt and scripts/job-regions.py.",
         "export const regions = {"]
for cc in sorted(names):
    row = [names[cc], regions[cc]]
    lines.append("  "+cc+": "+json.dumps(row, ensure_ascii=False,separators=(",",":"))+",")
lines.append("};")
(root / "src/employment/regions.mjs").write_text("\n".join(lines)+"\n")
(root / "docs/iso-codes.txt").write_text(
    "Country and first-level subdivision names and codes derived from iso-codes.\n"
    "Selected and reformatted for offline lookup. See scripts/job-regions.py.\n\n"+
    Path("/usr/share/doc/iso-codes/copyright").read_text()+"\n"+
    Path("/usr/share/common-licenses/LGPL-2.1").read_text().rstrip()+"\n")
