/* =====================================================================
   매니저 앱 (manager.html) — Supabase 연동판
   관리자가 배정한 업무·업무시간·연장·급여가 DB에서 그대로 내려옵니다.
   ===================================================================== */
{
const AUTH_KEY = 'stroller-staff-auth-v1';
const $ = id => document.getElementById(id);
const esc = SC.esc, won = SC.won, num = SC.num;
/* 서비스 메뉴: 리보카 Ride(타는 것) · 리보카 Bounce(흔들고 뛰는 것) */
const BOUNCE_CATS = ['바운서', '점퍼루', '쏘서'];
const LINE_OF = cat => (BOUNCE_CATS.indexOf(cat) >= 0 ? '리보카 Bounce' : '리보카 Ride');
const LINE_BADGE = (line) => `<span style="font-size:9.5px;font-weight:800;color:var(--accent);background:var(--accent-bg);border-radius:5px;padding:1px 5px;margin-right:4px">${line}</span>`;
const KIND = { pickup: '수거', inspect: '검수', wash: '세척', ship: '출고' };
const CHECKS = {
  pickup: ['고객 연락 및 방문 시간 확인', '제품 외관·부품 수거 확인'],
  ship: ['케어 완료 라벨 확인', '대여자 전달 및 서명'],
  inspect: ['프레임·바퀴·브레이크 점검', '안전벨트·접이 상태 확인', 'A/B/C 등급 기록'],
  wash: ['시트 분리 및 세탁', '프레임 고온 스팀·UV-C 살균', '건조 및 재조립']
};
const WORK = ['pickup', 'inspect', 'wash', 'ship'];

let auth = null;
try { auth = JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (e) { }
const saveAuth = () => { try { if (auth) localStorage.setItem(AUTH_KEY, JSON.stringify(auth)); else localStorage.removeItem(AUTH_KEY); } catch (e) { } };

const S = { items: [], rentals: [], managers: [] };
let openId = null, saving = false, booted = false, lastSig = null;

function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); }

async function load() {
  try {
    const [items, rentals, managers] = await Promise.all([SC.list('items', 'created_at.desc,id.desc'), SC.list('rentals', 'created_at.desc,id.desc'), SC.list('managers', 'created_at.desc,id.desc')]);
    const sig = JSON.stringify([items, rentals, managers]);
    if (sig === lastSig && booted) return;
    lastSig = sig;
    S.items = items.map(r => Object.assign({}, r, { year: r.model_year, checks: r.checks || [], staffChecks: r.staff_checks || [], staffDone: !!r.staff_done, photos: r.photos || [] }));
    S.rentals = rentals;
    S.managers = managers.map(r => ({ id: r.id, name: r.name, phone: r.phone, role: r.role, bank: r.bank, start: r.work_start, end: r.work_end, extMin: r.ext_min || 0, bonus: r.bonus || 0, nickname: r.nickname || '' }));
    if (auth && auth.name) {
      const me = myManager();
      if (me) { auth.start = me.start; auth.end = me.end; auth.extMin = me.extMin; auth.bonus = me.bonus; auth.role = me.role; auth.id = me.id; auth.nickname = auth.nickname || me.nickname || ''; saveAuth(); }
    }
    render();
  } catch (e) {
    console.error(e);
    toast('서버에서 업무를 못 불러왔어요. 잠시 뒤 다시 열어 주세요.');
  }
}

const myManager = () => S.managers.find(m => m.name === (auth && auth.name)) || (auth ? { name: auth.name, start: auth.start || '09:00', end: auth.end || '18:00', extMin: auth.extMin || 0, bonus: auth.bonus || 0 } : null);
/* 화면에 보이는 호칭: 닉네임이 있으면 닉네임, 없으면 이름 */
const myNick = () => (auth && (auth.nickname || auth.name)) || '';

function checkWindow(h) {
  const now = new Date(), cur = now.getHours() * 60 + now.getMinutes();
  const s = SC.toMin(h.start) - 10, e = SC.effEndMin(h) + 10;
  const open = s <= e ? (cur >= s && cur <= e) : (cur >= s || cur <= e);
  return { open: open, curStr: SC.fmtMin(cur), winStr: `${SC.fmtMin(s)} ~ ${SC.fmtMin(e)}` };
}

function buildTask(it) {
  const openRental = S.rentals.find(r => r.item_id === it.id && r.open);
  const isShip = it.status === 'ship';
  const customer = isShip && openRental ? openRental.renter : (it.owner || '고객');
  const phone = isShip && openRental ? openRental.renter_phone : (it.phone || '');
  const place = isShip && openRental ? (openRental.renter_area || it.area) : (it.area || '케어센터');
  return {
    id: it.id, kind: KIND[it.status] || '업무', status: it.status, cat: it.cat,
    title: `${it.brand} ${it.model} ${KIND[it.status] || ''}`.trim(),
    customer: customer, phone: phone, place: place,
    detail: `${LINE_OF(it.cat)} · ${it.cat} · ${it.year ? it.year + '년식' : '연식 미상'} · ${num(it.day)}원/일`,
    note: it.note || '',
    checks: CHECKS[it.status] || ['업무 확인'],
    doneIdx: it.staffChecks || [],
    done: it.staffDone
  };
}

function render() {
  const logged = !!(auth && auth.name);
  $('login-view').style.display = logged ? 'none' : 'flex';
  $('staff-body').style.display = logged ? 'flex' : 'none';
  $('reset-btn').style.display = logged ? 'inline-block' : 'none';
  $('logout-btn').style.display = logged ? 'inline-block' : 'none';
  if (!logged) return;

  const me = myManager();
  const h = { start: me.start, end: me.end, extMin: me.extMin, bonus: me.bonus };
  const w = checkWindow(h);
  if (!w.open) {
    $('staff-body').innerHTML = `<div class="mgr-chip">${esc(myNick())} 매니저 · ${esc(auth.phone || '')}</div>
    <div class="lock-box">
      <h3>🔒 업무 시간이 아닙니다</h3>
      <p>매니저 앱은 설정된 업무시간 <b>10분 전 ~ 종료 10분 후</b>에만 열리며, 그 외 시간에는 사용할 수 없어요.</p>
      <div class="lock-time">업무시간: ${esc(h.start)} ~ ${esc(h.end)}${h.extMin ? ` (연장 +${h.extMin / 60}h)` : ''}<br>사용 가능: ${esc(w.winStr)} (현재 ${esc(w.curStr)})</div>
    </div>`;
    return;
  }

  const mine = S.items.filter(it => it.assignee === auth.name && WORK.includes(it.status)).map(buildTask);
  const todo = mine.filter(t => !t.done);
  const finished = mine.filter(t => t.done);
  const pay = SC.payroll(h, true);

  let html = `<div class="mgr-chip">${esc(myNick())} 매니저 · ${esc(h.start)}~${esc(pay.effEnd)} (사용 가능 ${esc(w.winStr)})</div>
  <div class="kpi-grid">
    <div class="kpi"><span>남은 업무</span><b>${todo.length}건</b></div>
    <div class="kpi"><span>완료</span><b>${finished.length}건</b></div>
    <div class="kpi acc"><span>예상 실수령</span><b>${won(pay.netPay)}</b></div>
  </div>`;

  html += `<div class="sec-t">내게 배정된 업무 <span>${todo.length}건</span></div>`;
  if (todo.length) {
    html += todo.map(t => {
      const isOpen = openId === t.id;
      const checked = (t.doneIdx || []).filter(Boolean).length;
      const ready = checked === t.checks.length;
      return `<div class="card">
        <button class="card-head" data-open="${t.id}">
          <div class="card-l">
            <div class="card-title">${esc(t.title)}</div>
            <div class="card-sub">${LINE_BADGE(LINE_OF(t.cat))}${esc(t.place)} · ${checked}/${t.checks.length}</div>
          </div>
          <span class="badge b-wait">${esc(t.kind)}</span>
        </button>
        ${isOpen ? `<div class="detail-body">
          <div class="cust-box">
            <div class="cust-row"><b>${esc(t.customer || '고객')}</b>${t.phone ? `<a class="call-btn" href="tel:${esc(String(t.phone).replace(/[^0-9+]/g, ''))}">📞 ${esc(t.phone)}</a>` : ''}</div>
            <div>주소/위치: ${esc(t.place)}</div>
            ${t.detail ? `<div>제품 상세: ${esc(t.detail)}</div>` : ''}
          </div>
          ${t.note ? `<div class="dir-box"><b>관리자 세부 지시사항</b>${esc(t.note)}</div>` : ''}
          ${t.checks.map((c, k) => `<label class="ck"><input type="checkbox" data-ck="${t.id}" data-k="${k}" ${(t.doneIdx && t.doneIdx[k]) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}
          <button class="act" data-done="${t.id}" ${ready ? '' : 'disabled'}>${ready ? '업무 완료 · 관리자 보고 준비' : '체크리스트를 모두 완료해 주세요'}</button>
        </div>` : ''}
      </div>`;
    }).join('');
  } else {
    html += `<div class="empty">배정된 업무가 아직 없거나 모두 완료했어요!</div>`;
  }

  if (finished.length) {
    html += `<div class="sec-t">완료됨 · 관리자 보고 <span>${finished.length}건</span></div>`;
    html += finished.map(t => `<div class="card">
      <div class="card-head">
        <div class="card-l"><div class="card-title">${esc(t.title)}</div><div class="card-sub">${esc(t.place)}</div></div>
        <span class="badge b-go">완료</span>
      </div>
    </div>`).join('');
    html += `<button class="notify-btn" data-notify="1">관리자에게 완료 알림 보내기</button>`;
  }

  $('staff-body').innerHTML = html;
}

/* ── 로그인 ── */
async function doLogin(name, phone, nickname) {
  try {
    const rows = await SC.list('managers', 'created_at.desc,id.desc');
    const norm = String(phone || '').replace(/[^0-9]/g, '');
    const me = rows.find(r => r.name === name && String(r.phone || '').replace(/[^0-9]/g, '') === norm)
      || rows.find(r => r.name === name);
    if (!me) {
      toast('관리자 앱에 등록된 매니저가 아니에요. 이름·연락처를 확인해 주세요.');
      return;
    }
    const nick = String(nickname || me.nickname || '').trim();   /* 호칭은 표시용 — 매칭은 이름·연락처 그대로 */
    auth = { name: me.name, phone: me.phone, id: me.id, start: me.work_start, end: me.work_end, extMin: me.ext_min || 0, bonus: me.bonus || 0, nickname: nick };
    saveAuth(); openId = null;
    if (nick) SC.saveNickname('managers', me.id, nick).catch(() => { });   /* DB에 컬럼이 있으면 함께 저장 */
    await load();
    render();   /* 데이터가 그대로여도 로그인 화면 → 내 업무 화면(호칭 포함)으로 바꿔 줍니다 */
    toast(`${nick || name} 매니저로 로그인했어요!`);
  } catch (e) { console.error(e); toast('로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); }
}
$('login-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('mgr-name').value.trim(), phone = $('mgr-phone').value.trim();
  const nickname = ($('mgr-nick').value || '').trim();
  if (!name || !phone) return;
  doLogin(name, phone, nickname);
});
$('logout-btn').addEventListener('click', () => { auth = null; openId = null; saveAuth(); render(); toast('로그아웃했어요.'); });
$('reset-btn').addEventListener('click', async () => { await load(); toast('서버의 최신 업무로 새로 불러왔어요.'); });

document.addEventListener('change', async e => {
  const c = e.target;
  if (!(c.dataset && c.dataset.ck)) return;
  const it = S.items.find(x => x.id === c.dataset.ck); if (!it) return;
  const arr = (it.staffChecks || []).slice(); arr[+c.dataset.k] = c.checked;
  try { await SC.update('items', it.id, { staff_checks: arr }); await load(); }
  catch (err) { toast('체크 상태를 저장하지 못했어요.'); }
});

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.demo) { doLogin(d.demo, d.phone); return; }
  if (d.open) { openId = openId === d.open ? null : d.open; render(); return; }
  if (d.done) {
    if (saving) return; saving = true; b.disabled = true;
    try { await SC.update('items', d.done, { staff_done: true }); openId = null; await load(); toast('완료 처리! 관리자 앱에 바로 반영했어요.'); }
    catch (err) { toast('완료 처리하지 못했어요.'); b.disabled = false; }
    saving = false; return;
  }
  if (d.notify) {
    const names = S.items.filter(it => it.assignee === auth.name && it.staffDone).map(it => `${it.brand} ${it.model}`);
    toast(names.length ? `관리자에게 완료 보고를 남겼어요 (${names.length}건)` : '보고할 완료 업무가 없어요.');
    return;
  }
});

SC.watch(() => load());
render();
load().then(() => { booted = true; });
setInterval(() => { if (auth && auth.name) render(); }, 60000);
}
