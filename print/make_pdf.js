// 인쇄용 개념 정리 노트를 A4 PDF로: cd <저장소> && node print/make_pdf.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, 'notes.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const fam = await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).filter((v, i, a) => a.indexOf(v) === i));
  console.log('fonts loaded:', fam);
  await p.pdf({ path: path.resolve(__dirname, 'notes-3-6.pdf'), format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;font-size:8px;color:#6b7280;text-align:center;font-family:sans-serif">일본어Ⅰ 3~6과 개념 정리 · <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    margin: { top: '13mm', bottom: '15mm', left: '12mm', right: '12mm' } });
  await b.close();
})();
