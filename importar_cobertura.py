"""Gera indicadores municipais a partir do ZIP de cobertura da Anatel."""
import csv
import io
import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile

codes = set(sys.argv[2:] or ['1721000'])
if not all(re.fullmatch(r'\d{7}', code) for code in codes):
    raise ValueError('Informe códigos IBGE de sete dígitos')
cities = {}
with ZipFile(sys.argv[1]) as archive:
    name = max(n for n in archive.namelist() if re.fullmatch(r'Cobertura_\d{4}_\d{2}_Municipios.csv', n))
    with io.TextIOWrapper(archive.open(name), encoding='utf-8-sig') as stream:
        for row in csv.DictReader(stream, delimiter=';'):
            code = row['Código Município']
            if code not in codes:
                continue
            city = cities.setdefault(code, dict(name=row['Município'], uf=row['UF'],
                                                period=row['Período'], networks={}))
            op, tech = row['Operadora'], row['Tecnologia']
            values = [float(row[k].replace(',', '.')) for k in
                      ('% área coberta', '% moradores cobertos', '% domicilios cobertos')]
            group = city['networks'].setdefault(tech, {})
            if op in group or not all(0 <= v <= 1 for v in values) or row['Período'] != city['period']:
                raise ValueError((code, tech, op))
            group[op] = values
if codes != cities.keys() or not all('Todas' in c['networks'].get('Todas', {}) for c in cities.values()):
    raise ValueError('Município ausente ou incompleto')
Path('docs/coverage.js').write_text('const coverageByIBGE=' + json.dumps(cities, sort_keys=True) + ';\n', encoding='utf-8')
print(name, sorted(cities))
