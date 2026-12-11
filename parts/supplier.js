/* =====================================================================
   공급자 앱 (supplier.html) — Supabase 연동판
   내 제품 등록·사진 업로드·상태 토글·정산 장부가 DB에 저장됩니다.
   ===================================================================== */
{
const AUTH_KEY = 'stroller-supplier-auth-v1';
const $ = id => document.getElementById(id);
const won = SC.won, num = SC.num, esc = SC.esc, uid = SC.uid;
const TONE = { 휴대용: ['#94932A', '#EEEECE'], 절충형: ['#7E7E6B', '#E6E6D6'], 디럭스: ['#6F6E1E', '#F0F0DF'], 쌍둥이: ['#292920', '#E6E6D6'], 카시트: ['#94932A', '#F5F5ED'], 유아차: ['#8A6A3C', '#F7F0E4'], 아기식탁의자: ['#7A6E8E', '#F1EEF7'], 신생아침대: ['#5E7F86', '#EAF2F3'], '유아 전동차': ['#B1383A', '#F5E8E8'], '웨건': ['#5E7F86', '#EAF2F3'], '붕붕카': ['#B9892F', '#FDF4E1'], '바운서': ['#7A6E8E', '#F1EEF7'], '점퍼루': ['#8A6A3C', '#F7F0E4'], '쏘서': ['#5E86B5', '#EBF2FB'] };
/* 서비스 메뉴: 리보카 Ride(타는 것) · 리보카 Bounce(흔들고 뛰는 것) · 리보카 Care(세척만 맡기기) · 리보카 Share(맡기고 수익 받기) */
const BOUNCE_CATS = ['바운서', '점퍼루', '쏘서'];
const LINE_OF = cat => (BOUNCE_CATS.indexOf(cat) >= 0 ? '리보카 Bounce' : '리보카 Ride');
const PH_MAX = 4;

let auth = null;
try { auth = JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (e) { }
const saveAuth = () => { try { if (auth) localStorage.setItem(AUTH_KEY, JSON.stringify(auth)); else localStorage.removeItem(AUTH_KEY); } catch (e) { } };

const S = { items: [], rentals: [] };
let sheetTag = null, saving = false, booted = false, lastSig = null;

function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2300); }

function illSvg(type, cat) {
  const tone = TONE[type] || TONE['휴대용'];
  const inner = cat === '카시트'
    ? `<svg width="52" height="44" viewBox="0 0 120 100"><path d="M36 16c0-4 4-6 10-6h26c8 0 14 6 14 14v32l12 18c2 4 0 10-6 10H36c-8 0-12-6-12-14V44c0-16 12-28 12-28z" fill="${tone[0]}"/><path d="M44 26h28v26H44z" fill="#fff" opacity=".45"/><path d="M38 66h46" stroke="#2B2723" stroke-width="5" stroke-linecap="round"/></svg>`
    : cat === '유아차'
      ? `<svg width="52" height="44" viewBox="0 0 120 100"><rect x="18" y="38" width="84" height="30" rx="8" fill="${tone[0]}"/><rect x="28" y="30" width="40" height="9" rx="4" fill="${tone[0]}" opacity=".55"/><path d="M98 32l14-14" stroke="${tone[0]}" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="74" r="8" fill="${tone[0]}"/><circle cx="86" cy="74" r="8" fill="${tone[0]}"/></svg>`
      : cat === '아기식탁의자'
        ? `<svg width="52" height="44" viewBox="0 0 120 100"><rect x="34" y="26" width="52" height="24" rx="6" fill="${tone[0]}"/><rect x="26" y="18" width="68" height="8" rx="4" fill="${tone[0]}" opacity=".6"/><path d="M40 50 32 84M80 50l8 34M60 50v34" stroke="${tone[0]}" stroke-width="5" stroke-linecap="round"/></svg>`
        : cat === '신생아침대'
          ? `<svg width="52" height="44" viewBox="0 0 120 100"><rect x="20" y="34" width="80" height="30" rx="6" fill="none" stroke="${tone[0]}" stroke-width="5"/><path d="M34 34v30M48 34v30M62 34v30M76 34v30M88 34v30" stroke="${tone[0]}" stroke-width="3" opacity=".65"/><path d="M24 64l-3 20M96 64l3 20" stroke="${tone[0]}" stroke-width="5" stroke-linecap="round"/></svg>`
          : cat === '유아 전동차'
            ? `<svg width="52" height="44" viewBox="0 0 120 100"><rect x="18" y="40" width="80" height="30" rx="13" fill="${tone[0]}"/><path d="M32 40V28c0-3 2-5 5-5h24l14 17z" fill="${tone[0]}" opacity=".6"/><circle cx="36" cy="76" r="9" fill="${tone[0]}"/><circle cx="82" cy="76" r="9" fill="${tone[0]}"/></svg>`
            : cat === '웨건'
              ? `<svg width="52" height="44" viewBox="0 0 120 100"><path d="M22 34h62l-7 28H30z" fill="${tone[0]}"/><path d="M30 34v-5h18v5M84 40l18-16" fill="none" stroke="${tone[0]}" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="74" r="8" fill="none" stroke="${tone[0]}" stroke-width="4"/><circle cx="72" cy="74" r="8" fill="none" stroke="${tone[0]}" stroke-width="4"/></svg>`
              : cat === '붕붕카'
                ? `<svg width="52" height="44" viewBox="0 0 120 100"><path d="M30 56c0-6 4-10 10-10h9l9-10h17c6 0 10 4 10 10v10z" fill="${tone[0]}"/><rect x="22" y="54" width="76" height="13" rx="6.5" fill="${tone[0]}" opacity=".7"/><circle cx="38" cy="73" r="8" fill="${tone[0]}"/><circle cx="82" cy="73" r="8" fill="${tone[0]}"/></svg>`
                : cat === '바운서'
                  ? `<svg width="52" height="44" viewBox="0 0 120 100"><path d="M42 26c0-5 4-8 9-8h18c5 0 9 3 9 8v18H42z" fill="${tone[0]}"/><path d="M38 44h44l10 24H28z" fill="${tone[0]}" opacity=".6"/><path d="M32 68l-8 26M88 68l8 26M60 68v26" stroke="${tone[0]}" stroke-width="5" stroke-linecap="round"/></svg>`
                  : cat === '점퍼루'
                    ? `<svg width="52" height="44" viewBox="0 0 120 100"><path d="M24 78V26M96 78V26M24 30h72" stroke="${tone[0]}" stroke-width="6" stroke-linecap="round"/><ellipse cx="60" cy="56" rx="18" ry="14" fill="${tone[0]}"/><path d="M32 86h56" stroke="${tone[0]}" stroke-width="6" stroke-linecap="round"/></svg>`
                    : cat === '쏘서'
                      ? `<svg width="52" height="44" viewBox="0 0 120 100"><ellipse cx="60" cy="70" rx="38" ry="12" fill="${tone[0]}" opacity=".45"/><path d="M38 66c0-9 8-15 22-15s22 6 22 15z" fill="${tone[0]}"/><path d="M60 52V32" stroke="${tone[0]}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="26" r="8" fill="${tone[0]}"/></svg>`
                      : `<svg width="52" height="44" viewBox="0 0 120 100"><path d="M22 18a40 40 0 0 1 56 0L50 48Z" fill="${tone[0]}"/><path d="M50 48h44l-8 18H36Z" fill="${tone[0]}" opacity=".55"/><path d="M94 48l10-30h8" fill="none" stroke="${tone[0]}" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="86" r="10" fill="none" stroke="${tone[0]}" stroke-width="5"/><circle cx="90" cy="86" r="10" fill="none" stroke="${tone[0]}" stroke-width="5"/></svg>`;
  return { bg: tone[1], inner: inner };
}

const myPhone = () => String((auth && auth.phone) || '').replace(/[^0-9]/g, '');
const myItems = () => S.items.filter(it => (auth && auth.id && it.supplier_id === auth.id) || (myPhone() && String(it.phone || '').replace(/[^0-9]/g, '') === myPhone()));

async function load() {
  try {
    const [items, rentals] = await Promise.all([SC.list('items', 'created_at.desc,id.desc'), SC.list('rentals', 'created_at.desc,id.desc')]);
    const sig = JSON.stringify([items, rentals]);
    if (sig === lastSig && booted) return;
    lastSig = sig;
    S.items = items.map(r => ({
      id: r.id, cat: r.cat, brand: r.brand, model: r.model, type: r.type, year: r.model_year,
      day: r.day, status: r.status, earned: r.earned || 0, photos: r.photos || [],
      owner: r.owner, phone: r.phone, area: r.area, supplier_id: r.supplier_id, note: r.note || ''
    }));
    S.rentals = rentals;
    render();
  } catch (e) {
    console.error(e);
    toast('서버에서 장부를 못 불러왔어요. 잠시 뒤 다시 열어 주세요.');
  }
}

function shareOf(itemIdList) {
  return S.rentals.filter(r => itemIdList.includes(r.item_id))
    .reduce((s, r) => s + Math.round(((r.base || 0) - (r.disc || 0)) * 0.5), 0);
}

function renderAuth() {
  const logged = !!(auth && auth.name);
  $('login-view').style.display = logged ? 'none' : 'flex';
  $('main-view').style.display = logged ? 'flex' : 'none';
  $('reset-btn').style.display = logged ? 'inline-block' : 'none';
  $('logout-btn').style.display = logged ? 'inline-block' : 'none';
  const who = (auth && (auth.nickname || auth.name)) || '';
  if (logged) $('user-chip').textContent = `${who} 님 · ${auth.area}${auth.bank ? ' · ' + auth.bank : ''}`;
}

function render() {
  renderAuth();
  if (!auth || !auth.name) return;
  const mine = myItems();
  const ids = mine.map(m => m.id);
  const totalEarn = shareOf(ids);
  const renting = mine.filter(x => x.status === 'rented').length;

  $('lend-stat').innerHTML = `
    <div class="lg-l">이번 달 예상 정산 <span>내 몫 50%</span></div>
    <div class="lg-amt">${num(totalEarn)}<em>원</em></div>
    <div class="lg-foot">
      <div class="lg-stat"><span>등록 제품</span><b>${mine.length}대</b></div>
      <div class="lg-stat"><span>대여 중</span><b>${renting}대</b></div>
      <div class="lg-stat"><span>정산일</span><b>매월 10일</b></div>
    </div>
    <div class="lg-note">
      <div class="lg-note-row"><span>급행 1~2일 (2배 · 2,400원×2일×2)</span><b>내 몫 4,800원</b></div>
      <div class="lg-note-row"><span>연장 30일 (50:50 · 2,400원×30일)</span><b>내 몫 36,000원</b></div>
      <div class="lg-note-row"><span>지급 계좌</span><b>${esc((auth && auth.bank) || '미등록 (로그인 시 입력)')}</b></div>
      <div class="lg-note-row"><span>닉네임</span><b>${esc((auth && (auth.nickname || auth.name)) || '')}</b></div>
    </div>`;
  $('mine-count').textContent = mine.length + '대';

  const ST_MAP = { registered: -1, pickup: 0, inspect: 1, wash: 2, ship: 3, ready: 3, rented: 4 };
  const ST_TXT = { registered: '등록 완료', pickup: '수거 대기', inspect: '상태 검수', wash: '세탁·살균', ship: '출고 준비', ready: '대여 가능', rented: '대여 중' };
  const LAB = ['수거', '검수', '세탁', '대여가능', '대여중'];

  $('lend-mine').innerHTML = mine.map(m => {
    const idx = ST_MAP[m.status] !== undefined ? ST_MAP[m.status] : 0;
    const stc = idx === 4 ? 'st-rent' : idx === 3 ? 'st-ready' : 'st-wait';
    const phs = m.photos || [];
    const ill = illSvg(m.type, m.cat);
    const canToggle = m.status === 'ready' || m.status === 'rented';
    const earned = shareOf([m.id]);
    return `<div class="pcard">
      <div class="p-top">
        <div class="pthumb" style="background:${phs.length ? '#F3EDE3' : ill.bg}">${phs.length ? `<img src="${esc(phs[0])}" alt="">` : ill.inner}</div>
        <div class="pinfo">
          <div class="pname">${esc(m.brand)} ${esc(m.model)}</div>
          <div class="pmeta"><span class="ln" data-line="${LINE_OF(m.cat)}">${LINE_OF(m.cat)}</span> ${esc(m.cat)}${m.type && m.type !== m.cat ? ' · ' + esc(m.type) : ''} · <b>${num(m.day)}원</b>/일</div>
          <div class="prow">
            ${canToggle ? `<button class="tgl ${m.status === 'rented' ? 'on' : ''}" data-toggle="${m.id}"><span class="knob"></span>${m.status === 'rented' ? '대여 중' : '대여 가능'}</button>` : `<span class="stamp ${stc}">${ST_TXT[m.status] || m.status}</span>`}
            <button class="mini ${phs.length ? 'have' : ''}" data-photo="${m.id}">${phs.length ? '사진 ' + phs.length : '사진 추가'}</button>
          </div>
        </div>
      </div>
      <div class="steps">${LAB.map((l, k) => `<div class="sg ${k < idx ? 'done' : k === idx ? 'now' : ''}"><i></i><span>${l}</span></div>`).join('')}</div>
      ${earned ? `<div class="earn"><span>누적 정산 몫</span><b>${won(earned)}</b></div>` : ''}
    </div>`;
  }).join('');
  renderNewPhotos();
}

/* ── 사진 ── */
function photoParts(tag) {
  const item = tag.indexOf('item:') === 0 ? S.items.find(x => x.id === tag.slice(5)) : null;
  const stored = item ? (item.photos || []) : [];
  const pend = tag === 'draft:new' ? SC.photos.list(tag) : [];
  return { item: item, stored: stored, pend: pend, all: stored.length + pend.length };
}
function gridHtml(tag, label, withMain) {
  const p = photoParts(tag);
  const stored = p.stored.map((u, i) => `<div class="ph-t"><img src="${esc(u)}" alt="">${withMain && i === 0 ? '<span class="ph-main">대표</span>' : ''}<span class="ph-lb">${esc(label)}</span><button class="ph-x" data-phel="${i}" data-phtag="${tag}" aria-label="사진 지우기">×</button></div>`).join('');
  const pend = p.pend.map((o, k) => `<div class="ph-t"><img src="${o.dataUrl}" alt=""><span class="ph-lb">저장 대기</span><button class="ph-x" data-phdel="${o._k}" aria-label="사진 지우기">×</button></div>`).join('');
  const room = p.all < PH_MAX;
  return {
    html: stored + pend + (room ? `<label class="ph-add"><input type="file" accept="image/*" data-phadd="${tag}">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#94932A" stroke-width="1.7" stroke-linejoin="round"><path d="M3.5 8.6h3.1L8 6.4h8l1.4 2.2h3.1v10.2h-17z"/><circle cx="12" cy="13.6" r="3.3"/></svg>
      <span>제품 사진<br>올리기</span></label>` : ''),
    n: p.all
  };
}
function renderNewPhotos() {
  const g = gridHtml('draft:new', '내 제품', true);
  $('new-photos').innerHTML = g.html;
  $('new-photo-n').textContent = g.n + '/' + PH_MAX;
}
function renderSheet() {
  if (!sheetTag) return;
  const g = gridHtml(sheetTag, '내 제품', true);
  $('sheet-grid').innerHTML = g.html;
  const m = S.items.find(x => x.id === sheetTag);
  $('sheet-title').textContent = m ? `${m.brand} ${m.model} 사진` : '제품 사진';
}
function openSheet(tag) { sheetTag = tag; $('sheet-msg').textContent = ''; $('sheet-msg').classList.remove('on'); renderSheet(); $('sheet').classList.add('on'); }
function closeSheet() { $('sheet').classList.remove('on'); sheetTag = null; }

document.addEventListener('change', async e => {
  const t = e.target;
  const tag = t && t.dataset ? t.dataset.phadd : null;
  if (!tag) return;
  const f = t.files && t.files[0];
  try { t.value = ''; } catch (err) { }
  if (!f) return;
  const isDraft = tag === 'draft:new';
  const msgEl = isDraft ? $('new-photo-msg') : $('sheet-msg');
  msgEl.textContent = ''; msgEl.classList.remove('on');
  const label = isDraft ? ($('l-cat').value || '제품') + ' 제품' : ((S.items.find(x => x.id === tag.slice(5)) || {}).cat || '제품') + ' 제품';
  SC.readPhoto(f, async (err, res) => {
    if (err) { msgEl.textContent = err; msgEl.classList.add('on'); return; }
    if (isDraft) {
      const r = SC.photos.add(tag, { dataUrl: res.dataUrl, w: res.w, h: res.h, at: Date.now(), label: label }, PH_MAX);
      if (r === 'full') { msgEl.textContent = '사진은 최대 ' + PH_MAX + '장까지 붙일 수 있어요.'; msgEl.classList.add('on'); return; }
      renderNewPhotos();
      toast('제품 사진을 붙였어요. (등록을 누르면 저장돼요)');
      return;
    }
    const item = S.items.find(x => x.id === tag.slice(5));
    if (!item) return;
    if ((item.photos || []).length >= PH_MAX) { msgEl.textContent = '사진은 최대 ' + PH_MAX + '장까지예요.'; msgEl.classList.add('on'); return; }
    try {
      const url = await SC.uploadDataUrl('items/' + item.id, res.dataUrl);
      const photos = (item.photos || []).concat([url]);
      await SC.update('items', item.id, { photos: photos });
      toast('제품 사진을 저장했어요.');
      await load();
      renderSheet();
    } catch (err2) { console.error(err2); msgEl.textContent = '사진을 올리지 못했어요. 잠시 뒤 다시 시도해 주세요.'; msgEl.classList.add('on'); }
  });
});

$('l-day').addEventListener('input', e => {
  const v = Math.max(0, +e.target.value || 0);
  $('l-est-val').textContent = won(v * 15 * 0.5);
});
/* 품목을 바꾸면 종류 선택지와 서비스 라인 표시를 바꿔 줍니다 */
/* 서비스 라인 표시: Ride 아쿠아 · Bounce 코랄 색으로 바꿔 줍니다 */
function syncLine() { const el = $('l-line'); if (!el) return; const cat = $('l-cat').value, ln = LINE_OF(cat);
  el.textContent = `${ln} · ${ln === '리보카 Bounce' ? '흔들고 뛰는 것' : '타는 것'}`; el.dataset.line = ln;
  const c = ln === '리보카 Bounce' ? ['#FFEAE3', '#FD623C', '#B93B18'] : ['#E3F7F9', '#34CBD6', '#117F89'];
  el.style.background = c[0]; el.style.borderColor = c[1]; el.style.color = c[2]; }
$('l-cat').addEventListener('change', e => {
  const cat = e.target.value;
  const map = { '유모차': ['휴대용', '절충형', '디럭스', '쌍둥이'], '카시트': ['카시트'], '유아차': ['유아차'], '유아 전동차': ['유아 전동차'], '웨건': ['웨건'], '붕붕카': ['붕붕카'], '아기식탁의자': ['아기식탁의자'], '신생아침대': ['신생아침대'], '바운서': ['바운서'], '점퍼루': ['점퍼루'], '쏘서': ['쏘서'] };
  const list = map[cat] || [cat];
  $('l-type').innerHTML = list.map(v => `<option>${v}</option>`).join('');
  syncLine();
});
syncLine();

$('lend-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (saving) return;
  const brand = $('l-brand').value.trim(), model = $('l-model').value.trim();
  if (!brand || !model) return;
  saving = true;
  const btn = e.target.querySelector('.reg-btn'); if (btn) btn.disabled = true;
  const id = uid('i');
  try {
    const urls = [];
    const pend = SC.photos.list('draft:new');
    for (let i = 0; i < pend.length; i++) {
      try { urls.push(await SC.uploadDataUrl('items/' + id, pend[i].dataUrl)); } catch (err) { console.warn(err); }
    }
    await SC.insert('items', {
      id: id, cat: $('l-cat').value, brand: brand, model: model, type: $('l-type').value,
      day: Math.max(500, +$('l-day').value || 2400), status: 'pickup', grade: '', washed: '', checks: [],
      owner: auth.name || '', phone: auth.phone || '', area: auth.area || '',
      supplier_id: (auth && auth.id) || null, photos: urls, earned: 0
    });
    SC.photos.delTag('draft:new');
    e.target.reset();
    $('l-est-val').textContent = '18,000원';
    $('new-photo-msg').textContent = ''; $('new-photo-msg').classList.remove('on');
    toast('보유제품에 등록됐어요! 케어센터가 수거해 갑니다.');
    await load();
  } catch (err) { console.error(err); toast('제품을 등록하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); }
  saving = false; if (btn) btn.disabled = false;
});

/* ── 로그인 ── */
async function doLogin(name, phone, area, bank, nickname) {
  try {
    const row = await SC.findPerson('suppliers', phone);
    const nick = String(nickname || (row && row.nickname) || '').trim();
    if (row) {
      await SC.update('suppliers', row.id, { name: name, area: area, bank: bank || row.bank || '' });
      auth = { id: row.id, name: name, phone: phone, area: area, bank: bank || row.bank || '', nickname: nick };
    } else {
      const row2 = await SC.insert('suppliers', { id: uid('s'), name: name, phone: phone, area: area, bank: bank || '', items: '', earned: 0, paid: false });
      auth = { id: row2 ? row2.id : '', name: name, phone: phone, area: area, bank: bank || '', nickname: nick };
    }
    saveAuth();
    if (nick && auth.id) SC.saveNickname('suppliers', auth.id, nick).catch(() => { });   /* DB에 컬럼이 있으면 함께 저장 */
    await load();
    render();   /* 데이터가 그대로여도 로그인 화면 → 내 장부로 바꿔 줍니다 */
    toast(`${nick || name} 님으로 로그인했어요!`);
  } catch (e) { console.error(e); toast('로그인 정보를 저장하지 못했어요.'); }
}
$('login-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('auth-name').value.trim(), phone = $('auth-phone').value.trim();
  const area = $('auth-area').value.trim(), bank = $('auth-bank').value.trim();
  const nickname = ($('auth-nick').value || '').trim();
  if (!name || !phone || !area) return;
  doLogin(name, phone, area, bank, nickname);
});
$('demo-login-btn').addEventListener('click', () => { doLogin('정세훈', '010-8858-0399', '창원 의창구 팔용동', '카카오뱅크 3333-01-1234567', '세훈아빠'); });
$('logout-btn').addEventListener('click', () => { auth = null; saveAuth(); render(); toast('로그아웃했어요.'); });
$('reset-btn').addEventListener('click', async () => { await load(); toast('서버의 최신 장부로 새로 불러왔어요.'); });

/* ── 클릭 ── */
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;

  if (d.sheetclose) { closeSheet(); return; }
  if (d.phdel) { SC.photos.del(d.phdel); renderNewPhotos(); if (sheetTag) renderSheet(); return; }
  if (d.phel !== undefined) {
    const item = S.items.find(x => x.id === String(d.phtag).slice(5));
    if (!item) return;
    const photos = (item.photos || []).slice(); photos.splice(+d.phel, 1);
    try { await SC.update('items', item.id, { photos: photos }); await load(); renderSheet(); toast('사진을 지웠어요.'); }
    catch (err) { toast('사진을 지우지 못했어요.'); }
    return;
  }
  if (d.photo) { openSheet('item:' + d.photo); return; }
  if (d.toggle) {
    const m = S.items.find(x => x.id === d.toggle); if (!m) return;
    const next = m.status === 'rented' ? 'ready' : 'rented';
    b.disabled = true;
    try {
      await SC.update('items', m.id, { status: next });
      toast(next === 'rented' ? '대여 중으로 바꿨어요.' : '다시 대여 가능으로 바꿨어요.');
      await load();
    } catch (err) { toast('상태를 바꾸지 못했어요.'); b.disabled = false; }
    return;
  }
});

SC.watch(() => load());
render();
load().then(() => { booted = true; });
}
