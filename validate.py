"""Verifica o recorte SMP usado pelo mapa e pelo MCP."""
import json
from datetime import date
from pathlib import Path

for code, filename in [('1721000','data'),('1702109','1702109'),('1709500','1709500'),('1718204','1718204'),('1716109','1716109'),('1713205','1713205'),('1705508','1705508'),('1709302','1709302')]:
    raw = Path("docs",filename+".js").read_text(encoding="utf-8")
    if not raw.startswith("const dataset=") or not raw.endswith(";"):
        raise ValueError("Formato incompatível com o MCP")
    data = json.loads(raw[14:-1])
    date.fromisoformat(data["date"])
    seen = set()
    points = set()
    for lon, lat, carrier, station, bands in data["sites"]:
        key = (lon, lat, carrier, station)
        if key in seen or not (-51 < lon < -45 and -14 < lat < -5):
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
    print(code,len(seen), "registros em", len(points), "coordenadas")
