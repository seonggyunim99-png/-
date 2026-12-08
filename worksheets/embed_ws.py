"""수업 활동지(3~6과) 쪽 목록·검색용 글자(pages.json)를 index.html에 넣어요. 여러 번 실행해도 됩니다.

사용법: python3 worksheets/embed_ws.py
쪽 그림은 worksheets/<과>-<쪽>.jpg (pdftoppm -jpeg -scale-to-x 1100)
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(HERE, '..', 'index.html')
data = json.load(open(os.path.join(HERE, 'pages.json'), encoding='utf-8'))
for n, v in data.items():
    for i in range(1, len(v['pages']) + 1):
        assert os.path.exists(os.path.join(HERE, f'{n}-{i:02d}.jpg')), f'{n}-{i:02d}.jpg 없음'
s = open(INDEX, encoding='utf-8').read()
start, end = '/* WS-START */', '/* WS-END */'
block = f'{start}\nconst WS = {json.dumps(data, ensure_ascii=False, separators=(",", ":"))};\n{end}'
if start in s:
    a = s.index(start); b = s.index(end, a) + len(end)
    s = s[:a] + block + s[b:]
else:
    anchor = '/* EX-START */'
    assert s.count(anchor) == 1
    s = s.replace(anchor, block + '\n' + anchor)
open(INDEX, 'w', encoding='utf-8').write(s)
print('worksheets embedded:', {n: len(v['pages']) for n, v in data.items()})
