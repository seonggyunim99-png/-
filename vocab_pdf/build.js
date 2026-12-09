// 단어장 PDF 3종: cd <저장소> && node vocab_pdf/build.js
//  ① 단어장(전체)  ② 테스트: 일본어 빈칸  ③ 테스트: 뜻 빈칸
// 단어는 앱(index.html) 단어장과 똑같이, 교과서 순서대로 뽑아요.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const a = s.indexOf('const RAW = ['), b = s.indexOf('const lessonName');
const code = s.slice(a, b).replace(/\/\* WS-START \*\/[\s\S]*?\/\* WS-END \*\//, '');
eval(code.replace(/const /g, 'var ') + ';global.WORDS=WORDS;');
const W = global.WORDS;

const TITLE = { 3: '3과 おじゃまします', 4: '4과 ありがとう', 5: '5과 いただきます', 6: '6과 いま、何時ですか' };
const esc = x => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ---------- 특징(품사 종류·활용) ---------- */
const I_ROW = 'いきしちにひみりぎじびぴ', E_ROW = 'えけせてねへめれげぜべぺ';
const EX1 = new Set(['かえる', 'はいる', 'はしる', 'しる', 'きる', 'いらっしゃる']);
const U2I = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' };
function verb(w) {
  const v = w.w;
  if (v === 'あります') return ['1그룹 동사', 'ある의 ます형'];
  if (v === 'います') return ['2그룹 동사', 'いる의 ます형'];
  if (v === 'いらっしゃる') return ['1그룹 동사(특수)', 'ます형 いらっしゃいます'];
  if (v.endsWith('する')) return ['3그룹 동사(불규칙)', 'ます형 ' + v.slice(0, -2) + 'します'];
  if (v === 'くる') return ['3그룹 동사(불규칙)', 'ます형 きます'];
  const st = v.slice(0, -1), pre = st.slice(-1);
  if (v.endsWith('る') && (I_ROW + E_ROW).includes(pre) && !EX1.has(v)) return ['2그룹 동사', 'ます형 ' + st + 'ます'];
  return [EX1.has(v) ? '1그룹 동사(예외!)' : '1그룹 동사', 'ます형 ' + st + U2I[v.slice(-1)] + 'ます'];
}
function adjI(w) {
  let st = w.w.slice(0, -1);
  if (w.w.endsWith('いい')) st = w.w.slice(0, -2) + 'よ';
  return ['い형용사', `부정 ${st}く ない · 과거 ${st}かった · 연결 ${st}くて`];
}
function adjNa(w) {
  const st = w.w.replace(/だ$/, '');
  const trap = st.endsWith('い');
  return [trap ? 'な형용사(끝이 い지만 な!)' : 'な형용사', `명사 앞 ${st}な · 부정 ${st}じゃ ない · 연결 ${st}で`];
}
const KATA = /^[ァ-ヶー～\-]+$/;
// 메모가 비어 있던 단어에 붙이는 쓰임 설명
const NOTE = {
  とり: 'あおい とり (파란 새)', ひと: '형용사 + ひと: しんせつな ひと · まじめな ひと', かばん: 'わたしの かばんは くろい かばんです',
  ひまだ: '시간이 남을 때', まじめだ: '성격 소개: ちちは まじめな ひとです', あたたかい: '날씨·물건이 따뜻할 때',
  たいせつだ: 'たいせつな ひと (소중한 사람)', せまい: '반대말 ひろい', くろい: '명사 くろ(검은색)와 구별: くろい かばん',
  おそい: '반대말 はやい', はやい: '반대말 おそい', すずしい: '날씨가 시원할 때', とおい: '반대말 ちかい', ちかい: '반대말 とおい',
  ひくい: '반대말 たかい(높다)', かるい: '반대말 おもい', しあわせだ: '행복할 때', へんだ: '이상할 때', りっぱだ: 'りっぱな ひと (훌륭한 사람)',
  とても: '형용사 앞에서 정도를 강조: とても おいしいです', けしき: 'すてきな けしき (멋진 경치)', こうこう: 'こう·こう 모두 장음',
  もも: '과일 · 주문: ももを ひとつ ください', すいか: '과일 · すいかを ふたつ ください', りんご: '과일 · りんごを みっつ ください', みかん: '과일 · みかんを いつつ ください',
  せんぱい: '먼저 입학·입사한 사람. 축하할 때는 おめでとうございます(정중)', とうきょう: '일본의 수도', てんいん: '가게 직원 (손님은 おきゃくさん)',
  ひだり: '위치: ～の ひだりに あります', いいえ: '부정 대답 (반말은 ううん)', うんうん: '친구끼리 맞장구 (반말)', うん: '친구끼리 긍정 대답 (↔ ううん)',
  キャラべん: 'キャラクターべんとう의 줄임말', キャラクターべんとう: '캐릭터 모양으로 꾸민 도시락', おにぎり: '밥을 뭉친 주먹밥', パンや: '～や = ~가게',
};
function feature(w) {
  let tag = w.pos, extra = '';
  if (w.pos === '동사') [tag, extra] = verb(w);
  else if (w.pos === 'い형용사') [tag, extra] = adjI(w);
  else if (w.pos === 'な형용사') [tag, extra] = adjNa(w);
  let note = w.n || NOTE[w.bare] || NOTE[w.w] || '';
  if (!note) {
    if (/ようび$/.test(w.w)) note = '요일: ～ようび';
    else if (w.pos === '수사(시간)') note = /じ$/.test(w.w) ? '시각: ～じ (4시 よじ · 7시 しちじ · 9시 くじ 주의)' : '분: ～ふん/ぷん (1·3·4·6·8·10분은 ぷん)';
    else if (w.pos === '조수사') note = '개수 세기: 숫자 + こ';
    else if (w.pos === '수사' && /つ$/.test(w.w)) note = '고유어로 개수 세기 (～つ)';
    else if (w.pos === '수사') note = /ひゃく|びゃく|ぴゃく/.test(w.w) ? '백 단위: 300 さんびゃく · 600 ろっぴゃく · 800 はっぴゃく 주의' : /せん|ぜん/.test(w.w) ? '천 단위: 3,000 さんぜん · 8,000 はっせん 주의' : '숫자 (가격·개수·시각의 기본)';
    else if (KATA.test(w.w)) note = '외래어 (가타카나로 씀)';
  }
  if (/그룹/.test(note) && w.pos === '동사') extra = ''; // 메모에 이미 그룹·ます형이 있으면 겹치지 않게
  return { tag, extra, note };
}

/* ---------- HTML ---------- */
const CSS = `
@page { size: A4; margin: 12mm 10mm 14mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Noto Sans KR', sans-serif; font-size: 8.8pt; color: #111827; }
.jp { font-family: 'Noto Sans JP', 'Noto Sans KR', sans-serif; }
.cover { border-bottom: 2.5px solid #111827; padding-bottom: 6px; margin-bottom: 8px; }
.kicker { color: #be123c; font-weight: 800; font-size: 9.5pt; }
h1 { font-size: 20pt; margin: 2px 0 3px; font-weight: 900; }
.sub { color: #4b5563; font-size: 8.4pt; margin: 0; }
.name { float: right; font-size: 9.5pt; margin-top: 6px; }
h2 { font-size: 12.5pt; font-weight: 900; color: #fff; background: #1e293b; padding: 4px 10px; border-radius: 5px; margin: 10px 0 0; break-after: avoid; }
.lesson { break-before: page; } .lesson:first-of-type { break-before: auto; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
thead th { background: #f1f5f9; font-size: 8pt; font-weight: 800; text-align: left; padding: 4px 5px; border-bottom: 1.5px solid #94a3b8; }
td { padding: 4px 5px; border-bottom: 1px solid #e5e7eb; vertical-align: top; line-height: 1.42; }
tr { break-inside: avoid; }
td.no { color: #64748b; font-size: 7.8pt; text-align: right; padding-right: 8px; }
.w { font-size: 11pt; font-weight: 700; }
.k { font-size: 8.4pt; color: #475569; margin-left: 4px; }
.p { display: block; font-size: 7.6pt; color: #64748b; }
.m { font-weight: 600; }
.tag { display: inline-block; font-size: 7.4pt; font-weight: 800; color: #9f1239; background: #ffe4e6; border-radius: 3px; padding: 0 4px; margin-right: 4px; white-space: nowrap; }
.tag.noun { color: #334155; background: #e2e8f0; } .tag.v { color: #1e40af; background: #dbeafe; } .tag.na { color: #166534; background: #dcfce7; }
.extra { font-size: 7.8pt; color: #1e293b; font-weight: 600; }
.note { display: block; font-size: 7.8pt; color: #374151; margin-top: 1px; }
.test td { height: 9.2mm; vertical-align: middle; }
.blank { border-bottom: 1px solid #94a3b8 !important; }
.test td.blank { background: #fafafa; }
`;
const tagCls = t => /동사/.test(t) ? 'v' : /な형용사/.test(t) ? 'na' : /い형용사/.test(t) ? '' : 'noun';

function page(mode) {
  const kind = { full: ['단어장', '단어 · 뜻 · 품사와 특징 · 쓰임'], ja: ['테스트 · 일본어 쓰기', '뜻을 보고 일본어(히라가나·가타카나)를 쓰세요'], ko: ['테스트 · 뜻 쓰기', '일본어를 보고 우리말 뜻을 쓰세요'] }[mode];
  const cols = mode === 'full'
    ? '<col style="width:6%"><col style="width:23%"><col style="width:21%"><col style="width:50%">'
    : '<col style="width:6%"><col style="width:34%"><col style="width:40%"><col style="width:20%">';
  const head = mode === 'full' ? '<th></th><th>일본어 [읽기]</th><th>뜻</th><th>품사 · 특징 · 쓰임</th>'
    : '<th></th><th>일본어</th><th>뜻</th><th>품사</th>';
  let html = '', no = 0;
  for (const l of [3, 4, 5, 6]) {
    const list = W.filter(w => w.l === l);
    html += `<section class="lesson"><h2>${esc(TITLE[l])} <small style="font-weight:600;font-size:9pt">· ${list.length}단어</small></h2>
<table class="${mode === 'full' ? '' : 'test'}"><colgroup>${cols}</colgroup><thead><tr>${head}</tr></thead><tbody>`;
    for (const w of list) {
      no++;
      const f = feature(w);
      const jp = `<span class="w jp">${esc(w.w)}</span>${w.kanji ? `<span class="k jp">${esc(w.kanji)}</span>` : ''}`;
      const tag = `<span class="tag ${tagCls(f.tag)}">${esc(f.tag)}</span>`;
      if (mode === 'full') {
        html += `<tr><td class="no">${no}</td><td>${jp}<span class="p">[${esc(w.p)}]</span></td><td class="m">${esc(w.m)}</td>
<td>${tag}${f.extra ? `<span class="extra jp">${esc(f.extra)}</span>` : ''}${f.note ? `<span class="note jp">${esc(f.note)}</span>` : ''}</td></tr>`;
      } else if (mode === 'ja') {
        html += `<tr><td class="no">${no}</td><td class="blank"></td><td class="m">${esc(w.m)}</td><td>${tag}</td></tr>`;
      } else {
        html += `<tr><td class="no">${no}</td><td>${jp}</td><td class="blank"></td><td>${tag}</td></tr>`;
      }
    }
    html += '</tbody></table></section>';
  }
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${kind[0]}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;600;700;800;900&family=Noto+Sans+KR:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<div class="cover">${mode === 'full' ? '' : '<span class="name">이름 ____________ 점수 ______ / ' + W.length + '</span>'}
<div class="kicker">일본어Ⅰ 3~6과 · 교과서 순서</div><h1>${kind[0]}</h1>
<p class="sub">${kind[1]} · 총 ${W.length}단어${mode === 'full' ? ' · 동사는 그룹과 ます형, 형용사는 종류와 활용(부정·과거·연결)을 함께 적었어요' : ' · 정답은 「단어장」 PDF에서 확인하세요'}</p></div>
${html}</body></html>`;
}

(async () => {
  const out = [['full', '단어장_3-6과.pdf', '일본어Ⅰ 3~6과 단어장'], ['ja', '단어테스트_일본어쓰기_3-6과.pdf', '단어 테스트 · 일본어 쓰기'], ['ko', '단어테스트_뜻쓰기_3-6과.pdf', '단어 테스트 · 뜻 쓰기']];
  const b = await chromium.launch();
  for (const [mode, file, foot] of out) {
    const htmlPath = path.join(__dirname, mode + '.html');
    fs.writeFileSync(htmlPath, page(mode));
    const p = await b.newPage();
    await p.goto('file://' + htmlPath, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: path.join(__dirname, file), format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;font-size:8px;color:#6b7280;text-align:center;font-family:sans-serif">${foot} · <span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
      margin: { top: '12mm', bottom: '14mm', left: '10mm', right: '10mm' } });
    await p.close();
    console.log(file);
  }
  await b.close();
  console.log('단어 수', W.length);
})();
