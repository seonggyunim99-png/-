"""answers.json → index.html 의 WSANS 블록에 넣기: python3 worksheets/fill/embed.py"""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__))
idx = os.path.join(H, '..', '..', 'index.html')
A = json.load(open(os.path.join(H, 'answers.json'), encoding='utf-8'))
s = open(idx, encoding='utf-8').read()
block = '/* WSANS-START */\nconst WSANS = ' + json.dumps(A, ensure_ascii=False, separators=(',', ':')) + ';\n/* WSANS-END */'
if '/* WSANS-START */' in s:
    s = re.sub(r'/\* WSANS-START \*/.*?/\* WSANS-END \*/', lambda m: block, s, flags=re.S)
else:
    s = s.replace('/* WS-END */', '/* WS-END */\n' + block, 1)
open(idx, 'w', encoding='utf-8').write(s)
print('embedded', len(A), 'pages', sum(map(len, A.values())), 'items')
