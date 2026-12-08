"""개념 정리 노트(print/notes_body.html)로 ① 인쇄용 HTML(print/notes.html) ② 앱 개념 탭 '정리 노트'를 만들어요.

사용법: python3 print/build_print.py   (PDF는 node print/make_pdf.js)
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(HERE, '..', 'index.html')
body = open(os.path.join(HERE, 'notes_body.html'), encoding='utf-8').read()
body = re.sub(r'<!--.*?-->', '', body, flags=re.S).strip()
PDF = 'notes-3-6.pdf'  # 내려받을 때 이름은 '일본어_3-6과_개념정리.pdf'

# 1) 인쇄용
PRINT_CSS = """
@page { size: A4; margin: 13mm 12mm 14mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Noto Sans KR', sans-serif; font-size: 9.6pt; line-height: 1.55; color: #111827; background: #fff; }
.jp, .nt-t td.jp, .nt-t tr.jp td { font-family: 'Noto Sans JP', 'Noto Sans KR', sans-serif; }
.nt-cover { border-bottom: 2.5px solid #111827; padding-bottom: 8px; margin-bottom: 10px; }
.nt-kicker { color: #be123c; font-weight: 800; font-size: 10pt; }
h1 { font-size: 22pt; margin: 2px 0 4px; font-weight: 900; }
.nt-src { margin: 0 0 6px; color: #4b5563; font-size: 8.6pt; }
.nt-toc { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0; padding-left: 0; list-style: none; font-weight: 700; font-size: 9pt; }
.nt-part { break-before: page; }
.nt-part:first-of-type { break-before: auto; }
h2 { font-size: 14.5pt; font-weight: 900; color: #fff; background: #1e293b; padding: 5px 10px; border-radius: 6px; margin: 0 0 8px; }
h3 { font-size: 11pt; font-weight: 900; color: #be123c; margin: 12px 0 5px; padding-bottom: 2px; border-bottom: 1px solid #e5e7eb; break-after: avoid; }
ul { margin: 0 0 4px; padding-left: 16px; }
li { margin: 2px 0; break-inside: avoid; }
b { color: #0f172a; }
.nt-t { width: 100%; border-collapse: collapse; margin: 5px 0 7px; font-size: 9pt; break-inside: avoid; }
.nt-t th, .nt-t td { border: 1px solid #cbd5e1; padding: 3px 6px; text-align: left; vertical-align: top; }
.nt-t th { background: #f1f5f9; font-weight: 800; }
.nt-t .hot { color: #be123c; font-weight: 800; }
.nt-t .nw { white-space: nowrap; }
.nt-ex td:first-child { width: 6.4em; word-break: keep-all; font-weight: 700; }
.nt-tag { display: inline-block; font-size: 7.5pt; font-weight: 800; color: #b45309; border: 1px solid #f59e0b; border-radius: 4px; padding: 0 4px; line-height: 1.5; vertical-align: 1px; }
.nt-tag.sim { color: #0369a1; border-color: #38bdf8; }
"""
html = f"""<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><title>일본어Ⅰ 3~6과 개념 정리 노트</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&family=Noto+Sans+KR:wght@400;700;900&display=swap" rel="stylesheet">
<style>{PRINT_CSS}</style></head><body>
{body}
</body></html>
"""
open(os.path.join(HERE, 'notes.html'), 'w', encoding='utf-8').write(html)

# 2) 앱 개념 탭 '정리 노트' 묶음
s = open(INDEX, encoding='utf-8').read()
start, end = '<!-- NOTES-START -->', '<!-- NOTES-END -->'
group = (f'{start}\n    <div class="cgroup notes" data-g="note" hidden>\n'
         f'      <div class="cg-head"><b>📄 정리 노트</b><span>시험 범위 개념을 파트별로 한 번에. 교과서·수업 활동지·필기 내용만 담았어요.</span>'
         f'<a class="tog" href="print/{PDF}" target="_blank" rel="noopener" download="일본어_3-6과_개념정리.pdf">⬇ PDF</a></div>\n'
         f'      <div class="nt">\n{body}\n      </div>\n    </div>\n    {end}')
if start in s:
    a = s.index(start); b = s.index(end, a) + len(end)
    s = s[:a] + group + s[b:]
else:
    anchor = '    <div class="cgroup" data-g="key">'
    assert s.count(anchor) == 1
    s = s.replace(anchor, group + '\n' + anchor)
open(INDEX, 'w', encoding='utf-8').write(s)
print('notes built:', len(body), 'chars')
