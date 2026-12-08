"""단어장 예문(examples.tsv)을 index.html에 넣어요. 여러 번 실행해도 됩니다.

사용법: python3 examples/embed_examples.py
형식: 묶음:단어 <TAB> 일본어 예문 <TAB> 우리말 뜻   (# 로 시작하는 줄은 설명)
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(HERE, '..', 'index.html')
ex = {}
for n, line in enumerate(open(os.path.join(HERE, 'examples.tsv'), encoding='utf-8'), 1):
    line = line.rstrip('\n')
    if not line or line.startswith('#'):
        continue
    parts = line.split('\t')
    assert len(parts) == 3 and all(parts), f'{n}번째 줄 형식 오류: {line}'
    ex.setdefault(parts[0], []).append([parts[1], parts[2]])  # 같은 단어 여러 줄 = 예문 여러 개

s = open(INDEX, encoding='utf-8').read()
start, end = '/* EX-START */', '/* EX-END */'
block = (f'{start}\n// 단어장 예문 (examples/examples.tsv → examples/embed_examples.py). 키: 묶음:단어\n'
         f'const EXAMPLES = {json.dumps(ex, ensure_ascii=False, separators=(",", ":"))};\n'
         "WORDS.forEach(w => { const e = EXAMPLES[(w.src || w.l) + ':' + w.w]; w.exs = e || []; if (e) { w.ex = e[0][0]; w.exk = e[0][1]; } });\n"
         f'{end}')
if start in s:
    a = s.index(start); b = s.index(end, a) + len(end)
    s = s[:a] + block + s[b:]
else:
    anchor = 'const byId = Object.fromEntries(WORDS.map(x => [x.id, x]));\n'
    assert s.count(anchor) == 1
    s = s.replace(anchor, anchor + block + '\n')
open(INDEX, 'w', encoding='utf-8').write(s)
print('examples embedded:', len(ex), 'words,', sum(map(len, ex.values())), 'sentences')
