"""정답 좌표 추가: python3 add.py <batch.json>  (batch: {"3-01": [[x,y,"글자",크기], ...]}) — 같은 쪽은 통째로 바꿔요"""
import json, sys, os
H = os.path.dirname(os.path.abspath(__file__))
p = os.path.join(H, 'answers.json')
A = json.load(open(p, encoding='utf-8'))
B = json.load(open(sys.argv[1], encoding='utf-8'))
A.update(B)
A = dict(sorted(A.items()))
with open(p, 'w', encoding='utf-8') as f:
    f.write('{\n' + ',\n'.join(f'"{k}": ' + json.dumps(v, ensure_ascii=False) for k, v in A.items()) + '\n}\n')
print('pages', len(A), 'items', sum(map(len, A.values())), 'updated', ' '.join(B))
