// 정답 채운 활동지 미리보기/PDF: node render.js <page ids...|all> [--pdf out.pdf] [--png dir]
// 좌표는 활동지 그림(1100 × 1556) 기준 px: [x, y(글자 위쪽), 글자, 크기(기본 19)]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const A = JSON.parse(fs.readFileSync(path.join(__dirname, 'answers.json'), 'utf8'));
const args = process.argv.slice(2);
const opt = k => args.includes(k) ? args[args.indexOf(k) + 1] : null;
const pdf = opt('--pdf'), png = opt('--png');
let ids = args.filter((a, i) => !a.startsWith('--') && !['--pdf', '--png'].includes(args[i - 1]));
const all = fs.readdirSync(path.join(__dirname, '..')).filter(f => /^\d-\d\d\.jpg$/.test(f)).map(f => f.slice(0, 4)).sort();
if (!ids.length || ids[0] === 'all') ids = all;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const page = id => `<div class="pg"><img src="file://${path.join(__dirname, '..', id + '.jpg')}">${(A[id] || []).map(([x, y, t, f, w]) => t === 'oval' // 고르기 문제: 정답에 빨간 동그라미 [x, y, 'oval', 높이, 너비]
  ? `<i style="left:${x / 11}%;top:${y / 15.56}%;width:${w / 11}%;height:${f / 15.56}%"></i>`
  : `<span style="left:${x / 11}%;top:${y / 15.56}%;font-size:${(f || 19) / 11}cqw">${esc(t)}</span>`).join('')}</div>`;
const html = `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@600&family=Noto+Sans+JP:wght@600&display=block" rel="stylesheet">
<style>@page{size:A4;margin:0}body{margin:0}.pg{position:relative;width:210mm;height:297mm;container-type:inline-size;break-after:page;overflow:hidden}
.pg img{width:100%;height:100%;display:block}.pg span{position:absolute;color:#e0213f;font-family:'Noto Sans JP','Noto Sans KR',sans-serif;font-weight:600;white-space:pre;line-height:1.25}.pg i{position:absolute;border:2.5px solid #e0213f;border-radius:999px;box-sizing:border-box}</style>
${ids.map(page).join('')}`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 794, height: 1123 } });
  const tmp = path.join(require('os').tmpdir(), 'ws-fill.html'); fs.writeFileSync(tmp, html);
  await p.goto('file://' + tmp, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  if (pdf) await p.pdf({ path: pdf, format: 'A4', printBackground: true });
  if (png) {
    fs.mkdirSync(png, { recursive: true }); const els = await p.$$('.pg');
    for (let i = 0; i < els.length; i++) await els[i].screenshot({ path: path.join(png, ids[i] + '.png') });
  }
  await b.close(); console.log('rendered', ids.length);
})();
