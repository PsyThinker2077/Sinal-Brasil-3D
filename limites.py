"""Confere o cadastro SMP com a malha municipal da API v3 do IBGE."""
from pathlib import Path
import json, sys, urllib.request

def inside(p,ring):
    x,y=p
    return sum((b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a
               for (a,b),(c,d) in zip(ring,ring[1:]))%2

def covers(p,g):
    polys=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    return any(inside(p,poly[0]) and not any(inside(p,r) for r in poly[1:]) for poly in polys)

limits={}
for code in ['1721000','1702109','1709500','1718204','1716109','1713205','1705508','1709302']:
    url=f'https://servicodados.ibge.gov.br/api/v3/malhas/municipios/{code}?formato=application/vnd.geo+json&qualidade=maxima'
    raw=(Path(sys.argv[1],code+'.json').read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(url,timeout=45).read())
    features=json.loads(raw)['features']
    if not features or any(f['geometry']['type'] not in ('Polygon','MultiPolygon') for f in features):
        raise ValueError(code)
    name='data' if code=='1721000' else code
    rows=json.loads(Path('docs',name+'.js').read_text()[14:-1])['sites']
    points={(r[0],r[1]) for r in rows}
    out=sorted(p for p in points if not any(covers(p,f['geometry']) for f in features))
    print(code,len(points),len(out),out[:5])
    limits[code]=dict(shape=json.loads(raw),outside=out)
Path('docs/limits.js').write_text('const limits='+json.dumps(limits,separators=(',',':'))+';\n')
