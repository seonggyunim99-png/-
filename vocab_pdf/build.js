// 단어장 PDF 3종: cd <저장소> && node vocab_pdf/build.js
//  ① 단어장(품사별 · 활용 · 써 보기 칸)  ② 테스트: 일본어 쓰기  ③ 테스트: 뜻 쓰기
// 단어·메모·예문·활용은 모두 앱(index.html)의 데이터와 함수를 그대로 써요 → 앱과 PDF가 항상 같아요.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

/* ---------- 앱 코드 불러오기 ---------- */
const take = (a, b) => s.slice(s.indexOf(a), s.indexOf(b));
const run = code => (0, eval)(code.replace(/^const /gm, 'var ').replace(/^function (\w+)/gm, 'var $1 = function $1'));
run(take('const RAW = [', 'const lessonName').replace(/\/\* WS-START \*\/[\s\S]*?\/\* WS-END \*\//, ''));
const EXAMPLES = JSON.parse(s.match(/const EXAMPLES = (\{.*?\});\n/s)[1]);
run(take('const adjType', 'function formula'));      // adjType · YOI · conj
run(take('const ROW = {', 'function masuWrong'));    // ROW · vGroup · vReason · masu
const W = WORDS;

const esc = x => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ---------- 묶음 ---------- */
const TIME = new Set(['いま', 'きょう', 'あした', 'きのう', 'なんじ', 'なんぷん', 'なんようび', 'ごぜん', 'ごご', '～ごろ', '～まえ', 'はん', 'ひとり', 'ふたり', 'いちにち']);
const GROUPS = [
  ['i', 'い형용사', w => w.pos === 'い형용사'],
  ['na', 'な형용사', w => w.pos === 'な형용사'],
  ['v', '동사', w => w.pos === '동사'],
  ['time', '숫자 · 세는 말 · 시간 · 요일', w => /^(수사|조수사|수사\(시간\))$/.test(w.pos) || /ようび$/.test(w.w) || TIME.has(w.w)],
  ['n', '명사', w => /^명사/.test(w.pos)],
  ['ko', '지시어 · 대명사 · 의문사', w => /^(대명사|연체사|의문사)$/.test(w.pos)],
  ['adv', '부사', w => w.pos === '부사'],
  ['part', '조사 · 접미사 · 문장 끝 말', w => /^(조사|조동사|종조사|접미사)$/.test(w.pos)],
  ['int', '감탄사 (짧은 대답·감탄)', w => w.pos === '감탄사'],
  ['set', '인사말 · 관용 표현 (통째로 외우는 말)', w => /^(인사말|관용 표현)$/.test(w.pos)],
];
const groupOf = w => GROUPS.find(g => g[2](w))[0];
const ORDER = [3, 4, 5, 6];
const byGroup = GROUPS.map(([k, t]) => [k, t, W.filter(w => groupOf(w) === k)]);
// 모든 단어가 정확히 한 묶음에 들어갔는지 확인
if (byGroup.reduce((n, g) => n + g[2].length, 0) !== W.length) throw new Error('묶음 누락');

const RULE = {
  i: '정중 ～いです · 수식 ～い + 명사 · 부정 い→くないです · 과거 い→かったです · 과거 부정 い→くなかったです · 연결 い→くて<br>★ <b>いい · かっこいい</b>는 よ로 활용 (よくない · よかった). ★ <b>～いでした ✕ · ～いじゃない ✕</b>',
  na: '정중 だ→です · 수식 だ→な + 명사 · 부정 だ→じゃないです · 과거 だ→でした · 과거 부정 だ→じゃなかったです · 연결 だ→で<br>★ <b>きれいだ · ゆうめいだ · きらいだ · とくいだ · ていねいだ</b>는 い로 끝나 보여도 な형용사 (きれいくない ✕)',
  v: '<b>1그룹</b>: る로 안 끝나거나, る 앞이 あ·う·お단 → 끝의 う단을 い단으로 + ます (のむ→のみます)<br><b>2그룹</b>: る 앞이 い·え단 → る를 떼고 + ます (たべる→たべます) · <b>3그룹</b>: する→します · くる→きます<br>★ <b>예외 1그룹</b>: かえる · はいる · はしる · しる · きる(자르다) → る→ります · 과거 ました · 부정 ません · 과거 부정 ませんでした',
  set: '인사말과 관용 표현은 한 덩어리로 외워요. 반말 ↔ 정중한 말 짝을 함께 기억하세요.',
};

/* ---------- 수식형 예시 명사 ---------- */
const MOD = {
  まるい: 'かお', かわいい: 'ねこ', おもしろい: 'まんが', あおい: 'うみ', あつい: 'ひ', ちいさい: 'へや', たのしい: 'ゲーム', さむい: 'ふゆ',
  あたたかい: 'へや', せまい: 'へや', やさしい: 'あね', あかるい: 'へや', かっこいい: 'ひと', あかい: 'くるま', くろい: 'かばん', おそい: 'でんしゃ',
  はやい: 'でんしゃ', きたない: 'へや', すずしい: 'ひ', とおい: 'まち', ちかい: 'えき', ひくい: 'やま', あまい: 'ケーキ', かるい: 'かばん',
  おいしい: 'りょうり', いい: 'てんき', こわい: 'えいが', むずかしい: 'テスト', いそがしい: 'ひ', うれしい: 'プレゼント', やすい: 'みせ',
  おもい: 'かばん', おおきい: 'いえ', しろい: 'ねこ', からい: 'ラーメン', しょっぱい: 'りょうり', すっぱい: 'みかん', にがい: 'コーヒー',
  うまい: 'ラーメン', ひろい: 'こうえん', たかい: 'ぼうし', いたい: 'ところ', ねむい: 'ひ',
  すきだ: 'たべもの', きれいだ: 'へや', じょうずだ: 'え', ゆうめいだ: 'かしゅ', ひまだ: 'ひ', べんりだ: 'かばん', まじめだ: 'ひと',
  たいせつだ: 'ひと', きらいだ: 'たべもの', しあわせだ: 'かぞく', ていねいだ: 'てんいん', ふくざつだ: 'ゲーム', ふべんだ: 'ところ', へただ: 'え',
  へんだ: 'かお', りっぱだ: 'ひと', すてきだ: 'けしき', げんきだ: 'こ', たいへんだ: 'しごと', にぎやかだ: 'まち', しずかだ: 'へや',
  しんせつだ: 'せんせい', かんたんだ: 'テスト', とくいだ: 'りょうり', にがてだ: 'たべもの',
};

/* ---------- 메모 보강 (앱 메모가 비었거나 너무 짧은 단어) ---------- */
const SHOP = '편의점 계산대에서 듣는 말 (4과 활동지 심화): おつり 거스름돈 · レシート 영수증 · ふくろ 봉투 · おはし 젓가락 · ポイントカード 포인트 카드';
const POS2 = '위치를 더 자세하게 (5과 활동지 심화): まんなか 한가운데 · ちかく 근처 · むかい 맞은편 · あいだ 사이 · そと 밖. 쓰는 법은 다른 위치 말과 같아요 (Aの むかいに あります)';
const TABLE = '식사 자리에서 쓰는 말 (5과 활동지 심화): おかわり 한 그릇 더 · おはし 젓가락 · おしぼり 물수건 · とりざら 앞접시';
const RAMEN = '라멘 가게에서 쓰는 말 (5과 활동지 심화): けんばいき 식권 자판기 · かえだま 면 추가 · 면 굳기 かため/ふつう/やわらかめ · おおもり 곱빼기 · トッピング 고명 추가';
const STATION = '역에서 쓰는 말 (6과 활동지 문화): えき 역 · きっぷ 표 · かいさつ 개찰구 · のりかえ 환승 · ～ほうめん ~방면 · しゅうでん 막차';
const NOTE = {
  とり: 'あおい とり (파란 새) — い형용사 + 명사', ひと: '형용사 + ひと: しんせつな ひと · まじめな ひと', かばん: 'わたしの かばんは くろい かばんです (い형용사 + 명사)',
  ひまだ: '시간이 남아 한가할 때', まじめだ: '성격 소개에 자주 써요: ちちは まじめな ひとです', あたたかい: '날씨·방·물건이 따뜻할 때',
  たいせつだ: 'たいせつな ひと (소중한 사람)', せまい: '반대말 ひろい(넓다)', くろい: '명사 くろ(검은색)와 구별: くろい かばん',
  おそい: '반대말 はやい(빠르다)', はやい: '반대말 おそい(느리다)', すずしい: '날씨가 시원할 때', とおい: '반대말 ちかい(가깝다)', ちかい: '반대말 とおい(멀다)',
  ひくい: '반대말 たかい(높다)', かるい: '반대말 おもい(무겁다)', しあわせだ: '행복할 때', へんだ: '이상할 때', りっぱだ: 'りっぱな ひと (훌륭한 사람)',
  とても: '형용사 앞에서 정도를 강조: とても おいしいです', けしき: 'すてきな けしき (멋진 경치) — な형용사 + 명사', こうこう: 'こう · こう 두 글자 모두 장음 [코-코-]',
  もも: '과일 · 주문: ももを ひとつ ください', すいか: '과일 · すいかを ふたつ ください', りんご: '과일 · りんごを みっつ ください', みかん: '과일 · みかんを いつつ ください',
  せんぱい: '먼저 입학·입사한 사람. 축하할 때는 정중하게: そつぎょう おめでとうございます', とうきょう: '일본의 수도', てんいん: '가게 직원. 손님을 맞을 때 いらっしゃいませ',
  ひだり: '위치: ～の ひだりに あります (~의 왼쪽에 있습니다)', いいえ: '부정 대답. 반말은 ううん', うんうん: '친구끼리 맞장구 (반말)', うん: '친구끼리 긍정 대답 (↔ ううん 아니)',
  キャラべん: 'キャラクターべんとう의 줄임말 (외래어 줄임말)', キャラクターべんとう: '캐릭터 모양으로 꾸민 도시락. 줄여서 キャラべん', おにぎり: '밥을 뭉친 주먹밥', パンや: '～や = ~가게 (パン + や)',
  ペン: '외래어 (가타카나로 씀)', プレゼント: '외래어. 생일 같은 특별한 날의 선물 (여행 선물은 おみやげ)', コーヒー: '외래어. 장음은 ー로 써요 (コーヒー)',
  ケーキ: '외래어. 장음은 ー', メニュー: '외래어 (가타카나로 씀)', コーラ: '외래어. 장음은 ー', テレビ: '외래어 (가타카나로 씀)', ホテル: '외래어 (가타카나로 씀)',
  おつり: SHOP, レシート: SHOP, ふくろ: SHOP, ポイントカード: SHOP,
  まんなか: POS2, むかい: POS2, おしぼり: TABLE, とりざら: TABLE,
  かえだま: RAMEN, やわらかめ: RAMEN, おおもり: RAMEN, トッピング: RAMEN,
  きっぷ: STATION, かいさつ: STATION, のりかえ: STATION, しゅうでん: STATION,
  げつようび: '月(げつ) + ようび', かようび: '火(か) + ようび', すいようび: '水(すい) + ようび', もくようび: '木(もく) + ようび',
  きんようび: '金(きん) + ようび', どようび: '土(ど) + ようび',
};
// 동사 쓰임 (어떤 조사와 함께 쓰는지)
const VNOTE = {
  あう: '사람 + に あう (を ✕): ともだちに あいます (친구를 만납니다)', あそぶ: '～と あそぶ: ともだちと あそびます (친구와 놉니다)',
  いく: '장소 + に/へ いく: がっこうに いきます. 반대말 くる(오다)', すわる: '장소 + に すわる: いすに すわります (의자에 앉습니다)',
  はなす: '～と はなす (~와 이야기하다) · 언어는 を: にほんごを はなします', よむ: '～を よむ: しんぶんを よみます (신문을 읽습니다)',
  みる: '～を みる: えいがを みます · テレビを みます', たべる: '～を たべる: あさごはんを たべます',
  くる: '불규칙! ます형은 き로 바뀌어요: きます (くります ✕). 반대말 いく(가다)', する: '불규칙! 명사 + する로 많이 써요: べんきょうを します',
  はいる: '장소 + に はいる: へやに はいります (방에 들어갑니다)', はしる: 'いぬが はしります (개가 달립니다)',
  しる: '알다 (예외 1그룹). 비슷한 말 わかる(알다, 이해하다)', きる: '「자르다」는 예외 1그룹 きります · 「입다」 着る는 2그룹 きます — 소리가 같아도 활용이 달라요',
  おきる: '시간 + に おきる: しちじに おきます. 반대말 ねる', ねる: '시간 + に ねる: じゅういちじに ねます. 반대말 おきる',
  でる: '나가는 곳은 を: へやを でます (방을 나갑니다)', わかる: '～が わかる (を ✕): えいごが わかります',
  つくる: '～を つくる: りょうりを つくります', かく: '～を かく: てがみを かきます (편지를 씁니다)',
  のむ: '～を のむ: コーヒーを のみます', かう: '～を かう: おみやげを かいます',
  まつ: '～を まつ: ともだちを まちます', きく: '두 가지 뜻: ～を きく 듣다 / 사람 + に きく 묻다',
};
function noteOf(w) {
  if (w.pos === '동사' && VNOTE[w.w]) {
    const rest = (w.n || '').replace(/^(예외 1그룹! (2그룹처럼 보이지만 )?→ \S+|る 앞 \S+가 \S+ → \d그룹 → \S+|\d그룹(\(불규칙\))? → [^\s.!]+!?)\.?\s*/, '');
    return VNOTE[w.w] + (rest && !/着る|に 会う|あう/.test(rest) ? ' · ' + rest : '');
  }
  if (NOTE[w.w]) return NOTE[w.w];
  // 동사는 그룹 설명이 이름표 옆에 이미 있으니, 메모에서 같은 말은 빼고 나머지만
  if (w.n && w.pos === '동사') return w.n.replace(/^(예외 1그룹! (2그룹처럼 보이지만 )?→ \S+|る 앞 \S+가 \S+ → \d그룹 → \S+|\d그룹(\(불규칙\))? → [^\s.!]+!?)\.?\s*/, '');
  if (w.n) return w.n;
  if (w.pos === '수사(시간)') return /じ$/.test(w.w) ? '시각: 숫자 + じ (4시 よじ · 7시 しちじ · 9시 くじ 주의)' : '분: 숫자 + ふん/ぷん (1·3·4·6·8·10분은 ぷん)';
  if (w.pos === '조수사') return '개수 세기: 숫자 + こ';
  if (w.pos === '수사' && /つ$/.test(w.w)) return '고유어로 개수 세기 (～つ): ひとつ · ふたつ · みっつ …';
  if (w.pos === '수사') return /ひゃく|びゃく|ぴゃく/.test(w.w) ? '백 단위: 300 さんびゃく · 600 ろっぴゃく · 800 はっぴゃく 주의'
    : /せん|ぜん/.test(w.w) ? '천 단위: 3,000 さんぜん · 8,000 はっせん 주의' : '숫자 (가격·개수·시각의 기본)';
  return '';
}

/* ---------- 품사 이름표 · 활용 ---------- */
const TRAP_NA = ['きれいだ', 'ゆうめいだ', 'きらいだ', 'とくいだ', 'ていねいだ'];
function tagOf(w) {
  if (w.pos === '동사') {
    if (w.w === 'あります') return '1그룹 동사';
    if (w.w === 'います') return '2그룹 동사';
    const g = vGroup(w);
    return g === 3 ? '3그룹 동사(불규칙)' : g === 1 && isExc(w) ? '1그룹 동사(예외!)' : g + '그룹 동사';
  }
  if (w.pos === 'な형용사' && TRAP_NA.includes(w.w)) return 'な형용사(끝이 い여도 な!)';
  if (w.pos === 'い형용사' && YOI.has(w.w)) return 'い형용사(よ로 활용!)';
  return w.pos;
}
function forms(w) {
  if (adjType(w)) {
    const mod = MOD[w.w] ? conj(w, 'mod', MOD[w.w]) : '';
    return [['정중', conj(w, 'polite')], ['수식', mod || '— (명사 앞엔 잘 안 씀)'], ['부정', conj(w, 'neg')], ['과거', conj(w, 'past')],
      ['과거 부정', conj(w, 'pastneg')], ['연결', conj(w, 'te')]];
  }
  if (w.pos === '동사') {
    const stem = w.w === 'あります' ? 'あり' : w.w === 'います' ? 'い' : null;
    const f = t => stem ? stem + t : masu(w, t);
    return [['정중', f('ます')], ['과거', f('ました')], ['부정', f('ません')], ['과거 부정', f('ませんでした')]];
  }
  return null;
}
function reasonOf(w) {
  if (w.pos !== '동사') return '';
  if (w.w === 'あります') return '기본형 ある (1그룹). 사물·식물이 있다';
  if (w.w === 'います') return '기본형 いる (2그룹). 사람·동물이 있다';
  return vReason(w);
}
const exOf = w => (EXAMPLES[(w.src || w.l) + ':' + w.w] || [])[0];

/* ---------- HTML ---------- */
const CSS = `
@page { size: A4; margin: 11mm 9mm 13mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Noto Sans KR', sans-serif; font-size: 8.6pt; color: #111827; }
.jp { font-family: 'Noto Sans JP', 'Noto Sans KR', sans-serif; }
.cover { border-bottom: 2.5px solid #111827; padding-bottom: 6px; margin-bottom: 8px; }
.kicker { color: #be123c; font-weight: 800; font-size: 9.5pt; }
h1 { font-size: 20pt; margin: 2px 0 3px; font-weight: 900; }
.sub { color: #4b5563; font-size: 8.4pt; margin: 0 0 4px; }
.name { float: right; font-size: 9.5pt; margin-top: 6px; }
.toc { display: flex; flex-wrap: wrap; gap: 3px 12px; font-size: 8.4pt; font-weight: 700; margin: 4px 0 0; padding: 0; list-style: none; }
.toc b { color: #be123c; }
.fix { border: 1.5px solid #fda4af; background: #fff1f2; border-radius: 6px; padding: 5px 9px; margin: 7px 0 4px; font-size: 8pt; line-height: 1.5; }
.fix b { color: #9f1239; }
.grp { break-before: page; } .grp.first { break-before: auto; }
h2 { font-size: 12.5pt; font-weight: 900; color: #fff; background: #1e293b; padding: 4px 10px; border-radius: 5px; margin: 0; break-after: avoid; }
h2 small { font-weight: 600; font-size: 9pt; }
.rule { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 5px; padding: 4px 8px; margin: 5px 0 3px; font-size: 7.9pt; line-height: 1.55; break-after: avoid; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
thead th { background: #f1f5f9; font-size: 7.8pt; font-weight: 800; text-align: left; padding: 3px 5px; border-bottom: 1.5px solid #94a3b8; }
td { padding: 4px 5px; border-bottom: 1px solid #e5e7eb; vertical-align: top; line-height: 1.4; }
tr { break-inside: avoid; }
td.no { color: #64748b; font-size: 7.6pt; text-align: right; padding-right: 6px; }
.w { font-size: 11pt; font-weight: 700; word-break: keep-all; }
.w.long { font-size: 9.2pt; }
.k { display: block; font-size: 8.2pt; color: #475569; }
.p { display: block; font-size: 7.4pt; color: #64748b; }
.ls { display: inline-block; font-size: 6.8pt; color: #64748b; border: 1px solid #cbd5e1; border-radius: 3px; padding: 0 3px; margin-top: 2px; }
.m { font-weight: 600; word-break: keep-all; }
td.write { background: repeating-linear-gradient(#fff 0 calc(100% - 1px), #cbd5e1 calc(100% - 1px) 100%); border-left: 1px dashed #cbd5e1; border-right: 1px dashed #cbd5e1; }
.tag { display: inline-block; font-size: 7.3pt; font-weight: 800; border-radius: 3px; padding: 0 4px; margin-right: 4px; white-space: nowrap; color: #334155; background: #e2e8f0; }
.tag.i { color: #9f1239; background: #ffe4e6; } .tag.na { color: #166534; background: #dcfce7; } .tag.v { color: #1e40af; background: #dbeafe; }
.why { font-size: 7.5pt; color: #475569; }
.fm { display: grid; grid-template-columns: 1fr 1fr; gap: 1px 8px; margin: 3px 0 2px; padding: 3px 5px; background: #f8fafc; border-radius: 4px; }
.fm div { font-size: 7.9pt; }
.fm i { font-style: normal; display: inline-block; min-width: 40px; font-size: 6.9pt; font-weight: 800; color: #64748b; }
.note { display: block; font-size: 7.7pt; color: #1f2937; margin-top: 2px; }
.ex { display: block; font-size: 7.6pt; color: #475569; margin-top: 2px; }
.ex::before { content: '예) '; font-weight: 800; color: #94a3b8; }
.test td { height: 9mm; vertical-align: middle; }
.test td.blank { background: #fafafa; border-bottom: 1px solid #94a3b8; }
`;
const tagCls = w => ({ 'い형용사': 'i', 'な형용사': 'na', '동사': 'v' })[w.pos] || '';
const jpCell = w => `<span class="w jp${w.w.length > 7 ? ' long' : ''}">${esc(w.w)}</span>${w.kanji ? `<span class="k jp">${esc(w.kanji)}</span>` : ''}`;

function page(mode) {
  const kind = {
    full: ['단어장', '품사별로 모아 정리 · 활용과 특징 · 써 보기 칸'],
    ja: ['테스트 · 일본어 쓰기', '뜻을 보고 일본어(히라가나·가타카나)를 쓰세요'],
    ko: ['테스트 · 뜻 쓰기', '일본어를 보고 우리말 뜻을 쓰세요'],
  }[mode];
  const cols = mode === 'full'
    ? '<col style="width:4.5%"><col style="width:17%"><col style="width:13%"><col style="width:13%"><col style="width:52.5%">'
    : '<col style="width:6%"><col style="width:34%"><col style="width:40%"><col style="width:20%">';
  const head = mode === 'full' ? '<th></th><th>일본어 [읽기]</th><th>✍ 써 보기</th><th>뜻</th><th>품사 · 활용 · 특징 · 예문</th>'
    : '<th></th><th>일본어</th><th>뜻</th><th>품사</th>';
  let html = '', no = 0;
  byGroup.forEach(([k, title, list], gi) => {
    html += `<section class="grp${gi === 0 ? ' first' : ''}"><h2>${gi + 1}. ${esc(title)} <small>· ${list.length}단어</small></h2>
${mode === 'full' && RULE[k] ? `<div class="rule jp">${RULE[k]}</div>` : ''}
<table class="${mode === 'full' ? '' : 'test'}"><colgroup>${cols}</colgroup><thead><tr>${head}</tr></thead><tbody>`;
    for (const w of list) {
      no++;
      const tag = `<span class="tag ${tagCls(w)}">${esc(tagOf(w))}</span>`;
      if (mode === 'full') {
        const fm = forms(w), why = reasonOf(w), note = noteOf(w), ex = exOf(w);
        html += `<tr><td class="no">${no}</td>
<td>${jpCell(w)}<span class="p">[${esc(w.p)}]</span><span class="ls">${w.l}과</span></td>
<td class="write"></td>
<td class="m">${esc(w.m)}</td>
<td>${tag}${why ? `<span class="why">${esc(why)}</span>` : ''}
${fm ? `<div class="fm jp">${fm.map(([a, b]) => `<div><i>${a}</i>${esc(b)}</div>`).join('')}</div>` : ''}
${note ? `<span class="note jp">${esc(note)}</span>` : ''}${ex ? `<span class="ex jp">${esc(ex[0])} — ${esc(ex[1])}</span>` : ''}</td></tr>`;
      } else if (mode === 'ja') {
        html += `<tr><td class="no">${no}</td><td class="blank"></td><td class="m">${esc(w.m)}</td><td>${tag}</td></tr>`;
      } else {
        html += `<tr><td class="no">${no}</td><td>${jpCell(w).replace('class="k jp"', 'class="k jp" style="display:inline;margin-left:5px"')}</td><td class="blank"></td><td>${tag}</td></tr>`;
      }
    }
    html += '</tbody></table></section>';
  });
  const toc = `<ul class="toc">${byGroup.map(([, t, l], i) => `<li><b>${i + 1}</b> ${esc(t)} (${l.length})</li>`).join('')}</ul>`;
  const fix = mode !== 'full' ? '' : `<div class="fix"><b>이번 판에서 고친 것</b> · かわいい 활용 (かわよく ✕ → かわいく) · でる 그룹 (1그룹 ✕ → 2그룹) ·
かっこいい 활용 (かっこいく ✕ → かっこよく) · いらっしゃる ます형 (いらっしゃります ✕ → いらっしゃいます) ·
예외 1그룹 설명 (교과서 밖 ✕ → 6과 활동지) · キャラべん 뜻 (갸라벤 ✕ → 캬라벤) · てるてるぼうず · にちようび 설명 보강</div>`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${kind[0]}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;600;700;800;900&family=Noto+Sans+KR:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<div class="cover">${mode === 'full' ? '' : `<span class="name">이름 ____________ 점수 ______ / ${W.length}</span>`}
<div class="kicker">일본어Ⅰ 3~6과 · 품사별 · 각 묶음 안은 교과서 순서</div><h1>${kind[0]}</h1>
<p class="sub">${kind[1]} · 총 ${W.length}단어${mode === 'full' ? '' : ' · 정답은 「단어장」 PDF에서 확인하세요 (번호가 같아요)'}</p>${toc}${fix}</div>
${html}</body></html>`;
}

module.exports = { W, byGroup, forms, tagOf, noteOf, reasonOf, exOf, MOD };

if (require.main === module) (async () => {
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
      margin: { top: '11mm', bottom: '13mm', left: '9mm', right: '9mm' } });
    await p.close(); fs.unlinkSync(htmlPath);
    console.log(file);
  }
  await b.close();
  console.log('단어 수', W.length, '· 묶음', byGroup.map(g => g[1] + ' ' + g[2].length).join(' / '));
})();
