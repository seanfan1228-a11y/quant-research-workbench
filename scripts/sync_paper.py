"""Mirror the existing public Paper feed; never access brokerage credentials."""
import json
import math
from pathlib import Path
from urllib.request import Request, urlopen
from competition_metrics import public_data

URL = 'https://yifan-quant-research-demo.seanfank.chatgpt.site/output/agent_console/competition-data.js'
PREFIX = 'window.COMPETITION_REPORT = '
TARGET = Path('output/agent_console/competition-data.js')
ROW = 'date nav cash currency twr_pct pnl flows mtm interest_accrual_change fx_translation'.split()
POSITION = 'symbol currency quantity positionValue percentOfNAV fifoPnlUnrealized'.split()

def decode(raw):
    text = raw.decode('utf-8').strip()
    if not text.startswith(PREFIX) or not text.endswith(';'):
        raise ValueError('Unexpected public snapshot format')
    return json.loads(text[len(PREFIX):-1])

def validate(incoming, previous):
    if incoming.get('schema') != 1 or incoming.get('mode') != 'public_full':
        raise ValueError('Unexpected public schema')
    rows = [{**{k:r.get(k) for k in ROW}, 'positions':[
        {k:p.get(k) for k in POSITION} for p in r.get('positions', [])
    ]} for r in incoming['records']]
    if not rows or len(rows)>5000 or any(not math.isfinite(r['nav']) or r['nav']<=0 for r in rows):
        raise ValueError('Invalid history')
    old = previous['records']
    if rows[-1]['date'] < old[-1]['date'] or len(rows)<len(old) or rows[0]['date']!=old[0]['date']:
        raise ValueError('History regression')
    result = public_data(rows)
    for key in ('cumulative_return_pct','max_drawdown_pct'):
        if not math.isfinite(incoming[key]) or abs(result[key]-incoming[key])>1e-8:
            raise ValueError('Performance mismatch')
    if result['analysis_date']!=incoming['analysis_date']:
        raise ValueError('Date mismatch')
    result.update(mode='public_full',records=rows,generated_at=incoming['generated_at'])
    return result

def main():
    request=Request(URL,headers={'User-Agent':'quant-workbench-sync/1.0','Cache-Control':'no-cache'})
    with urlopen(request,timeout=40) as response:
        raw=response.read(4_000_001)
    if len(raw)>4_000_000:
        raise ValueError('Snapshot exceeds size limit')
    previous=decode(TARGET.read_bytes())
    result=validate(decode(raw),previous)
    if result['records']==previous['records']:
        print('Paper unchanged:',result['analysis_date'])
        return
    TARGET.write_text(PREFIX+json.dumps(result,ensure_ascii=False,allow_nan=False).replace('<','\\u003c')+';',encoding='utf-8')
    print('Paper updated:',result['analysis_date'])

if __name__=='__main__':
    main()
