/* =====================================================================
   대여자 앱 (index.html) — Supabase 연동판
   UI·색상·기능은 원본 그대로, 데이터만 DB에서 읽고 씁니다.
   ===================================================================== */
{
const AUTH_KEY = 'stroller-renter-auth-v1';
const PAY_KEY = 'stroller-renter-pay-v1';
/* 서비스 메뉴: 리보카 Ride(타는 것) · 리보카 Bounce(흔들고 뛰는 것) · 리보카 Care(세척만 맡기기) · 리보카 Share(맡기고 수익 받기) */
const BOUNCE_CATS = ['바운서', '점퍼루', '쏘서'];
const RIDE_CATS = ['전체', '유모차', '카시트', '유아차', '유아 전동차', '웨건', '붕붕카', '아기식탁의자', '신생아침대'];
const LINES = [{ id: '전체', name: '전체', sub: '모든 서비스' }, { id: '리보카 Ride', name: '리보카 Ride', sub: '타는 것' }, { id: '리보카 Bounce', name: '리보카 Bounce', sub: '흔들고 뛰는 것' }, { id: '리보카 Care', name: '리보카 Care', sub: '세척만 맡기기' }, { id: '리보카 Share', name: '리보카 Share', sub: '맡기고 수익 받기 ↗' }];
const LINE_OF = cat => (BOUNCE_CATS.indexOf(cat) >= 0 ? '리보카 Bounce' : '리보카 Ride');
/* 목록·상세에서 서비스 라인 이름을 브랜드 색(Ride 아쿠아 · Bounce 코랄)으로 */
const lineTag = cat => { const ln = LINE_OF(cat); return `<span class="ln${ln === '리보카 Bounce' ? ' bounce' : ''}">${ln}</span>`; };
const TYPES = ['전체', '휴대용', '절충형', '디럭스', '쌍둥이', '카시트'];
const TONE = { 휴대용: ['#149BA6', '#E3F7F9'], 절충형: ['#5E86B5', '#EBF2FB'], 디럭스: ['#117F89', '#DFF3F5'], 쌍둥이: ['#B9892F', '#FDF4E1'], 카시트: ['#55595B', '#F1E7DC'], 유아차: ['#8A6A3C', '#F7F0E4'], 아기식탁의자: ['#7A6E8E', '#F1EEF7'], 신생아침대: ['#5E7F86', '#EAF2F3'], '유아 전동차': ['#D8401F', '#FFEAE3'], '웨건': ['#5E7F86', '#EAF2F3'], '붕붕카': ['#B9892F', '#FDF4E1'], '바운서': ['#D8401F', '#FFEAE3'], '점퍼루': ['#B94E2E', '#FFEFE9'], '쏘서': ['#C9542F', '#FFEDE6'] };
const DEPOSIT = { 휴대용: 50000, 절충형: 80000, 디럭스: 120000, 쌍둥이: 120000, 카시트: 80000, 유아차: 100000, 아기식탁의자: 60000, 신생아침대: 80000, '유아 전동차': 150000, '웨건': 100000, '붕붕카': 30000, '바운서': 30000, '점퍼루': 30000, '쏘서': 30000 };
const INSPECT = ['프레임·바디 휨·균열 없음', '바퀴·ISOFIX 고정 정상', '브레이크·잠금 작동', '안전벨트·버클 정상', '캐노피·시트 손상 없음', '접이·각도 조절 정상'];
const PLANS = [{ x: 1, d: 2, o: 0 }, { d: 7, o: 0 }, { d: 15, o: 5 }, { d: 30, o: 10, ext: 1 }];
let xDays = 2;
const pdays = p => p.x ? xDays : p.d;
const plabel = p => p.x ? '급행' : (p.ext ? '연장 30일' : p.d + '일');
const psub = p => p.x ? '2일' : (p.ext ? '총 30일' : (p.o ? p.o + '% 할인' : '기본'));
const WAYS = [{ label: '배송·회수', sub: '왕복 8,000원', fee: 8000 }, { label: '케어센터 방문', sub: '배송비 면제', fee: 0 }];
const OPTS = [{ label: '레인커버', p: 2000 }, { label: '방한커버', p: 3000 }, { label: '컵홀더', p: 1000 }];
const WASH_ITEMS = [
  { label: '유모차', p: 39000 }, { label: '카시트', p: 35000 }, { label: '유아차', p: 39000 },
  { label: '유아 전동차', p: 49000 }, { label: '웨건', p: 45000 }, { label: '붕붕카', p: 25000 },
  { label: '바운서', p: 25000 }, { label: '점퍼루', p: 29000 }, { label: '쏘서', p: 29000 },
  { label: '유모차+카시트', p: 65000 }
];
const WASH_WAYS = [{ label: '집 앞 수거', sub: '왕복 8,000원', fee: 8000 }, { label: '직접 가져가기', sub: '수거비 면제', fee: 0 }];
const WASH_DAYS = [{ label: '12/14', sub: '월' }, { label: '12/16', sub: '수' }, { label: '12/18', sub: '금' }];
const CARE_FEE = 15000;
const PH_MAX = 4;

const $ = id => document.getElementById(id);
const won = SC.won, esc = SC.esc, uid = SC.uid, today = SC.today;
const dayOf = ms => { const d = new Date(ms); return (d.getMonth() + 1) + '/' + String(d.getDate()).padStart(2, '0'); };

let auth = null;
try { auth = JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (e) { }
const saveAuth = () => { try { if (auth) localStorage.setItem(AUTH_KEY, JSON.stringify(auth)); else localStorage.removeItem(AUTH_KEY); } catch (e) { } };

/* 결제수단은 이 기기에만 저장(데모) */
const METHODS_DEFAULT = [
  { name: '신용카드 ••42', note: '대여료·케어비 자동결제 · 보증금 한도 보류', mark: 'CARD', bg: '#2B2723' },
  { name: '체크카드 ••07', note: '보증금은 결제 후 환불 방식', mark: 'CHK', bg: '#149BA6' },
  { name: '간편결제', note: '등록한 간편결제 계정으로 자동결제', mark: 'PAY', bg: '#FD623C' }
];
let methods = METHODS_DEFAULT.slice(), selPay = 0;
try {
  const saved = JSON.parse(localStorage.getItem(PAY_KEY));
  if (saved && saved.methods && saved.methods.length) { methods = saved.methods; selPay = saved.selPay || 0; }
} catch (e) { }
const savePay = () => { try { localStorage.setItem(PAY_KEY, JSON.stringify({ methods, selPay })); } catch (e) { } };

/* 사진 임시 보관함(예약 전 미리보기 → 예약 시 Storage 업로드) */
let washDraft = 'd' + uid();
try { const d = sessionStorage.getItem('renter-wash-draft'); if (d) washDraft = d; else sessionStorage.setItem('renter-wash-draft', washDraft); } catch (e) { }
const washTag = () => 'wash:' + washDraft;

const isFav = id => { try { return localStorage.getItem('fav:' + id) === '1'; } catch (e) { return false; } };
const setFav = (id, on) => { try { on ? localStorage.setItem('fav:' + id, '1') : localStorage.removeItem('fav:' + id); } catch (e) { } };
const heartSvg = on => `<svg width="18" height="18" viewBox="0 0 24 24" fill="${on ? '#FD623C' : 'none'}" stroke="${on ? '#FD623C' : '#9C9286'}" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13z"/></svg>`;

function iconSvg(cat, tint, w = 56, h = 46) {
  if (cat === '카시트') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><path d="M36 16c0-4 4-6 10-6h26c8 0 14 6 14 14v32l12 18c2 4 0 10-6 10H36c-8 0-12-6-12-14V44c0-16 12-28 12-28z" fill="${tint}"/><path d="M44 26h28v26H44z" fill="#fff" opacity=".45"/><path d="M38 66h46" stroke="#2B2723" stroke-width="5" stroke-linecap="round"/></svg>`;
  if (cat === '유아차') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><rect x="18" y="38" width="84" height="30" rx="8" fill="${tint}"/><rect x="28" y="30" width="40" height="9" rx="4" fill="${tint}" opacity=".55"/><path d="M98 32l14-14" stroke="${tint}" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="74" r="8" fill="${tint}"/><circle cx="86" cy="74" r="8" fill="${tint}"/></svg>`;
  if (cat === '아기식탁의자') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><rect x="34" y="26" width="52" height="24" rx="6" fill="${tint}"/><rect x="26" y="18" width="68" height="8" rx="4" fill="${tint}" opacity=".6"/><path d="M40 50 32 84M80 50l8 34M60 50v34" stroke="${tint}" stroke-width="5" stroke-linecap="round"/></svg>`;
  if (cat === '신생아침대') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><rect x="20" y="34" width="80" height="30" rx="6" fill="none" stroke="${tint}" stroke-width="5"/><path d="M34 34v30M48 34v30M62 34v30M76 34v30M88 34v30" stroke="${tint}" stroke-width="3" opacity=".65"/><path d="M24 64l-3 20M96 64l3 20" stroke="${tint}" stroke-width="5" stroke-linecap="round"/></svg>`;
  if (cat === '유아 전동차') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><rect x="18" y="40" width="80" height="30" rx="13" fill="${tint}"/><path d="M32 40V28c0-3 2-5 5-5h24l14 17z" fill="${tint}" opacity=".6"/><circle cx="36" cy="76" r="9" fill="${tint}"/><circle cx="82" cy="76" r="9" fill="${tint}"/><circle cx="36" cy="76" r="3.4" fill="#fff" opacity=".5"/><circle cx="82" cy="76" r="3.4" fill="#fff" opacity=".5"/></svg>`;
  if (cat === '웨건') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><path d="M22 34h62l-7 28H30z" fill="${tint}"/><path d="M30 34v-5h18v5M84 40l18-16" fill="none" stroke="${tint}" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="74" r="8" fill="none" stroke="${tint}" stroke-width="4"/><circle cx="72" cy="74" r="8" fill="none" stroke="${tint}" stroke-width="4"/></svg>`;
  if (cat === '붕붕카') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><path d="M30 56c0-6 4-10 10-10h9l9-10h17c6 0 10 4 10 10v10z" fill="${tint}"/><rect x="22" y="54" width="76" height="13" rx="6.5" fill="${tint}" opacity=".7"/><circle cx="38" cy="73" r="8" fill="${tint}"/><circle cx="82" cy="73" r="8" fill="${tint}"/></svg>`;
  if (cat === '바운서') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><path d="M42 26c0-5 4-8 9-8h18c5 0 9 3 9 8v18H42z" fill="${tint}"/><path d="M38 44h44l10 24H28z" fill="${tint}" opacity=".6"/><path d="M32 68l-8 26M88 68l8 26M60 68v26" stroke="${tint}" stroke-width="5" stroke-linecap="round"/><path d="M60 18v-8" stroke="${tint}" stroke-width="4" stroke-linecap="round"/></svg>`;
  if (cat === '점퍼루') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><path d="M24 78V26M96 78V26M24 30h72" stroke="${tint}" stroke-width="6" stroke-linecap="round"/><path d="M50 30v10M70 30v10" stroke="${tint}" stroke-width="4"/><ellipse cx="60" cy="56" rx="18" ry="14" fill="${tint}"/><path d="M42 56h36" stroke="#fff" stroke-width="3" opacity=".6"/><path d="M32 86h56" stroke="${tint}" stroke-width="6" stroke-linecap="round"/></svg>`;
  if (cat === '쏘서') return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><ellipse cx="60" cy="70" rx="38" ry="12" fill="${tint}" opacity=".45"/><path d="M38 66c0-9 8-15 22-15s22 6 22 15z" fill="${tint}"/><path d="M60 52V32" stroke="${tint}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="26" r="8" fill="${tint}"/><path d="M28 70c4 8 58 8 64 0" fill="none" stroke="${tint}" stroke-width="5" stroke-linecap="round"/></svg>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 120 100"><path d="M22 18a40 40 0 0 1 56 0L50 48Z" fill="${tint}"/><path d="M50 48h44l-8 18H36Z" fill="${tint}" opacity=".55"/><path d="M94 48l10-30h8" fill="none" stroke="${tint}" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="86" r="10" fill="none" stroke="${tint}" stroke-width="5"/><circle cx="90" cy="86" r="10" fill="none" stroke="${tint}" stroke-width="5"/></svg>`;
}

/* ── 상태 ── */
const S = { items: [], rentals: [], washOrders: [], wantedReqs: [] };
let curScr = 'home', prevScr = 'home', askCat = '전체', filter = '전체', query = '', detId = '', sortBy = 'rec', line = '전체';
let detPlan = 2, detWay = 0, detOpts = [true, false, false], washI = 0, washW = 0, washD = 0, rcpRentalId = null;
let saving = false, booted = false, lastSig = null;

function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2300); }
function go(scr) { if (scr === 'pay') prevScr = curScr; curScr = scr; document.querySelectorAll('.scr').forEach(el => el.classList.toggle('on', el.id === 'scr-' + scr)); render(); }

/* ── DB → 화면 모델 ── */
const mapItem = r => ({ id: r.id, cat: r.cat, brand: r.brand, model: r.model, type: r.type, year: r.model_year || '', day: r.day, status: r.status, grade: r.grade || 'A', washed: r.washed || '', photos: r.photos || [] });
const mapRental = r => ({ id: r.id, itemId: r.item_id, days: r.days, base: r.base, disc: r.disc, xFee: r.x_fee, ext: r.ext, delivFee: r.deliv_fee, delivLabel: r.deliv_label, optFee: r.opt_fee, optLabel: r.opt_label, total: r.total, payName: r.pay_name, open: r.open, rating: r.rating || 5, fav: r.fav, startAt: r.start_at ? Date.parse(r.start_at) : Date.now() });
const mapWash = r => ({ id: r.id, itemLabel: r.item_label, wayLabel: r.way_label, day: r.day, total: r.total, photos: r.photos || [] });

async function load() {
  try {
    const [items, rentals, wash] = await Promise.all([SC.list('items', 'created_at.desc,id.desc'), SC.list('rentals', 'created_at.desc,id.desc'), SC.list('wash_orders', 'created_at.desc,id.desc')]);
    const sig = JSON.stringify([items, rentals, wash]);
    if (sig === lastSig && booted) return;   /* 바뀐 게 없으면 다시 그리지 않음(탭 클릭 씹힘 방지) */
    lastSig = sig;
    S.items = items.map(mapItem);
    const phone = auth && auth.phone ? String(auth.phone).replace(/[^0-9]/g, '') : '';
    S.rentals = rentals.filter(r => !phone || String(r.renter_phone || '').replace(/[^0-9]/g, '') === phone).map(mapRental);
    S.washOrders = wash.filter(w => !phone || String(w.renter_phone || '').replace(/[^0-9]/g, '') === phone).map(mapWash);
    if (!detId && S.items.length) detId = S.items[0].id;
    if (curScr === 'home' || curScr === 'detail' || curScr === 'receipt') render();
  } catch (e) {
    console.error(e);
    toast('서버에서 목록을 못 불러왔어요. 잠시 뒤 다시 열어 주세요.');
  }
}

/* ── 렌더: 홈 ── */
function renderHome() {
  const who = (auth && (auth.nickname || auth.name)) || '';
  if (auth && auth.name) $('renter-chip').textContent = `${who} 님 · ${auth.area}`;
  $('ask-line').innerHTML = LINES.map(l => `<button class="pill ${line === l.id ? 'on' : ''}" style="min-height:48px;font-size:12px;padding:6px 3px${l.id === '전체' ? ';grid-column:1/-1' : ''}" data-line="${l.id}"><b style="font-weight:700">${l.name}</b><span>${l.sub}</span></button>`).join('');
  const chipCats = line === '리보카 Bounce' ? ['전체'].concat(BOUNCE_CATS) : RIDE_CATS;
  if (chipCats.indexOf(askCat) < 0) askCat = '전체';
  $('ask-cat').dataset.line = line;
  $('ask-cat').innerHTML = chipCats.map(c => `<button class="pill ${askCat === c ? 'on' : ''}" style="min-height:44px;font-size:12.5px" data-acat="${c}">${c}</button>`).join('');
  const typeOpts = line === '리보카 Bounce' ? (askCat === '전체' ? ['전체'].concat(BOUNCE_CATS) : ['전체', askCat])
    : askCat === '카시트' ? ['카시트']
    : askCat === '유모차' ? ['전체', '휴대용', '절충형', '디럭스', '쌍둥이']
    : askCat === '전체' ? TYPES : ['전체', askCat];
  if (!typeOpts.includes(filter)) filter = typeOpts[0];
  $('ask-type-wrap').style.display = 'block';
  $('ask-types').innerHTML = typeOpts.map(t => `<button class="chip ${t === filter ? 'on' : ''}" data-f="${t}">${t}</button>`).join('');
  $('ask-days').innerHTML = PLANS.map((p, i) => `<button class="pill ${p.x ? 'x' : ''} ${i === detPlan ? 'on' : ''}" style="min-height:44px;font-size:12px" data-aplan="${i}">${plabel(p)}</button>`).join('');
  $('ask-xnote').style.display = PLANS[detPlan].x ? 'block' : 'none';

  const q = query.trim().toLowerCase();
  const list = S.items.filter(it => it.status === 'ready' && (askCat === '전체' || it.cat === askCat) && (line === '전체' || LINE_OF(it.cat) === line) && (filter === '전체' || it.type === filter) && (!q || (it.brand + ' ' + it.model + ' ' + it.cat).toLowerCase().includes(q)));
  if (sortBy === 'low') list.sort((a, b) => a.day - b.day);
  else if (sortBy === 'new') list.sort((a, b) => String(b.washed || '').localeCompare(String(a.washed || '')));
  const curPlan = PLANS[detPlan], curDays = pdays(curPlan);
  const lineHead = (askCat === '전체' ? (line === '전체' ? '전체 라인' : line) : (line === '전체' ? askCat : `${line} · ${askCat}`));
  $('home-res-title').textContent = (askCat === '전체' && line === '전체') ? '리보카 Ride · 지금 바로 대여 가능' : `${lineHead} · ${curPlan.x ? '급행 ' + curDays + '일' : curDays + '일'} 기준`;
  $('home-count').textContent = list.length + '대';
  document.querySelectorAll('#sortbar .seg').forEach(b => b.classList.toggle('on', b.dataset.sort === sortBy));

  if (list.length) {
    $('home-list').innerHTML = list.map(it => {
      const tone = TONE[it.type] || TONE['휴대용'];
      const est = curPlan.x ? it.day * curDays * 2 : Math.round(it.day * curDays * (1 - curPlan.o / 100));
      const ph = it.photos && it.photos.length ? `<img src="${esc(it.photos[0])}" alt="">` : iconSvg(it.cat, tone[0]);
      return `<div class="item-wrap">
        <button class="item" data-open-det="${it.id}">
          <div class="item-illus" style="background:${tone[1]}">${ph}</div>
          <div class="item-main">
            <div class="item-name">${esc(it.brand)} ${esc(it.model)}</div>
            <div class="item-meta">${lineTag(it.cat)} · ${esc(it.cat)}${it.type && it.type !== it.cat ? ' · ' + esc(it.type) : ''} · ${it.year ? it.year + '년식' : '연식 미상'}</div>
            <div class="tag-badge">케어 인증 ${esc(it.grade)}등급 · ${esc(it.washed || today())} 세척</div>
            <div class="item-price"><b>${won(est)}</b><span>${curPlan.x ? '급행 ' + curDays + '일' : ' ' + curDays + '일 대여료'}</span></div>
          </div>
        </button>
        <button class="favbtn" data-fav="${it.id}" aria-label="찜하기">${heartSvg(isFav(it.id))}</button>
      </div>`;
    }).join('');
  } else {
    $('home-list').innerHTML = `<div class="empty">
      <div class="empty-t">찾으시는 조건의 제품이 아직 입고 대기 중이에요</div>
      <div class="empty-s">원하시는 모델을 남겨 주시면 케어센터 입고 시 우선 연결해 드려요.</div>
      <button id="req-wanted-btn" class="btn-dark">입고 요청 남기기</button>
    </div>`;
  }

  let myHtml = '';
  if (S.rentals.length || S.washOrders.length) {
    myHtml += `<div class="my-box"><div class="my-title">이용현황</div>`;
    S.rentals.slice().reverse().forEach(r => {
      const it = S.items.find(x => x.id === r.itemId) || { brand: '제품', model: '' };
      if (r.open) {
        let dline = '';
        if (r.startAt) {
          const end = r.startAt + r.days * 86400000, left = Math.ceil((end - Date.now()) / 86400000);
          dline = `<span class="pip ${left <= 3 ? 'warn' : ''}">${left >= 0 ? 'D-' + left : '반납 지남'}</span>`;
        }
        myHtml += `<div class="card-box">
          <div class="row"><b>${esc(it.brand)} ${esc(it.model)} (${r.days}일)</b>${dline || '<span class="pip">예약됨</span>'}</div>
          <div style="font-size:12px;color:var(--mute)">${r.startAt ? '반납 예정 ' + dayOf(r.startAt + r.days * 86400000) + ' · ' : ''}예상 자동결제 ${won(r.total)} · ${esc(r.payName)}</div>
          <button class="btn-soft" data-ret-done="${r.id}">반납하기 · 자동결제 영수증 보기</button>
        </div>`;
      } else {
        myHtml += `<button class="card-box" data-open-rcp="${r.id}" style="text-align:left;width:100%;background:var(--mint-bg);border:1px dashed var(--mint);box-shadow:none">
          <div class="row"><b style="color:var(--mint-dk)">${esc(it.brand)} ${esc(it.model)} · 반납·결제 완료</b><span style="font-size:12.5px;font-weight:700;color:var(--mint-dk);white-space:nowrap">영수증 ›</span></div>
          <div style="font-size:12px;color:var(--mint-dk)">자동결제 ${won(r.total)} · 보증금 보류 해제</div>
        </button>`;
      }
    });
    S.washOrders.slice(-1).forEach(w => {
      const phs = w.photos || [];
      myHtml += `<div class="card-box" style="background:var(--care-bg);border:1px dashed #BFE3C9;box-shadow:none">
        <div class="row"><b style="color:var(--care-dk)">리보카 Care · ${esc(w.itemLabel)} 세척</b><span style="font-size:12px;font-weight:700;color:var(--care-dk);white-space:nowrap">${esc(w.day)} 수거</span></div>
        <div style="font-size:12px;color:var(--care-dk)">${esc(w.wayLabel)} · 세척 후 ${won(w.total)} 자동결제</div>
        ${phs.length ? `<div class="ph-strip" style="margin-top:2px">${phs.map(u => `<img src="${esc(u)}" alt="">`).join('')}</div>` : ''}
      </div>`;
    });
    myHtml += `</div>`;
  }
  $('home-my-rentals').innerHTML = myHtml;
}

/* ── 렌더: 상세 ── */
function renderDetail() {
  const it = S.items.find(x => x.id === detId) || S.items[0];
  if (!it) { $('det-title').textContent = '불러오는 중…'; return; }
  detId = it.id;
  const tone = TONE[it.type] || TONE['휴대용'];
  $('det-hero').style.background = tone[1];
  $('det-illus').innerHTML = it.photos && it.photos.length
    ? `<img src="${esc(it.photos[0])}" alt="" style="width:100%;height:100%;object-fit:cover">`
    : iconSvg(it.cat, tone[0], 156, 128);
  $('det-sub').innerHTML = `${lineTag(it.cat)} · ${esc(it.cat)}${it.type && it.type !== it.cat ? ' · ' + esc(it.type) : ''} · ${it.year ? it.year + '년식' : '연식 미상'}`;
  $('det-title').textContent = `${it.brand} ${it.model}`;
  $('det-price').innerHTML = `<b>하루 ${won(it.day)}</b><span>· 케어센터 인증</span>`;
  $('det-grade').textContent = (it.grade || 'A') + '등급';
  $('det-fav').innerHTML = heartSvg(isFav(it.id));
  $('det-checks').innerHTML = INSPECT.map(c => `<div class="ck-i"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2F9447" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>${c}</div>`).join('');
  $('det-washed').textContent = `${it.washed || today()} 마지막 케어 완료 · 케어센터 검수 통과`;
  $('det-plans').innerHTML = PLANS.map((p, i) => `<button class="pill ${p.x ? 'x' : ''} ${i === detPlan ? 'on' : ''}" data-dplan="${i}">${plabel(p)}<span>${psub(p)}</span></button>`).join('');
  const xd = $('det-xdays');
  xd.classList.toggle('on', !!PLANS[detPlan].x);
  if (PLANS[detPlan].x) xd.querySelectorAll('.xb').forEach(b => b.classList.toggle('on', +b.dataset.xd === xDays));
  $('det-ways').innerHTML = WAYS.map((w, i) => `<button class="pill ${i === detWay ? 'on' : ''}" data-dway="${i}">${w.label}<span>${w.sub}</span></button>`).join('');
  $('det-opts').innerHTML = OPTS.map((o, i) => `<button class="opt ${detOpts[i] ? 'on' : ''}" data-dopt="${i}"><span class="bx">${detOpts[i] ? '✓' : ''}</span><span style="flex:1;text-align:left">${o.label}</span><span style="font-weight:700;font-family:var(--mono);font-size:13px">${won(o.p)}</span></button>`).join('');
  const cur = PLANS[detPlan], way = WAYS[detWay], curDays = pdays(cur);
  const base = it.day * curDays, disc = cur.x ? 0 : base * cur.o / 100, xFee = cur.x ? base : 0;
  const opt = OPTS.reduce((s, o, i) => s + (detOpts[i] ? o.p : 0), 0), total = base - disc + xFee + CARE_FEE + way.fee + opt, dep = DEPOSIT[it.type] || 50000;
  const discRow = cur.ext ? '연장 할인 10%' : '장기 할인';
  const careRow = cur.ext ? '케어비 1회 부과 (연장 포함)' : '케어비 (반납 후 검수·세척)';
  $('det-sum').innerHTML = `<div class="sum-t">예상 요금</div>
    <div class="row"><span>대여료 ${won(it.day)} × ${curDays}일</span><span>${won(base)}</span></div>
    ${cur.x ? `<div class="row xx"><span>급행 할증 (2배)</span><span>+${won(xFee)}</span></div>` : ''}
    ${disc ? `<div class="row disc"><span>${discRow}</span><span>-${won(disc)}</span></div>` : ''}
    <div class="row"><span>${careRow}</span><span>${won(CARE_FEE)}</span></div>
    <div class="row"><span>${way.fee ? '배송·회수비 (왕복)' : '배송·회수비 (방문 수령 면제)'}</span><span>${won(way.fee)}</span></div>
    ${opt ? `<div class="row"><span>함께 빌리기</span><span>${won(opt)}</span></div>` : ''}
    <div class="row tot"><span>반납 후 자동결제</span><span>${won(total)}</span></div>
    <div class="row note"><span>보증금 ${won(dep)}</span><span>결제 아님 · 카드 한도만 보류</span></div>`;
  const pm = methods[selPay] || methods[0];
  $('det-pay-name').textContent = `${pm.name} · 자동결제`;
  $('det-book-main').textContent = cur.x ? `급행 ${curDays}일 예약하기` : cur.ext ? `연장 30일 예약하기` : `${curDays}일 예약하기`;
  $('det-book-sub').textContent = `지금 결제 0원 · 반납 후 ${won(total)} 자동결제`;
}

/* ── 렌더: 결제수단 ── */
function renderPay() {
  $('pay-list').innerHTML = methods.map((m, i) => `<button class="pm ${i === selPay ? 'on' : ''}" data-psel="${i}">
    <span class="mark" style="background:${m.bg}">${esc(m.mark)}</span>
    <span style="flex:1;min-width:0"><span class="nm">${esc(m.name)}</span><span class="nt">${esc(m.note)}</span></span>
    <span class="def">${i === selPay ? '기본' : ''}</span>
  </button>`).join('');
}

/* ── 렌더: 영수증 ── */
function renderReceipt() {
  const r = S.rentals.find(x => x.id === rcpRentalId) || S.rentals[S.rentals.length - 1];
  if (!r) { $('rcp-total').textContent = '0원'; return; }
  rcpRentalId = r.id;
  const it = S.items.find(x => x.id === r.itemId) || { brand: '유모차', model: '', type: '휴대용' };
  $('rcp-sub').textContent = `${it.brand} ${it.model} · ${r.days}일 대여 · 반납 검수 통과`;
  $('rcp-total').textContent = won(r.total);
  $('rcp-lines').innerHTML = `<div class="row"><span>대여료</span><span>${won(r.base)}</span></div>
    ${r.xFee ? `<div class="row xx"><span>급행 할증 (2배)</span><span>+${won(r.xFee)}</span></div>` : ''}
    ${r.disc ? `<div class="row disc"><span>${r.ext ? '연장 할인 10%' : '장기 할인'}</span><span>-${won(r.disc)}</span></div>` : ''}
    <div class="row"><span>케어비</span><span>${won(CARE_FEE)}</span></div>
    <div class="row"><span>${esc(r.delivLabel)}</span><span>${won(r.delivFee)}</span></div>
    ${r.optFee ? `<div class="row"><span>함께 빌리기 · ${esc(r.optLabel)}</span><span>${won(r.optFee)}</span></div>` : ''}
    <div class="row tot"><span>결제 금액</span><span>${won(r.total)}</span></div>
    <div class="row note"><span>${esc(r.payName)}</span><span>일시불</span></div>`;
  const dep = DEPOSIT[it.type] || 50000;
  $('rcp-dep').innerHTML = `<span><b>보증금 ${won(dep)}</b> 보류 해제</span><span style="font-size:11.5px">카드사에 따라 1~3일</span>`;
  const stars = r.rating || 5;
  $('rcp-stars').innerHTML = [1, 2, 3, 4, 5].map(n => `<button data-rstar="${n}" style="width:42px;height:42px;background:transparent;padding:0"><svg width="30" height="30" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="${n <= stars ? '#E5A93C' : '#EFE6DA'}"/></svg></button>`).join('');
  const favBtn = $('rcp-fav');
  if (stars === 5) { favBtn.style.display = 'inline-block'; favBtn.textContent = r.fav ? '단골 제품으로 저장됨' : '이 제품 다음에 또 빌리기'; favBtn.style.background = r.fav ? 'var(--mint-dk)' : '#fff'; favBtn.style.color = r.fav ? '#fff' : 'var(--mint-dk)'; }
  else { favBtn.style.display = 'none'; }
  const wo = S.washOrders.length ? S.washOrders[S.washOrders.length - 1] : null;
  const wph = wo && wo.photos ? wo.photos : [];
  const boxEl = $('rcp-wash-photos');
  if (wph.length) {
    boxEl.classList.add('on');
    boxEl.innerHTML = `<div class="t">맡기신 물건 사진 ${wph.length}장</div><div class="ph-strip">${wph.map(u => `<img src="${esc(u)}" alt="">`).join('')}</div>`;
  } else { boxEl.classList.remove('on'); boxEl.innerHTML = ''; }
}

/* ── 렌더: 세척 사진/예약 ── */
function renderWashPhotos() {
  const tag = washTag(), list = SC.photos.list(tag);
  const lab = WASH_ITEMS[washI].label + ' 상태';
  $('wash-photo-cap').textContent = WASH_ITEMS[washI].label === '유모차+카시트' ? '유모차·카시트 상태' : lab;
  $('wash-photo-n').textContent = list.length + '/' + PH_MAX;
  const tiles = list.map(o => `<div class="ph-t"><img src="${o.dataUrl}" alt=""><span class="ph-lb">${esc(o.label || lab)}</span><button class="ph-x" data-phdel="${o._k}" aria-label="사진 지우기">×</button></div>`).join('');
  const room = list.length < PH_MAX;
  $('wash-photos').innerHTML = tiles + (room ? `<label class="ph-add"><input type="file" accept="image/*" data-phadd="${tag}">
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#B1383A" stroke-width="1.7" stroke-linejoin="round"><path d="M3.5 8.6h3.1L8 6.4h8l1.4 2.2h3.1v10.2h-17z"/><circle cx="12" cy="13.6" r="3.3"/></svg>
    <span>사진 올리기</span></label>` : '');
}
function renderWash() {
  $('wash-items').innerHTML = WASH_ITEMS.map((x, k) => `<button class="pill coral ${k === washI ? 'on' : ''}" data-wi="${k}">${x.label}<span>${won(x.p)}</span></button>`).join('');
  $('wash-ways').innerHTML = WASH_WAYS.map((x, k) => `<button class="pill coral ${k === washW ? 'on' : ''}" data-ww="${k}">${x.label}<span>${x.sub}</span></button>`).join('');
  $('wash-days').innerHTML = WASH_DAYS.map((x, k) => `<button class="pill coral ${k === washD ? 'on' : ''}" data-wd="${k}">${x.label}<span>${x.sub}</span></button>`).join('');
  renderWashPhotos();
  const it = WASH_ITEMS[washI], w = WASH_WAYS[washW], pm = methods[selPay] || methods[0], total = it.p + w.fee;
  $('wash-sum').innerHTML = `<div class="row"><span>${it.label} 분해 세척·살균</span><span>${won(it.p)}</span></div>
    <div class="row"><span>${w.fee ? '수거·배달비 (왕복)' : '수거·배달비 (직접 방문 면제)'}</span><span>${won(w.fee)}</span></div>
    <div class="row tot"><span>세척 후 자동결제</span><span>${won(total)}</span></div>
    <div class="row note"><span>${esc(pm.name)} · 세척을 마치고 돌려드린 뒤 결제돼요</span></div>`;
  $('wash-book').textContent = `세척 예약하기 · ${won(total)}`;
}

function render() {
  if (curScr === 'home') renderHome();
  else if (curScr === 'detail') renderDetail();
  else if (curScr === 'pay') renderPay();
  else if (curScr === 'receipt') renderReceipt();
  else if (curScr === 'wash') renderWash();
}

/* ── 사진 붙이기 ── */
document.addEventListener('change', e => {
  const t = e.target;
  const tag = t && t.dataset ? t.dataset.phadd : null;
  if (!tag) return;
  const f = t.files && t.files[0];
  try { t.value = ''; } catch (err) { }
  if (!f) return;
  const label = WASH_ITEMS[washI].label + ' 상태';
  const msg = $('wash-photo-msg');
  msg.textContent = ''; msg.classList.remove('on');
  SC.readPhoto(f, (err, res) => {
    if (err) { msg.textContent = err; msg.classList.add('on'); return; }
    const r = SC.photos.add(tag, { dataUrl: res.dataUrl, w: res.w, h: res.h, at: Date.now(), label: label }, PH_MAX);
    if (r === 'full') { msg.textContent = '사진은 최대 ' + PH_MAX + '장까지 붙일 수 있어요.'; msg.classList.add('on'); return; }
    renderWashPhotos();
    toast('사진을 붙였어요.');
  });
});

/* ── 클릭 처리 ── */
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;

  if (d.phdel) { SC.photos.del(d.phdel); renderWashPhotos(); return; }
  if (d.line) {
    if (d.line === '리보카 Care') { go('wash'); return; }
    if (d.line === '리보카 Share') { location.href = 'supplier.html'; return; }
    line = d.line; renderHome(); return;
  }
  if (d.acat) { askCat = d.acat; renderHome(); return; }
  if (d.aplan !== undefined) { detPlan = +d.aplan; renderHome(); return; }
  if (d.xd) { xDays = +d.xd; renderDetail(); return; }
  if (d.f) { filter = d.f; renderHome(); return; }
  if (d.sort) { sortBy = d.sort; renderHome(); return; }
  if (d.fav) { const id = d.fav; setFav(id, !isFav(id)); renderHome(); toast(isFav(id) ? '찜한 제품에 담았어요.' : '찜을 풀었어요.'); return; }
  if (d.detfav) { setFav(detId, !isFav(detId)); renderDetail(); toast(isFav(detId) ? '찜한 제품에 담았어요.' : '찜을 풀었어요.'); return; }
  if (b.id === 'ask-submit') { $('home-results').scrollIntoView({ behavior: 'smooth' }); toast('조건에 맞는 케어 완료 제품을 모았어요!'); return; }

  if (b.id === 'req-wanted-btn') {
    if (!auth) { go('login'); return; }
    b.disabled = true;
    try {
      await SC.insert('wanted_reqs', { id: uid('q'), renter: auth.name || '', renter_phone: auth.phone || '', cat: askCat, type: filter, days: pdays(PLANS[detPlan]), query: query.trim(), matched: false });
      toast('입고 요청이 접수됐어요!');
    } catch (err) { toast('요청을 보내지 못했어요.'); }
    b.disabled = false; return;
  }

  if (b.id === 'go-wash') { go('wash'); return; }
  if (d.openDet) { detId = d.openDet; detWay = 0; detOpts = [true, false, false]; go('detail'); return; }
  if (b.id === 'det-back') { go('home'); return; }
  if (d.dplan !== undefined) { detPlan = +d.dplan; renderDetail(); return; }
  if (d.dway !== undefined) { detWay = +d.dway; renderDetail(); return; }
  if (d.dopt !== undefined) { detOpts[+d.dopt] = !detOpts[+d.dopt]; renderDetail(); return; }
  if (b.id === 'det-pay-btn' || b.id === 'rcp-chg-pay') { go('pay'); return; }
  if (b.id === 'pay-back') { go(prevScr || 'detail'); return; }
  if (d.psel !== undefined) { selPay = +d.psel; savePay(); renderPay(); toast('기본 결제수단을 바꿨어요.'); return; }
  if (b.id === 'pay-add-toggle') { $('pay-add-form').style.display = 'flex'; $('pay-new-name').focus(); return; }
  if (b.id === 'pay-add-cancel') { $('pay-add-form').style.display = 'none'; return; }

  if (b.id === 'det-book') {
    const it = S.items.find(x => x.id === detId); if (!it || saving) return;
    if (!auth || !auth.phone) { toast('먼저 로그인해 주세요.'); go('login'); return; }
    saving = true; b.disabled = true;
    const cur = PLANS[detPlan], way = WAYS[detWay], pm = methods[selPay] || methods[0], curDays = pdays(cur);
    const base = it.day * curDays, disc = cur.x ? 0 : base * cur.o / 100, xFee = cur.x ? base : 0;
    const optFee = OPTS.reduce((s, o, i) => s + (detOpts[i] ? o.p : 0), 0);
    const optLabel = OPTS.filter((_, i) => detOpts[i]).map(o => o.label).join(', ');
    const total = base - disc + xFee + CARE_FEE + way.fee + optFee;
    try {
      await SC.insert('rentals', {
        id: uid('r'), item_id: it.id, renter: auth.name || '', renter_phone: auth.phone || '', renter_area: auth.area || '',
        days: curDays, base: base, disc: Math.round(disc), x_fee: xFee, ext: !!cur.ext,
        deliv_fee: way.fee, deliv_label: way.label, opt_fee: optFee, opt_label: optLabel,
        total: Math.round(total), pay_name: pm.name, open: true, rating: 5, fav: false, start_at: new Date().toISOString()
      });
      await SC.update('items', it.id, { status: 'rented' });
      toast('예약 완료! 케어센터에서 배송해 드릴게요.');
      await load(); go('home');
    } catch (err) { console.error(err); toast('예약을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); }
    saving = false; b.disabled = false; return;
  }

  if (d.retDone) {
    const r = S.rentals.find(x => x.id === d.retDone); if (!r || saving) return;
    saving = true; b.disabled = true;
    try {
      await SC.update('rentals', r.id, { open: false });
      if (r.itemId) await SC.update('items', r.itemId, { status: 'ready' });
      rcpRentalId = r.id;
      await load();
      toast('반납 및 자동결제가 완료됐어요!');
      go('receipt');
    } catch (err) { console.error(err); toast('반납 처리를 저장하지 못했어요.'); }
    saving = false; b.disabled = false; return;
  }

  if (d.openRcp) { rcpRentalId = d.openRcp; go('receipt'); return; }
  if (d.rstar) {
    const r = S.rentals.find(x => x.id === rcpRentalId); if (!r) return;
    r.rating = +d.rstar; renderReceipt();
    SC.update('rentals', r.id, { rating: r.rating }).catch(() => { });
    return;
  }
  if (b.id === 'rcp-fav') {
    const r = S.rentals.find(x => x.id === rcpRentalId); if (!r) return;
    r.fav = !r.fav; renderReceipt();
    SC.update('rentals', r.id, { fav: r.fav }).catch(() => { });
    return;
  }
  if (b.id === 'rcp-done') { go('home'); return; }
  if (b.id === 'wash-back') { askCat = '전체'; go('home'); return; }
  if (d.wi !== undefined) { washI = +d.wi; renderWash(); return; }
  if (d.ww !== undefined) { washW = +d.ww; renderWash(); return; }
  if (d.wd !== undefined) { washD = +d.wd; renderWash(); return; }

  if (b.id === 'wash-book') {
    if (saving) return;
    if (!auth || !auth.phone) { toast('먼저 로그인해 주세요.'); go('login'); return; }
    saving = true; b.disabled = true;
    const it = WASH_ITEMS[washI], w = WASH_WAYS[washW], day = WASH_DAYS[washD];
    const id = uid('w');
    try {
      const pend = SC.photos.list(washTag());
      const urls = [];
      for (let i = 0; i < pend.length; i++) {
        try { urls.push(await SC.uploadDataUrl('wash/' + id, pend[i].dataUrl)); } catch (e) { console.warn('사진 업로드 실패', e); }
      }
      await SC.insert('wash_orders', {
        id: id, renter: auth.name || '', renter_phone: auth.phone || '',
        item_label: '리보카 Care · ' + it.label + ' 분해 세척', way_label: w.label, day: `${day.label}(${day.sub})`,
        total: it.p + w.fee, status: 'requested', photos: urls
      });
      SC.photos.delTag(washTag());
      washDraft = 'd' + uid();
      try { sessionStorage.setItem('renter-wash-draft', washDraft); } catch (e) { }
      const msg = $('wash-photo-msg'); msg.textContent = ''; msg.classList.remove('on');
      askCat = '전체';
      await load();
      toast('단독 세척 예약이 접수됐어요!');
      go('home');
    } catch (err) { console.error(err); toast('세척 예약을 저장하지 못했어요.'); }
    saving = false; b.disabled = false; return;
  }

  if (d.reset) { askCat = '전체'; filter = '전체'; line = '전체'; query = ''; sortBy = 'rec'; detPlan = 2; $('q-search').value = ''; await load(); toast('서버의 최신 목록으로 새로 불러왔어요.'); return; }
  if (d.logout) { auth = null; saveAuth(); go('login'); toast('로그아웃했어요.'); return; }
});

/* ── 로그인 ── */
async function doLogin(name, phone, area, nickname) {
  try {
    const row = await SC.findPerson('renters', phone);
    const nick = String(nickname || (row && row.nickname) || '').trim();
    if (row) {
      await SC.update('renters', row.id, { name: name, area: area });
      auth = { name: name, phone: phone, area: area, nickname: nick, id: row.id };
    } else {
      const row2 = await SC.insert('renters', { id: uid('u'), name: name, phone: phone, area: area, history: '신규 가입', status: '신규', cls: 'b-wait' });
      auth = { name: name, phone: phone, area: area, nickname: nick, id: row2 ? row2.id : '' };
    }
    saveAuth();
    if (nick && auth.id) SC.saveNickname('renters', auth.id, nick).catch(() => { });   /* DB에 컬럼이 있으면 함께 저장 */
    await load();
    go('home');
    toast(`${nick || name} 님으로 로그인했어요!`);
  } catch (e) {
    console.error(e);
    toast('로그인 정보를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }
}
$('login-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('auth-name').value.trim(), phone = $('auth-phone').value.trim();
  const area = $('auth-area').value.trim(), nickname = ($('auth-nick').value || '').trim();
  if (!name || !phone || !area) return;
  doLogin(name, phone, area, nickname);
});
$('demo-login-btn').addEventListener('click', () => { doLogin('정세훈', '010-8858-0399', '창원 의창구 팔용동', '세훈아빠'); });
$('q-search').addEventListener('input', e => { query = e.target.value; renderHome(); });
$('pay-add-form').addEventListener('submit', e => {
  e.preventDefault(); const name = $('pay-new-name').value.trim(); if (!name) return;
  methods.push({ name: name, note: '등록된 자동결제 수단', mark: 'NEW', bg: '#149BA6' }); selPay = methods.length - 1;
  $('pay-new-name').value = ''; $('pay-add-form').style.display = 'none'; savePay(); renderPay(); toast('새 결제수단을 등록했어요.');
});

/* ── 시작 ── */
SC.watch(() => load());
(async () => {
  if (!detId) detId = '';
  curScr = auth && auth.name ? 'home' : 'login';
  document.querySelectorAll('.scr').forEach(el => el.classList.toggle('on', el.id === 'scr-' + curScr));
  await load();
  render();
  booted = true;
})();
}
