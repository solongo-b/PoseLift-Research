"""Run: python evaluation/evaluate.py generate; grade answers.csv; then score."""
import csv
import json
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from ai_service import ask, AIUnavailable, retrieve
questions = json.loads((HERE/'questions.json').read_text(encoding='utf-8'))
path = HERE/'answers.csv'
fields = ['id','question','expected','source_id','retrieved','answer','model','error','correct','review_note']
mode = sys.argv[1] if len(sys.argv)>1 else 'retrieve'
if mode == 'retrieve':
    hits = sum(q['source_id'] in {d['id'] for d in retrieve(q['question'])} for q in questions)
    print(f'Retrieval hit@4: {hits}/{len(questions)} ({hits/len(questions):.0%}); NOT GenAI accuracy.')
elif mode == 'generate':
    if path.exists():
        sys.exit('answers.csv exists. Rename or remove it before a fresh run.')
    with path.open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=fields); w.writeheader()
        for q in questions:
            row={**q,'correct':'','review_note':''}
            try:
                result=ask(q['question']); row.update(answer=result['answer'],model=result['model'],retrieved=';'.join(s['id'] for s in result['retrieved_sources']),error='')
            except AIUnavailable as exc:
                row.update(error=str(exc),answer='')
            w.writerow(row); f.flush(); print(f"{q['id']}/20: {'ERROR' if row['error'] else 'ANSWERED'}")
elif mode == 'score':
    with path.open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f))
    if len(rows)!=len(questions) or {r['id'] for r in rows}!={str(q['id']) for q in questions} or any(r['correct'] not in ('0','1') or (r['error'] and r['correct']!='0') for r in rows):
        sys.exit('Grade all 20 rows as 1 or 0. API errors must be 0.')
    correct=sum(int(r['correct']) for r in rows)
    result={'total':len(questions),'correct':correct,'accuracy_percent':correct/len(questions)*100,'api_errors':sum(bool(r['error']) for r in rows),'grading':'manual exact factual correctness'}
    (HERE/'summary.json').write_text(json.dumps(result,indent=2),encoding='utf-8'); print(json.dumps(result,indent=2))
else:
    sys.exit('Use retrieve, generate, or score.')
