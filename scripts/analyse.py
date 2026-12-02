"""Aggregate canonical facts in SQLite and reconcile every KPI to the engine."""
import csv
import json
import math
import sqlite3
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
benchmark=json.loads((ROOT/'data/benchmark.json').read_text())
db=sqlite3.connect(':memory:')
db.row_factory=sqlite3.Row
db.executescript((ROOT/'sql/schema.sql').read_text())
columns=list(db.execute('PRAGMA table_info(facts)'))
names=[row['name'] for row in columns]
types={row['name']:row['type'] for row in columns}
with (ROOT/'data/facts.csv').open(newline='',encoding='utf-8') as stream:
    reader=csv.DictReader(stream)
    if not set(names).issubset(reader.fieldnames or []):
        raise ValueError('Canonical fact columns are missing')
    rows=list(reader)
    for row in rows:
        values=[]
        for name in names:
            raw=row[name]
            values.append(None if raw=='' else int(raw) if types[name]=='INTEGER' else float(raw) if types[name]=='REAL' else raw)
        db.execute('INSERT INTO facts ('+', '.join(names)+') VALUES ('+', '.join('?' for _ in names)+')',values)
    if any(row['as_of']!=benchmark['asOf'] for row in rows):
        raise ValueError('Mixed as-of timestamps are not allowed')
result=dict(db.execute((ROOT/'sql/kpis.sql').read_text()).fetchone())
expected=benchmark['metrics']
if set(result)!=set(expected):
    raise ValueError('SQL KPI names do not match the application contract')
for key,value in expected.items():
    if not math.isclose(result[key],value,rel_tol=1e-10,abs_tol=1e-8):
        raise AssertionError(f'{key}: SQL={result[key]}, application={value}')
groups=[dict(row) for row in db.execute((ROOT/'sql/breakdowns.sql').read_text())]
(ROOT/'results').mkdir(exist_ok=True)
with (ROOT/'results/breakdown.csv').open('w',newline='',encoding='utf-8') as stream:
    writer=csv.DictWriter(stream,fieldnames=list(groups[0]))
    writer.writeheader(); writer.writerows(groups)
report={'passed':True,'source':'synthetic baseline','asOf':benchmark['asOf'],'rows':len(rows),'metrics':result,'sqliteVersion':sqlite3.sqlite_version}
(ROOT/'results/sql-verification.json').write_text(json.dumps(report,indent=2)+'\n')
db.close()
print(json.dumps(report,indent=2))
