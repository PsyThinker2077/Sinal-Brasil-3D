import csv, io, json, zipfile, sys, pathlib, collections
sites = {}
with zipfile.ZipFile(sys.argv[1]) as z:
    f = next(i for i in z.infolist() if i.filename.lower().endswith('.csv'))
    for row in csv.DictReader((line.decode('utf-8-sig') for n,line in enumerate(z.open(f)) if not n or b';1721000;' in line or b';Palmas-TO;' in line),delimiter=';'):
        if row['Código IBGE']!='1721000' or row['Situacao']!='Licenciada': continue
        x,y = [float(row[k].replace(',','.')) for k in ['Longitude decimal','Latitude decimal']]
        if not (-49<x<-47 and -11<y<-9): continue
        k=(x,y,row['Empresa Estação'],row['Número Estação'])
        sites.setdefault(k,set()).add((row['Geração'],row['FreqTxMHz']))
assert sites, 'Nenhum registro encontrado'
data = dict(date='%04d-%02d-%02d'%f.date_time[:3],sites=[[*k,sorted(v)] for k,v in sorted(sites.items())])
print(data['date'],len(sites),collections.Counter(k[2] for k in sites),len(set(k[:2] for k in sites)))
pathlib.Path('docs/data.js').write_text('const dataset='+json.dumps(data,ensure_ascii=True)+';')
