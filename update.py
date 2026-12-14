"""Importa os recortes do ZIP SMP, sem armazenar endereços ou documentos."""
import csv, json, zipfile, sys, pathlib, collections, io

cities = {'1721000':'data','1702109':'1702109','1709500':'1709500','1718204':'1718204','1716109':'1716109','1713205':'1713205','1705508':'1705508','1709302':'1709302'}
sites = {c:collections.defaultdict(set) for c in cities}
with zipfile.ZipFile(sys.argv[1]) as z:
    f = next(i for i in z.infolist() if i.filename.lower().endswith('.csv'))
    with io.TextIOWrapper(z.open(f),encoding='utf-8-sig',newline='') as source:
        for row in csv.DictReader(source,delimiter=';'):
            code=row['Código IBGE']
            if code not in cities or row['Situacao']!='Licenciada': continue
            x,y=[float(row[k].replace(',','.')) for k in ('Longitude decimal','Latitude decimal')]
            if not (-51<x<-45 and -14<y<-5): raise ValueError((code,x,y))
            key=(x,y,row['Empresa Estação'],row['Número Estação'])
            sites[code][key].add((row['Geração'],row['FreqTxMHz']))
if not all(sites.values()): raise ValueError('Recorte incompleto')
for code,group in sites.items():
    data=dict(date='%04d-%02d-%02d'%f.date_time[:3],sites=[[*k,sorted(v)] for k,v in sorted(group.items())])
    print(code,len(group),len({k[:2] for k in group}))
    pathlib.Path('docs',cities[code]+'.js').write_text('const dataset='+json.dumps(data,ensure_ascii=True)+';')
