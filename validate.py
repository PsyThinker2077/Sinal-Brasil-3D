"""Verifica o recorte SMP usado pelo mapa e pelo MCP."""
import json
from datetime import date
from pathlib import Path

raw = Path("docs/data.js").read_text(encoding="utf-8")
if not raw.startswith("const dataset=") or not raw.endswith(";"):
    raise ValueError("Formato incompatível com o MCP")
data = json.loads(raw[14:-1])
date.fromisoformat(data["date"])
seen = set()
points = set()
for lon, lat, carrier, station, bands in data["sites"]:
    key = (lon, lat, carrier, station)
    if key in seen or not (-49 < lon < -47 and -11 < lat < -9):
        raise ValueError(key)
    if not carrier or not station or not bands:
        raise ValueError(key)
    for generation, mhz in bands:
        if not generation or not 0 < float(mhz.replace(",", ".")) < float("inf"):
            raise ValueError(key)
    seen.add(key)
    points.add((lon, lat))
if not seen:
    raise ValueError("Recorte vazio")
print(len(seen), "registros em", len(points), "coordenadas")
