/* =====================================================================
   관리자 앱 (admin.html) — Supabase 연동판
   할 일/회원/매니저/제품/대여·세척/정산 모든 변경이 DB에 저장되고
   4개 앱에 실시간 반영됩니다.
   ===================================================================== */
{
const $ = id => document.getElementById(id);
const won = SC.won, num = SC.num, esc = SC.esc, uid = SC.uid;
/* 서비스 메뉴: 리보카 Ride(타는 것) · 리보카 Bounce(흔들고 뛰는 것) · 리보카 Care(세척만 맡기기) · 리보카 Share(맡기고 수익 받기) */
const BOUNCE_CATS = ['바운서', '점퍼루', '쏘서'];
const LINE_OF = cat => (BOUNCE_CATS.indexOf(cat) >= 0 ? '리보카 Bounce' : '리보카 Ride');
const LINE_BADGE = (line) => `<span style="font-size:9.5px;font-weight:800;color:var(--accent);background:var(--accent-bg);border-radius:5px;padding:1px 5px;margin-right:4px">${line}</span>`;
const INSPECT = ['프레임·바디 휨·균열 없음', '바퀴·ISOFIX 고정 정상', '브레이크·잠금 작동', '안전벨트·버클 정상', '캐노피·시트 손상 없음', '접이·각도 조절 정상'];
const WASH_STEPS = ['시트·커버 분리', '시트·벨트 세탁', '프레임·바디 세척', '고온 스팀·UV-C 살균', '완전 건조·재조립'];
const CARE_FEE = 15000;
const PH_MAX = 2;

const S = { items: [], rentals: [], washOrders: [], wantedReqs: [], suppliers: [], renters: [], managers: [], picklePlan: [], staff: [] };
let over5 = true;
try { const v = localStorage.getItem('sc-over5'); if (v !== null) over5 = v == '1'; } catch (e) { }
const saveOver5 = () => { try { localStorage.setItem('sc-over5', over5 ? '1' : '0'); } catch (e) { } };

let adminTab = 'work', workFilter = 'all', memFilter = 'all', itemCat = '전체', openId = null, grades = {}, saving = false, booted = false, lastSig = null;

/* 수요 테스트(interest.html) 집계 — anon은 못 읽고, 확인 번호로 RPC(interest_stats)만 엽니다. */
let demand = null, demandPin = '', demandBusy = false, demandMsg = '', demandInclude = false;
try { demandPin = localStorage.getItem('sc-demand-pin') || ''; } catch (e) { }

async function demandLoad(pin) {
  demandBusy = true; demandMsg = ''; render();
  try {
    await SC.init();
    const r = await fetch(SC.SB_URL + '/rest/v1/rpc/interest_stats', {
      method: 'POST',
      headers: { apikey: SC.st.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: pin, p_include_test: demandInclude })
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.message) || ('HTTP ' + r.status));
    if (!j || j.ok !== true) { demand = null; demandMsg = '확인 번호가 맞지 않아요.'; }
    else { demand = j; demandPin = pin; try { localStorage.setItem('sc-demand-pin', pin); } catch (e) { } }
  } catch (e) {
    console.error(e); demand = null; demandMsg = '집계를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.';
  }
  demandBusy = false; render();
}

const demandAgo = iso => {
  try {
    const d = new Date(iso), n = new Date();
    const m = Math.round((n - d) / 60000);
    if (m < 1) return '방금';
    if (m < 60) return m + '분 전';
    const h = Math.round(m / 60);
    if (h < 24) return h + '시간 전';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + SC.pad2(d.getHours()) + ':' + SC.pad2(d.getMinutes());
  } catch (e) { return ''; }
};

function demandBars(arr, color) {
  if (!arr || !arr.length) return '<div class="empty" style="padding:10px">아직 없어요.</div>';
  const max = Math.max(1, ...arr.map(x => x.n));
  return arr.map(x => `<div style="display:flex;align-items:center;gap:8px;margin:5px 0">
    <span style="flex:none;width:96px;font-size:11.5px;font-weight:700;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.k)}</span>
    <span style="flex:1;height:8px;background:#F1EAE2;border-radius:99px;overflow:hidden"><i style="display:block;height:100%;width:${Math.round(x.n / max * 100)}%;background:${color};border-radius:99px"></i></span>
    <b style="flex:none;width:22px;text-align:right;font:700 12px var(--mono)">${x.n}</b>
  </div>`).join('');
}

function demandPanel() {
  if (!demand) {
    return `<div class="card" style="gap:9px">
      <div style="font-size:13.5px;font-weight:800">수요 테스트 결과 열기</div>
      <div style="font-size:11.5px;color:var(--mute);line-height:1.6">관심 버튼으로 모인 기록은 홈페이지 공개 키로는 읽을 수 없게 막아 두었어요(개인정보 보호). 관리자 확인 번호를 넣으면 집계와 최근 20건이 열립니다.</div>
      <input id="demand-pin" type="password" inputmode="numeric" autocomplete="off" value="${esc(demandPin)}" placeholder="관리자 확인 번호 (4자리)" style="height:42px;border:1px solid var(--line);border-radius:11px;padding:0 11px;font:700 15px var(--mono);letter-spacing:3px;background:#FAF9F6;outline:0">
      <button class="act go" data-demandlogin="1" style="height:40px;font-size:13px" ${demandBusy ? 'disabled' : ''}>${demandBusy ? '여는 중…' : '집계 열기'}</button>
      ${demandMsg ? `<div style="font-size:12px;font-weight:800;color:#D9383A">${esc(demandMsg)}</div>` : ''}
      <div style="font-size:11px;color:var(--mute);line-height:1.5">번호를 잊으셨다면 Supabase → SQL Editor에서 <span style="font-family:var(--mono)">select * from interest_clicks</span> 로 그대로 볼 수 있어요(관리자만).</div>
    </div>`;
  }
  const D = demand;
  const recent = D.recent || [];
  const tag = demandInclude ? '테스트 포함' : '테스트 제외';
  return `<div class="kpi-grid">
      <div class="kpi acc"><span>관심 클릭(실제)</span><b>${num(D.total_real)}건</b></div>
      <div class="kpi"><span>테스트 기록</span><b>${num(D.total_test)}건</b></div>
      <div class="kpi"><span>전체 행</span><b>${num(D.total)}건</b></div>
    </div>
    <div style="display:flex;gap:6px">
      <button class="pill ${demandInclude ? '' : 'on'}" data-demandtest="0" style="flex:1;height:34px">실제만</button>
      <button class="pill ${demandInclude ? 'on' : ''}" data-demandtest="1" style="flex:1;height:34px">테스트 포함</button>
      <button class="ghost" data-demandrefresh="1" style="flex:none;height:34px;font-size:12px">새로고침</button>
      <button class="ghost" data-demandlock="1" style="flex:none;height:34px;font-size:12px">닫기</button>
    </div>
    <div class="card" style="gap:2px"><div class="sec-t" style="padding:0 0 4px">품목별 <span>${tag}</span></div>${demandBars(D.items, '#149BA6')}</div>
    <div class="card" style="gap:2px"><div class="sec-t" style="padding:0 0 4px">희망 기간 <span>${tag}</span></div>${demandBars(D.periods, '#FD623C')}</div>
    <div class="card" style="gap:2px"><div class="sec-t" style="padding:0 0 4px">사는 동 <span>${tag}</span></div>${demandBars(D.areas, '#65C17A')}</div>
    <div class="card" style="gap:2px"><div class="sec-t" style="padding:0 0 4px">유입 경로 <span>전체</span></div>${demandBars(D.sources, '#55595B')}</div>
    <div class="sec-t">최근 20건 <span>연락처는 뒤 4자리만</span></div>
    ${recent.length ? recent.map(r => `<div class="card" style="gap:2px;padding:9px 11px">
      <div style="display:flex;justify-content:space-between;gap:8px">
        <b style="font-size:12.5px">${esc(r.item)}</b>
        <span style="font-size:10.5px;color:var(--mute);flex:none">${demandAgo(r.created_at)}</span>
      </div>
      <div style="font-size:11px;color:var(--mute)">${esc(r.period || '기간 미입력')} · ${esc(r.area || '동 미입력')} · ${esc(r.source || '직접')}${r.contact ? ' · 연락처 ' + esc(r.contact) : ''}${r.is_test ? ' · 테스트' : ''}</div>
    </div>`).join('') : '<div class="empty">아직 들어온 관심이 없어요.</div>'}
    <div style="font-size:10.5px;color:var(--mute);line-height:1.55;padding:4px 2px">관심 버튼 페이지: <span style="font-family:var(--mono)">/interest.html</span> · 유입 확인은 <span style="font-family:var(--mono)">?src=daangn</span> 처럼 붙여 주세요.</div>`;
}

function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); }

/* ── DB → 화면 모델 ── */
async function load() {
  try {
    const [items, rentals, wash, wanted, suppliers, renters, managers, plan] = await Promise.all([
      SC.list('items', 'created_at.desc,id.desc'), SC.list('rentals', 'created_at.desc,id.desc'), SC.list('wash_orders', 'created_at.desc,id.desc'),
      SC.list('wanted_reqs', 'created_at.desc,id.desc'), SC.list('suppliers', 'created_at.desc,id.desc'), SC.list('renters', 'created_at.desc,id.desc'),
      SC.list('managers', 'created_at.desc,id.desc'), SC.list('pickle_plan', 'sort.asc,id.asc')
    ]);
    const sig = JSON.stringify([items, rentals, wash, wanted, suppliers, renters, managers, plan]);
    if (sig === lastSig && booted) return;   /* 바뀐 게 없으면 다시 그리지 않음(탭 클릭 씹힘 방지) */
    lastSig = sig;
    S.items = items.map(r => Object.assign({}, r, {
      year: r.model_year, checks: r.checks || [], before: r.before_photos || [], after: r.after_photos || [],
      staff_done: r.staff_done || false, photos: r.photos || []
    }));
    S.rentals = rentals.map(r => ({ id: r.id, itemId: r.item_id, renter: r.renter, days: r.days, base: r.base, disc: r.disc, delivFee: r.deliv_fee, total: r.total, open: r.open }));
    S.washOrders = wash.map(r => ({ id: r.id, renter: r.renter, itemLabel: r.item_label, wayLabel: r.way_label, day: r.day, total: r.total }));
    S.wantedReqs = wanted.map(r => ({ id: r.id, renter: r.renter, cat: r.cat, type: r.type, days: r.days, query: r.query, matched: r.matched }));
    S.suppliers = suppliers.map(r => ({ id: r.id, name: r.name, phone: r.phone, area: r.area, bank: r.bank, items: r.items, earned: r.earned || 0, paid: r.paid, nickname: r.nickname || '' }));
    S.renters = renters.map(r => ({ id: r.id, name: r.name, phone: r.phone, area: r.area, history: r.history, status: r.status, cls: r.cls, nickname: r.nickname || '' }));
    S.managers = managers.map(r => ({ id: r.id, name: r.name, phone: r.phone, role: r.role, bank: r.bank, start: r.work_start, end: r.work_end, extMin: r.ext_min || 0, bonus: r.bonus || 0, paid: r.paid }));
    S.picklePlan = plan.map(r => ({ id: r.id, title: r.title, sub: r.sub, done: r.done }));
    S.staff = S.managers.map(m => m.name);
    render();
  } catch (e) {
    console.error(e);
    toast('서버에서 자료를 못 불러왔어요. 잠시 뒤 새로고침해 주세요.');
  }
}

const inWorkWindow = m => {
  if (!m) return false;
  const now = new Date(), cur = now.getHours() * 60 + now.getMinutes();
  const s = SC.toMin(m.start) - 10, e = SC.effEndMin(m) + 10;
  return s <= e ? (cur >= s && cur <= e) : (cur >= s || cur <= e);
};
const calcPayroll = m => SC.payroll(m, over5);

/* 공급자 몫 = 내 제품 대여료(할인 후)의 50% */
function supEarn(sup) {
  const ids = S.items.filter(it => it.supplier_id === sup.id).map(it => it.id);
  return S.rentals.filter(r => ids.includes(r.itemId)).reduce((a, r) => a + Math.round(((r.base || 0) - (r.disc || 0)) * 0.5), 0);
}

async function patchItem(id, patch, msg) {
  try { await SC.update('items', id, patch); await load(); if (msg) toast(msg); }
  catch (e) { console.error(e); toast('저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); }
}

/* ── 사진 칸 ── */
function baCol(it, kind, label) {
  const tag = kind + ':' + it.id, arr = kind === 'before' ? (it.before || []) : (it.after || []);
  const tiles = arr.map((u, i) => `<div class="ph-t"><img src="${esc(u)}" alt=""><button class="ph-x" data-phel="${i}" data-phtag="${tag}">×</button></div>`).join('');
  const room = arr.length < PH_MAX;
  return `<div class="ba-col"><div class="ba-h"><span>${label}</span><b>${arr.length}/${PH_MAX}</b></div><div class="ba-grid">${tiles}${room ? `<label class="ph-add"><input type="file" accept="image/*" data-phadd="${tag}" data-phlabel="${label}"><span>${arr.length ? '추가' : '올리기'}</span></label>` : ''}</div></div>`;
}

/* ── 렌더 ── */
function render() {
  const workItems = S.items.filter(x => ['pickup', 'inspect', 'wash', 'ship'].includes(x.status));
  const unMatched = S.wantedReqs.filter(q => !q.matched);
  const rentNet = S.rentals.reduce((s, r) => s + ((r.base || 0) - (r.disc || 0)), 0);
  const careSum = S.rentals.length * CARE_FEE;
  const delivSum = S.rentals.reduce((s, r) => s + (r.delivFee || 0), 0);
  const washSum = S.washOrders.reduce((s, w) => s + w.total, 0);
  const platShare = Math.round(rentNet * 0.5), supShare = rentNet - platShare, platTotal = platShare + careSum + delivSum + washSum;

  $('admin-subtabs').innerHTML = [
    { id: 'work', label: '할 일', cnt: workItems.length + unMatched.length },
    { id: 'members', label: '회원', cnt: S.suppliers.length + S.renters.length },
    { id: 'managers', label: '매니저', cnt: S.managers.length },
    { id: 'items', label: '제품', cnt: S.items.length },
    { id: 'rentals', label: '대여·세척', cnt: S.rentals.length + S.washOrders.length },
    { id: 'revenue', label: '정산', cnt: 0 },
    { id: 'demand', label: '수요 테스트', cnt: demand ? demand.total_real : 0 }
  ].map(t => `<button class="tab ${adminTab === t.id ? 'on' : ''}" data-atab="${t.id}">${t.label}${t.cnt ? `<span class="cnt">${t.cnt}</span>` : ''}</button>`).join('');

  let html = '';
  if (adminTab === 'work') {
    html += `<div class="kpi-grid">
      <div class="kpi warn"><span>할 일</span><b>${workItems.length}건</b></div>
      <div class="kpi"><span>연결 대기</span><b>${unMatched.length}건</b></div>
      <div class="kpi acc"><span>이번 달 수익</span><b>${Math.round(platTotal / 10000)}만원</b></div>
    </div>`;

    const filters = [{ id: 'all', l: '전체' }, { id: 'pickup', l: '수거' }, { id: 'inspect', l: '검수' }, { id: 'wash', l: '세척' }, { id: 'ship', l: '출고' }, { id: 'match', l: '연결' }];
    html += `<div class="pills">${filters.map(f => `<button class="pill ${workFilter === f.id ? 'on' : ''}" data-wf="${f.id}">${f.l}</button>`).join('')}</div>`;

    let shown = 0;
    if (workFilter === 'all' || workFilter === 'match') {
      unMatched.forEach(q => {
        shown++;
        const isOpen = openId === 'm:' + q.id;
        html += `<div class="card">
          <button class="card-head" data-open="m:${q.id}">
            <div class="card-l"><div class="card-title">${esc(q.renter)} · ${esc(q.query)}</div><div class="card-sub">${LINE_BADGE(LINE_OF(q.cat))}${esc(q.cat)}(${esc(q.type)}) · ${q.days}일 희망</div></div>
            <div class="card-r"><span class="badge b-wait">연결 대기</span><span class="chev">${isOpen ? '⌄' : '›'}</span></div>
          </button>
          ${isOpen ? `<div class="detail-body"><button class="act" data-match="${q.id}">공급자 제품과 연결 알림 보내기</button></div>` : ''}
        </div>`;
      });
    }

    const ST_META = { pickup: { l: '수거 대기', c: 'b-wait' }, inspect: { l: '상태 검수', c: 'b-wait' }, wash: { l: '세척 중', c: 'b-wait' }, ship: { l: '출고 준비', c: 'b-go' } };
    workItems.filter(it => workFilter === 'all' || it.status === workFilter).forEach(it => {
      shown++;
      const isOpen = openId === it.id, m = ST_META[it.status];
      const prog = it.status === 'inspect' ? ` · ${INSPECT.filter((_, k) => it.checks[k]).length}/6` : it.status === 'wash' ? ` · ${WASH_STEPS.filter((_, k) => it.checks[k]).length}/5` : '';
      let body = '';
      if (isOpen) {
        if (it.status === 'pickup') {
          body = `<button class="act" data-cgo="${it.id}">수거 완료 · 입고 확인</button>`;
        } else if (it.status === 'inspect') {
          const done = INSPECT.filter((_, k) => it.checks[k]).length, g = grades[it.id] || it.grade || '', ok = done === INSPECT.length && !!g;
          body = `<div>${INSPECT.map((lb, k) => `<label class="ck"><input type="checkbox" data-cck="${it.id}" data-k="${k}" ${it.checks[k] ? 'checked' : ''}><span>${lb}</span></label>`).join('')}</div>
            <div class="grades">${['A', 'B', 'C'].map(x => `<button class="gbtn ${g === x ? 'on' : ''}" data-cg="${it.id}" data-v="${x}">${x}등급</button>`).join('')}</div>
            <button class="act ${ok ? 'go' : ''}" data-cpass="${it.id}" ${ok ? '' : 'disabled'}>${ok ? '검수 통과 → 세탁' : '체크 6개와 등급을 선택해 주세요'}</button>`;
        } else if (it.status === 'wash') {
          const done = WASH_STEPS.filter((_, k) => it.checks[k]).length, ok = done === WASH_STEPS.length;
          body = `<div class="ba">${baCol(it, 'before', '작업 전')}${baCol(it, 'after', '작업 후')}</div>
            <div class="ph-msg" id="wmsg-${it.id}"></div>
            <div>${WASH_STEPS.map((lb, k) => `<label class="ck"><input type="checkbox" data-cck="${it.id}" data-k="${k}" ${it.checks[k] ? 'checked' : ''}><span>${lb}</span></label>`).join('')}</div>
            <button class="act ${ok ? 'go' : ''}" data-cdone="${it.id}" ${ok ? '' : 'disabled'}>${ok ? '케어 완료 · 대여 목록 등록' : '세척 5단계를 모두 체크해 주세요'}</button>`;
        } else if (it.status === 'ship') {
          body = `<button class="act go" data-cship="${it.id}">출고 · 대여자 전달 완료</button>`;
        }
      }
      const mgrBtns = S.managers.map(mgr => {
        const ok = inWorkWindow(mgr);
        return `<button class="asg ${(it.assignee || '관리자') === mgr.name ? 'on' : ''}" data-asg="${it.id}" data-st="${esc(mgr.name)}" ${ok ? '' : 'disabled'} title="${ok ? '배정 가능' : `업무시간(${mgr.start}~${mgr.end}, ±10분) 외`}">${esc(mgr.name)}${ok ? '' : ' (시간외)'}</button>`;
      }).join('');
      const asgBar = `<div class="assign-row"><span style="font-size:11px;color:var(--mute);font-weight:700">담당:</span><button class="asg ${(it.assignee || '관리자') === '관리자' ? 'on' : ''}" data-asg="${it.id}" data-st="관리자">관리자</button>${mgrBtns}</div>`;
      const noteBox = `<div style="display:flex;gap:6px;align-items:center">
        <input id="note-${it.id}" value="${esc(it.note || '')}" placeholder="매니저에게 보낼 업무 세부 지시사항" style="flex:1;height:36px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font-size:12.5px;background:#FAF9F6;outline:0">
        <button class="ghost" style="height:36px;padding:0 11px;background:var(--accent-bg);border-color:var(--accent);color:var(--accent)" data-savenote="${it.id}">지시 저장</button>
      </div>`;
      html += `<div class="card">
        <button class="card-head" data-open="${it.id}">
          <div class="card-l"><div class="card-title">${esc(it.brand)} ${esc(it.model)}</div><div class="card-sub">${LINE_BADGE(LINE_OF(it.cat))}${esc(it.owner)} · ${esc(it.assignee || '미배정')}${it.staff_done ? ' · ✔완료보고' : ''}${prog}</div></div>
          <div class="card-r"><span class="badge ${m.c}">${m.l}</span><span class="chev">${isOpen ? '⌄' : '›'}</span></div>
        </button>
        ${isOpen ? `<div class="detail-body">${asgBar}${noteBox}${body}</div>` : ''}
      </div>`;
    });

    if (!shown) html += `<div class="empty">해당 단계의 대기 작업이 없어요.</div>`;

    const pDone = S.picklePlan.filter(p => p.done).length;
    html += `<div class="pickle-box">
      <div class="pickle-h"><b>🥒 피클의 오늘 할 일 &amp; 계획</b><span>${pDone}/${S.picklePlan.length} 완료</span></div>
      <div>${S.picklePlan.map(p => `<label class="ptask ${p.done ? 'done' : ''}">
        <input type="checkbox" data-pck="${p.id}" ${p.done ? 'checked' : ''}>
        <div class="ptask-txt"><span>${esc(p.title)}</span><small>${esc(p.sub)}</small></div>
      </label>`).join('')}</div>
    </div>`;
  } else if (adminTab === 'managers') {
    const totalPayroll = S.managers.reduce((a, m) => a + calcPayroll(m).netPay, 0);
    html += `<div class="mgr-box"><div class="sec-t">매니저 관리 · ${new Date().getFullYear()}년 최저시급 ${num(SC.WAGE)}원 <span>${S.managers.length}명</span></div>
    <div style="display:flex;justify-content:space-between;align-items:center;background:#fff;border:1px solid var(--line);border-radius:12px;padding:9px 12px;font-size:12px">
      <span>근로기준법 연장·야간 가산</span>
      <div style="display:flex;gap:4px">
        <button class="pill ${over5 ? 'on' : ''}" data-over5="1">5인 이상(1.5배)</button>
        <button class="pill ${!over5 ? 'on' : ''}" data-over5="0">5인 미만(1.0배)</button>
      </div>
    </div>
    <div class="card">
      <div style="font-size:13px;font-weight:700">새 매니저 등록</div>
      <div class="mgr-form">
        <input id="mgr-name" placeholder="이름 (예: 박케어)">
        <input id="mgr-phone" type="tel" placeholder="연락처 (010-...)">
        <input id="mgr-role" class="full" placeholder="담당 업무 (예: 수거·세척 담당)">
        <input id="mgr-bank" class="full" placeholder="급여 지급 계좌번호 (예: 농협 302-...)">
        <label style="font-size:11px;color:var(--mute);font-weight:600">업무 시작<input id="mgr-start" type="time" value="09:00" style="margin-top:3px"></label>
        <label style="font-size:11px;color:var(--mute);font-weight:600">업무 종료<input id="mgr-end" type="time" value="18:00" style="margin-top:3px"></label>
        <button type="button" class="act go full" style="height:38px;font-size:13px" data-addmgr="1">매니저 등록</button>
      </div>
    </div>`;
    html += S.managers.map(m => {
      const tasks = S.items.filter(x => x.assignee === m.name && ['pickup', 'inspect', 'wash', 'ship'].includes(x.status));
      const ST_L = { pickup: '수거', inspect: '검수', wash: '세척', ship: '출고' };
      const doing = tasks.length ? tasks.map(t => `${t.brand} ${t.model}(${ST_L[t.status]})`).join(', ') : '현재 배정된 작업 없음';
      const ok = inWorkWindow(m), pay = calcPayroll(m);
      return `<div class="card">
      <div class="card-head">
        <div class="card-l">
          <div class="card-title">${esc(m.name)} 매니저 <span style="font-weight:500;font-size:12px;color:var(--mute)">${esc(m.phone)}</span></div>
          <div class="card-sub">${esc(m.role || '현장 담당')} · ${esc(m.start)}~${esc(pay.effEnd)}${m.extMin ? ` (연장 +${m.extMin / 60}h)` : ''}</div>
          <div class="card-sub" style="color:var(--accent);font-weight:600;margin-top:2px">진행 중: ${esc(doing)}</div>
          <div class="card-sub" style="font-family:var(--mono);color:var(--ink);margin-top:2px;user-select:text">계좌: ${esc(m.bank || '미등록')}</div>
        </div>
        <div class="card-r">
          <span class="badge ${ok ? 'b-go' : 'b-mute'}">${ok ? '근무 중' : '시간 외'}</span>
          <button class="ghost" style="height:26px;padding:0 8px;font-size:11px" data-delmgr="${m.id}">삭제</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;align-items:center;border-top:1px dashed var(--line);padding-top:8px">
        <input type="time" id="ms-${m.id}" value="${esc(m.start)}" style="flex:1;height:34px;border:1px solid var(--line);border-radius:9px;padding:0 8px;font-size:12.5px;background:#FAF9F6">
        <span style="color:var(--mute);font-size:12px">~</span>
        <input type="time" id="me-${m.id}" value="${esc(m.end)}" style="flex:1;height:34px;border:1px solid var(--line);border-radius:9px;padding:0 8px;font-size:12.5px;background:#FAF9F6">
        <button class="ghost" style="height:34px;padding:0 10px;background:var(--accent-bg);border-color:var(--accent);color:var(--accent)" data-savetime="${m.id}">시간 저장</button>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        <span style="font-size:11px;color:var(--mute);font-weight:700">업무 연장:</span>
        <button class="asg" data-ext="${m.id}" data-em="60">+1시간</button>
        <button class="asg" data-ext="${m.id}" data-em="120">+2시간</button>
        ${m.extMin ? `<button class="asg" data-ext="${m.id}" data-em="0">연장 해제</button>` : ''}
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        <input id="mbk-${m.id}" value="${esc(m.bank || '')}" placeholder="급여 지급 계좌번호" style="flex:1;height:32px;border:1px solid var(--line);border-radius:8px;padding:0 8px;font:600 12px var(--mono);background:#FAF9F6;outline:0">
        <button class="ghost" style="height:32px;padding:0 9px" data-savebank="${m.id}">계좌 저장</button>
      </div>
      <div style="background:#FAF9F6;border:1px solid var(--line);border-radius:11px;padding:9px 11px;font-size:12px;display:flex;flex-direction:column;gap:3px">
        <div style="display:flex;justify-content:space-between"><span>기본급 (${(pay.baseMin / 60).toFixed(1)}h × ${num(SC.WAGE)}원)</span><b>${won(pay.basePay)}</b></div>
        ${pay.extPay ? `<div style="display:flex;justify-content:space-between;color:var(--warn)"><span>연장수당 (${(pay.extMin / 60).toFixed(1)}h × ${over5 ? '1.5' : '1.0'}배)</span><b>+${won(pay.extPay)}</b></div>` : ''}
        ${pay.nightPay ? `<div style="display:flex;justify-content:space-between;color:var(--warn)"><span>야간가산 (${(pay.nightMin / 60).toFixed(1)}h × 0.5배)</span><b>+${won(pay.nightPay)}</b></div>` : ''}
        <div style="display:flex;gap:6px;align-items:center;margin-top:4px">
          <span style="font-size:11.5px;color:var(--mute);flex:none">상여금</span>
          <input type="number" id="mb-${m.id}" value="${m.bonus || 0}" step="5000" min="0" style="flex:1;height:32px;border:1px solid var(--line);border-radius:8px;padding:0 8px;font:700 12.5px var(--mono);background:#fff">
          <button class="ghost" style="height:32px;padding:0 9px" data-savebonus="${m.id}">지급</button>
        </div>
        <div style="display:flex;justify-content:space-between;border-top:1px dashed var(--line);padding-top:5px;margin-top:3px;font-size:12.5px"><span>세전 합계</span><b>${won(pay.total)}</b></div>
        <div style="display:flex;justify-content:space-between;color:var(--mute);font-size:11.5px"><span>4대보험 공제 (국민 ${num(pay.np)} · 건강 ${num(pay.hi)} · 요양 ${num(pay.ltc)} · 고용 ${num(pay.ei)})</span><b>-${won(pay.insTotal)}</b></div>
        <div style="display:flex;justify-content:space-between;font-size:13.5px;margin-top:2px"><b>실수령액 (입금액)</b><b style="color:var(--accent);font-family:var(--mono)">${won(pay.netPay)}</b></div>
      </div>
    </div>`;
    }).join('') + `<div style="text-align:right;font:700 13px var(--mono);color:var(--ink);padding:2px 4px">매니저 실수령 합계: ${won(totalPayroll)}</div></div>`;
  } else if (adminTab === 'members') {
    html += `<div class="pills">
      <button class="pill ${memFilter === 'all' ? 'on' : ''}" data-mf="all">전체 (${S.suppliers.length + S.renters.length})</button>
      <button class="pill ${memFilter === 'sup' ? 'on' : ''}" data-mf="sup">공급자 (${S.suppliers.length})</button>
      <button class="pill ${memFilter === 'ren' ? 'on' : ''}" data-mf="ren">대여자 (${S.renters.length})</button>
    </div>`;
    if (memFilter === 'all' || memFilter === 'sup') {
      html += `<div class="sup-box"><div class="sec-t">공급자 목록 <span>${S.suppliers.length}명</span></div>`;
      html += S.suppliers.map(s => `<div class="card">
        <div class="card-head">
          <div class="card-l">
            <div class="card-title">${esc(s.name)} · ${esc(s.area)}</div>
            <div class="card-sub">${esc(s.phone)} · ${esc(s.items)}${s.nickname ? ' · 닉네임 ' + esc(s.nickname) : ''}</div>
            <div class="card-sub">${esc(s.bank)} · 누적 정산 ${won(supEarn(s))}</div>
          </div>
          <span class="badge b-go">공급자</span>
        </div>
      </div>`).join('') + `</div>`;
    }
    if (memFilter === 'all' || memFilter === 'ren') {
      html += `<div class="ren-box"><div class="sec-t">대여자(수요자) 목록 <span>${S.renters.length}명</span></div>`;
      html += S.renters.map(r => `<div class="card">
        <div class="card-head">
          <div class="card-l">
            <div class="card-title">${esc(r.name)} · ${esc(r.area)}</div>
            <div class="card-sub">${esc(r.phone)} · ${esc(r.history)}${r.nickname ? ' · 닉네임 ' + esc(r.nickname) : ''}</div>
          </div>
          <span class="badge ${r.cls || 'b-mute'}">${esc(r.status)}</span>
        </div>
      </div>`).join('') + `</div>`;
    }
  } else if (adminTab === 'items') {
    const ST_TXT = { pickup: '수거 대기', inspect: '상태 검수', wash: '세탁 중', ready: '대여 가능', ship: '출고 준비', rented: '대여 중', registered: '등록 완료' };
    const ST_CLS = { ready: 'b-go', rented: 'b-mute' };
    const CATS = ['전체', '유모차', '카시트', '유아차', '유아 전동차', '웨건', '붕붕카', '아기식탁의자', '신생아침대', '바운서', '점퍼루', '쏘서'];
    html += `<div class="pills">${CATS.map(c => `<button class="pill ${itemCat === c ? 'on' : ''}" data-icat="${c}">${c}${c === '전체' ? ` (${S.items.length})` : ` (${S.items.filter(x => x.cat === c).length})`}</button>`).join('')}</div>`;
    html += S.items.filter(it => itemCat === '전체' || it.cat === itemCat).map(it => {
      const ph = (it.before && it.before[0]) || (it.after && it.after[0]) || (it.photos && it.photos[0]);
      return `<div class="card" style="flex-direction:row;align-items:center;gap:11px">
        ${ph ? `<div class="ithumb"><img src="${esc(ph)}" alt=""></div>` : ''}
        <div class="card-l" style="flex:1"><div class="card-title">${esc(it.brand)} ${esc(it.model)}</div><div class="card-sub">${LINE_BADGE(LINE_OF(it.cat))}${it.cat}${it.type && it.type !== it.cat ? ' · ' + it.type : ''} · ${esc(it.owner)}${it.phone ? ` (${esc(it.phone)})` : ''} · ${num(it.day)}원/일</div></div>
        <span class="badge ${ST_CLS[it.status] || 'b-wait'}">${ST_TXT[it.status] || it.status}</span>
      </div>`;
    }).join('');
  } else if (adminTab === 'rentals') {
    html += `<div class="sec-t">대여 이력 <span>${S.rentals.length}건</span></div>`;
    html += S.rentals.map(r => {
      const it = S.items.find(x => x.id === r.itemId) || { brand: '제품', model: '' };
      return `<div class="card"><div class="card-head"><div class="card-l"><div class="card-title">${esc(it.brand)} ${esc(it.model)} (${r.days}일)</div><div class="card-sub">${LINE_BADGE(LINE_OF(it.cat))}${esc(r.renter)} · ${won(r.total)}</div></div><span class="badge ${r.open ? 'b-go' : 'b-mute'}">${r.open ? '진행중' : '정산완료'}</span></div></div>`;
    }).join('');
    html += `<div class="sec-t">단독 세척 접수 <span>${S.washOrders.length}건</span></div>`;
    html += S.washOrders.map(w => `<div class="card"><div class="card-head"><div class="card-l"><div class="card-title">${esc(w.renter)} · ${esc(w.itemLabel)}</div><div class="card-sub">${LINE_BADGE('리보카 Care')}${esc(w.wayLabel)} · ${won(w.total)}</div></div><span class="badge b-wait">${esc(w.day)}</span></div></div>`).join('');
  } else if (adminTab === 'revenue') {
    const payouts = S.suppliers.map(s => Object.assign({}, s, { calc: supEarn(s) })).filter(s => s.calc > 0);
    const pendingSum = payouts.filter(s => !s.paid).reduce((a, s) => a + s.calc, 0);
    const mgrPending = S.managers.filter(m => !m.paid).reduce((a, m) => a + calcPayroll(m).netPay, 0);
    html += `<div class="rev-hero"><span>이번 달 플랫폼 몫 (수수료 50% + 케어비 + 배송 + 세척)</span><b>${won(platTotal)}</b></div>
      <div class="sec-t">지급계좌 목록 · 매니저 급여 (실수령액) <span>미지급 ${won(mgrPending)}</span></div>
      ${S.managers.map(m => {
      const pay = calcPayroll(m);
      return `<div class="card" style="gap:8px">
          <div class="card-head">
            <div class="card-l">
              <div class="card-title">${esc(m.name)} 매니저 <span style="font-weight:500;font-size:12px;color:var(--mute)">${esc(m.phone)}</span></div>
              <div class="card-sub" style="font-family:var(--mono);color:var(--ink);font-weight:700;margin-top:2px;user-select:text;-webkit-user-select:text">${esc(m.bank || '계좌 미등록')}</div>
              <div class="card-sub">세전 ${won(pay.total)} - 4대보험 ${won(pay.insTotal)}</div>
            </div>
            <div style="text-align:right;flex:none">
              <div style="font:700 15px var(--mono);color:${m.paid ? 'var(--mute)' : 'var(--accent)'}">${won(pay.netPay)}</div>
              <span class="badge ${m.paid ? 'b-mute' : 'b-wait'}" style="margin-top:2px;display:inline-block">${m.paid ? '지급 완료' : '지급 대기'}</span>
            </div>
          </div>
          <button class="act ${m.paid ? '' : 'go'}" style="height:36px;font-size:12.5px" data-paymgr="${m.id}">${m.paid ? '지급 대기로 되돌리기' : '급여 지급 완료 처리'}</button>
        </div>`;
    }).join('')}
      <div class="sec-t">지급계좌 목록 · 공급자 정산 <span>미입금 ${won(pendingSum)}</span></div>
      ${payouts.length ? payouts.map(s => `<div class="card" style="gap:8px">
        <div class="card-head">
          <div class="card-l">
            <div class="card-title">${esc(s.name)} <span style="font-weight:500;font-size:12px;color:var(--mute)">${esc(s.phone)}</span></div>
            <div class="card-sub" style="font-family:var(--mono);color:var(--ink);font-weight:700;margin-top:2px;user-select:text;-webkit-user-select:text">${esc(s.bank)}</div>
          </div>
          <div style="text-align:right;flex:none">
            <div style="font:700 15px var(--mono);color:${s.paid ? 'var(--mute)' : 'var(--accent)'}">${won(s.calc)}</div>
            <span class="badge ${s.paid ? 'b-mute' : 'b-wait'}" style="margin-top:2px;display:inline-block">${s.paid ? '입금 완료' : '입금 대기'}</span>
          </div>
        </div>
        <button class="act ${s.paid ? '' : 'go'}" style="height:36px;font-size:12.5px" data-pay="${s.id}">${s.paid ? '입금 대기로 되돌리기' : '입금 완료 처리'}</button>
      </div>`).join('') : '<div class="empty">이번 달 입금할 공급자가 없어요.</div>'}
      <div class="sec-t">상세 정산 · 손익 내역</div>
      <div class="card" style="gap:0">
        <div class="rl"><span>대여료 합계 (할인 후)</span><b>${num(rentNet)}원</b></div>
        <div class="rl sub"><span>공급자 몫 50%</span><b>${num(supShare)}원</b></div>
        <div class="rl sub"><span>플랫폼 몫 50%</span><b>${num(platShare)}원</b></div>
        <div class="rl"><span>케어비 (${S.rentals.length}건 × 15,000원)</span><b>${num(careSum)}원</b></div>
        <div class="rl"><span>배송·회수비</span><b>${num(delivSum)}원</b></div>
        <div class="rl"><span>단독 세척 (${S.washOrders.length}건)</span><b>${num(washSum)}원</b></div>
        <div class="rl"><span>매니저 일급여 합계 (세전)</span><b style="color:#D9383A">-${num(S.managers.reduce((a, m) => a + calcPayroll(m).total, 0))}원</b></div>
        <div class="rl" style="font-weight:700"><span>예상 순수익</span><b style="color:var(--accent)">${num(platTotal - S.managers.reduce((a, m) => a + calcPayroll(m).total, 0))}원</b></div>
      </div>`;
  } else if (adminTab === 'demand') {
    html += demandPanel();
  }
  $('admin-body').innerHTML = html;
}

/* ── 사진 업로드 ── */
document.addEventListener('change', async e => {
  const c = e.target;
  if (!(c.dataset && c.dataset.phadd)) return;
  const tag = c.dataset.phadd, label = c.dataset.phlabel || '사진';
  const f = c.files && c.files[0]; try { c.value = ''; } catch (err) { } if (!f) return;
  const parts = tag.split(':'), kind = parts[0], id = parts[1];
  const it = S.items.find(x => x.id === id); if (!it) return;
  const arr = kind === 'before' ? (it.before || []) : (it.after || []);
  if (arr.length >= PH_MAX) { toast('사진은 한 칸에 ' + PH_MAX + '장까지예요.'); return; }
  SC.readPhoto(f, async (err, res) => {
    if (err) { const b = $('wmsg-' + id); if (b) { b.textContent = err; b.classList.add('on'); } return; }
    try {
      const url = await SC.uploadDataUrl('care/' + kind + '/' + id, res.dataUrl);
      const patch = {};
      patch[kind === 'before' ? 'before_photos' : 'after_photos'] = arr.concat([url]);
      await SC.update('items', id, patch);
      toast('사진을 붙였어요.');
      await load();
    } catch (err2) {
      console.error(err2);
      const b = $('wmsg-' + id); if (b) { b.textContent = '사진을 올리지 못했어요.'; b.classList.add('on'); }
    }
  });
});

document.addEventListener('change', async e => {
  const c = e.target;
  if (c.dataset && c.dataset.cck) {
    const it = S.items.find(x => x.id === c.dataset.cck); if (!it) return;
    const checks = (it.checks || []).slice(); checks[+c.dataset.k] = c.checked;
    await patchItem(it.id, { checks: checks });
    return;
  }
  if (c.dataset && c.dataset.pck) {
    const p = S.picklePlan.find(x => x.id === c.dataset.pck); if (!p) return;
    try { await SC.update('pickle_plan', p.id, { done: c.checked }); await load(); toast(c.checked ? '오늘 할 일 완료!' : '다시 할 일로 돌렸어요.'); }
    catch (err) { toast('저장하지 못했어요.'); }
  }
});

/* ── 클릭 ── */
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;

  if (d.atab) { adminTab = d.atab; render(); if (adminTab === 'demand' && !demand && !demandBusy && demandPin) demandLoad(demandPin); return; }
  if (d.demandlogin) {
    const el = $('demand-pin'), v = String((el && el.value) || '').trim();
    if (!v) { demandMsg = '확인 번호를 넣어 주세요.'; render(); return; }
    await demandLoad(v); return;
  }
  if (d.demandtest !== undefined) { demandInclude = d.demandtest === '1'; if (demandPin) await demandLoad(demandPin); else render(); return; }
  if (d.demandrefresh) { if (demandPin) await demandLoad(demandPin); return; }
  if (d.demandlock) { demand = null; demandMsg = ''; render(); return; }
  if (d.icat) { itemCat = d.icat; render(); return; }
  if (d.wf) { workFilter = d.wf; render(); return; }
  if (d.mf) { memFilter = d.mf; render(); return; }
  if (d.open) { openId = openId === d.open ? null : d.open; render(); return; }
  if (d.phel !== undefined) {
    const parts = d.phtag.split(':'), kind = parts[0], id = parts[1];
    const it = S.items.find(x => x.id === id); if (!it) return;
    const arr = (kind === 'before' ? (it.before || []) : (it.after || [])).slice(); arr.splice(+d.phel, 1);
    const patch = {}; patch[kind === 'before' ? 'before_photos' : 'after_photos'] = arr;
    await patchItem(id, patch, '사진을 지웠어요.');
    return;
  }
  if (d.cg) { grades[d.cg] = d.v; render(); return; }
  if (d.cgo) { await patchItem(d.cgo, { status: 'inspect', checks: [] }, '입고 확인! 상태 검수로 이동했어요.'); openId = d.cgo; render(); return; }
  if (d.cpass) {
    const it = S.items.find(x => x.id === d.cpass); if (!it) return;
    await patchItem(it.id, { status: 'wash', grade: grades[it.id] || it.grade || 'A', checks: [] }, '검수 통과! 세척 작업대로 이동했어요.');
    openId = it.id; render(); return;
  }
  if (d.cdone) {
    const t = SC.today();
    await patchItem(d.cdone, { status: 'ready', checks: [], washed: t, staff_done: false }, '케어 완료! 대여 목록에 등록했어요.');
    openId = null; render(); return;
  }
  if (d.cship) { await patchItem(d.cship, { status: 'rented' }, '출고 처리했어요.'); openId = null; render(); return; }
  if (d.match) {
    try { await SC.update('wanted_reqs', d.match, { matched: true }); await load(); openId = null; toast('공급자 연결 알림을 보냈어요.'); }
    catch (err) { toast('저장하지 못했어요.'); }
    return;
  }
  if (d.asg) {
    const mgr = S.managers.find(m => m.name === d.st);
    if (mgr && !inWorkWindow(mgr)) { toast(`${mgr.name} 매니저 업무시간(${mgr.start}~${mgr.end}, ±10분) 외라 배정할 수 없어요.`); return; }
    await patchItem(d.asg, { assignee: d.st }, `${d.st}에게 배정했어요.`);
    return;
  }
  if (d.savenote) {
    const it = S.items.find(x => x.id === d.savenote), inp = $('note-' + d.savenote);
    if (it && inp) await patchItem(it.id, { note: inp.value.trim() }, '세부 지시사항을 저장했어요!');
    return;
  }
  if (d.autoassign) {
    const avail = S.managers.filter(inWorkWindow).map(m => m.name);
    if (!avail.length) { toast('현재 업무시간(±10분) 중인 매니저가 없어 배정할 수 없어요.'); return; }
    const work = S.items.filter(x => ['pickup', 'inspect', 'wash', 'ship'].includes(x.status));
    try {
      await Promise.all(work.map((it, idx) => SC.update('items', it.id, { assignee: avail[idx % avail.length] })));
      await load(); toast(`근무 중인 매니저 ${avail.length}명(${avail.join('·')})에게 배정했어요!`);
    } catch (err) { toast('배정하지 못했어요.'); }
    return;
  }
  if (d.savetime) {
    const m = S.managers.find(x => x.id === d.savetime);
    const s = $('ms-' + d.savetime) && $('ms-' + d.savetime).value, en = $('me-' + d.savetime) && $('me-' + d.savetime).value;
    if (m && s && en) {
      try { await SC.update('managers', m.id, { work_start: s, work_end: en }); await load(); toast(`${m.name} 매니저 업무시간을 ${s}~${en}로 저장했어요.`); }
      catch (err) { toast('저장하지 못했어요.'); }
    }
    return;
  }
  if (d.over5 !== undefined) { over5 = d.over5 === '1'; saveOver5(); render(); toast(over5 ? '5인 이상(연장·야간 1.5배) 기준 적용' : '5인 미만(1.0배) 기준 적용'); return; }
  if (d.ext) {
    const m = S.managers.find(x => x.id === d.ext); if (!m) return;
    const em = Number(d.em);
    const extMin = em === 0 ? 0 : Math.min(240, (m.extMin || 0) + em);
    try { await SC.update('managers', m.id, { ext_min: extMin }); await load(); toast(em === 0 ? '연장을 해제했어요.' : `${m.name} 매니저 업무를 ${extMin / 60}시간 연장했어요.`); }
    catch (err) { toast('저장하지 못했어요.'); }
    return;
  }
  if (d.savebonus) {
    const m = S.managers.find(x => x.id === d.savebonus);
    const el = $('mb-' + d.savebonus); const val = Math.max(0, Number(el && el.value) || 0);
    if (m) {
      try { await SC.update('managers', m.id, { bonus: val }); await load(); toast(`${m.name} 매니저 상여금 ${won(val)} 반영했어요.`); }
      catch (err) { toast('저장하지 못했어요.'); }
    }
    return;
  }
  if (d.savebank) {
    const m = S.managers.find(x => x.id === d.savebank);
    const el = $('mbk-' + d.savebank); const val = (el && el.value.trim()) || '';
    if (m) {
      try { await SC.update('managers', m.id, { bank: val || '계좌 미등록' }); await load(); toast(`${m.name} 매니저 계좌를 저장했어요.`); }
      catch (err) { toast('저장하지 못했어요.'); }
    }
    return;
  }
  if (d.addmgr) {
    const name = $('mgr-name').value.trim(), phone = $('mgr-phone').value.trim(), role = $('mgr-role').value.trim() || '현장 담당';
    const bank = ($('mgr-bank') && $('mgr-bank').value.trim()) || '계좌 미등록';
    const start = ($('mgr-start') && $('mgr-start').value) || '09:00', end = ($('mgr-end') && $('mgr-end').value) || '18:00';
    if (!name) { toast('매니저 이름을 입력해 주세요.'); return; }
    if (S.managers.some(m => m.name === name)) { toast('이미 등록된 이름이에요.'); return; }
    try {
      await SC.insert('managers', { id: uid('m'), name: name, phone: phone || '연락처 미입력', role: role, bank: bank, work_start: start, work_end: end, ext_min: 0, bonus: 0, paid: false });
      await load(); toast(`${name} 매니저를 등록했어요! 매니저 앱에서 같은 이름·연락처로 로그인할 수 있어요.`);
    } catch (err) { toast('등록하지 못했어요.'); }
    return;
  }
  if (d.paymgr) {
    const m = S.managers.find(x => x.id === d.paymgr);
    if (m) {
      try { await SC.update('managers', m.id, { paid: !m.paid }); await load(); toast(!m.paid ? `${m.name} 매니저 급여 지급 완료 처리했어요.` : '지급 대기로 되돌렸어요.'); }
      catch (err) { toast('저장하지 못했어요.'); }
    }
    return;
  }
  if (d.delmgr) {
    const m = S.managers.find(x => x.id === d.delmgr); if (!m) return;
    try {
      const ids = S.items.filter(x => x.assignee === m.name).map(x => x.id);
      await Promise.all(ids.map(id => SC.update('items', id, { assignee: '관리자' })));
      await SC.remove('managers', m.id);
      await load(); toast('매니저를 삭제했어요.');
    } catch (err) { toast('삭제하지 못했어요.'); }
    return;
  }
  if (d.pay) {
    const s = S.suppliers.find(x => x.id === d.pay);
    if (s) {
      try { await SC.update('suppliers', s.id, { paid: !s.paid }); await load(); toast(!s.paid ? `${s.name} 님 입금 완료 처리했어요.` : '입금 대기로 되돌렸어요.'); }
      catch (err) { toast('저장하지 못했어요.'); }
    }
    return;
  }
});

$('reset-btn').addEventListener('click', async () => { grades = {}; openId = null; await load(); toast('서버의 최신 상태로 새로 불러왔어요.'); });

SC.watch(() => load());
render();
load().then(() => { booted = true; });
}
