"""Produce a starter Atlanta build from completed geometry tiles in the regular builder cache.
Use only when the optional named-place/label downloads are unavailable. No new network calls.
Map data remains ODbL, see DATA-LICENSES.md.
"""
import json, glob, os, sys
from pathlib import Path
from build_city import build_map, build_land, build_places, write_city, LAYERS
from common import CACHE, WEB, Region, tiles
cache = Path(CACHE) / "atlanta"
region = Region(json.loads((cache / "boundary.json").read_text()))
w,s,e,n = region.bbox
box = (w-.03,s-.03,e+.03,n+.03)
required = {"roads","green","beaches","coastline","water"}
raw,coverage={},{}
for k, (_body,_out,size) in LAYERS.items():
    p = cache/"tiles"/k
    parts = list(tiles(box,size))
    actual = sorted(p.glob("*.json"))
    expected = len(parts)
    if k in required and len(actual) != expected:
        raise SystemExit(f"Missing geometry tiles for {k}: {len(actual)}/{expected}")
    seen={}
    for path in actual:
        for row in json.loads(path.read_text())["elements"]:
            seen[(row["type"],row["id"])]=row
    raw[k] = list(seen.values())
    coverage[k] = {"tiles":len(actual),"expected":expected,"items":len(seen)}
out=Path(WEB)/"cities"/"atlanta"
out.mkdir(parents=True,exist_ok=True)
# Incomplete label downloads are optional; only actual sourced labels are used.
build_map(region,raw,str(out))
build_land(region,raw,str(out))
airport=build_places(region,raw,str(out))
write_city(str(out),"atlanta","Atlanta, Georgia",region,airport,None,0)
(out/"coverage.json").write_text(json.dumps({"source":"OpenStreetMap","relation":119557,"coverage":coverage,"addressesIncluded":False,"notes":"Completed geometry layers; named places and labels may be incomplete. Run full city builder for remaining layers."},indent=2))
print("Atlanta starter map built; see coverage.json.")
