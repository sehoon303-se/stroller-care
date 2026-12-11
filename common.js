/* =====================================================================
   stroller-care · 공용 모듈 (대여자·공급자·관리자·매니저 공용)
   - Supabase REST(PostgREST) + Storage를 fetch로 직접 호출 (CDN 실패해도 동작)
   - supabase-js가 로드되어 있으면 Realtime 구독, 아니면 자동 새로고침(polling)
   - service_role 키는 절대 사용하지 않음 (공개 키만)
   ===================================================================== */
/* 진단용: 페이지에서 난 오류를 모아 둡니다(콘솔 확인용). */
window.__SC_ERRORS = window.__SC_ERRORS || [];
window.addEventListener('error', function (e) {
  try { window.__SC_ERRORS.push(String(e.message || e.type) + ' @ ' + (e.filename || '') + ':' + (e.lineno || 0)); } catch (x) { }
});
window.addEventListener('unhandledrejection', function (e) {
  try { window.__SC_ERRORS.push('promise: ' + ((e.reason && (e.reason.message || e.reason)) || 'unknown')); } catch (x) { }
});

window.SC = (function () {
  const SB_URL = 'https://aliwmffcigzsqixtskpe.supabase.co';
  const KEY_PUB = 'sb_publishable_bZRQsZW-37LByNVpvUTHUQ_FEMNEWAI';
  const KEY_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFsaXdtZmZjaWd6c3FpeHRza3BlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NzU2ODgsImV4cCI6MjExMjU1MTY4OH0.kR6Vcf1hUdZCVUAk2tnc6BtDIxl5XeVLZhob4TN39FU';
  const TABLES = ['items', 'rentals', 'wash_orders', 'wanted_reqs', 'suppliers', 'renters', 'managers', 'pickle_plan'];
  const BUCKET = 'item-photos';

  const st = { key: null, sb: null, rt: 'none', lastOk: 0, lastErr: '' };

  /* ---------- 유틸 ---------- */
  const won = n => Math.round(Number(n) || 0).toLocaleString('ko-KR') + '원';
  const num = n => Math.round(Number(n) || 0).toLocaleString('ko-KR');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const nowISO = () => new Date().toISOString();
  const pad2 = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return (d.getMonth() + 1) + '/' + pad2(d.getDate()); };

  /* ---------- 키 선택 (publishable 우선, 실패 시 legacy anon) ---------- */
  async function pickKey() {
    if (st.key) return st.key;
    for (const k of [KEY_PUB, KEY_ANON]) {
      try {
        const r = await fetch(SB_URL + '/rest/v1/items?select=id&limit=1', { headers: { apikey: k } });
        if (r.ok) { st.key = k; return k; }
      } catch (e) { /* 다음 키 시도 */ }
    }
    st.key = KEY_PUB;
    return st.key;
  }

  /* ---------- REST ---------- */
  function qs(params) {
    const p = Object.keys(params || {}).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
    return p.length ? '?' + p.join('&') : '';
  }
  async function rest(path, opts) {
    opts = opts || {};
    await pickKey();
    const headers = Object.assign({ apikey: st.key }, opts.headers || {});
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    const r = await fetch(SB_URL + '/rest/v1/' + path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
    });
    const txt = await r.text();
    if (!r.ok) { st.lastErr = r.status + ' ' + txt.slice(0, 160); throw new Error(st.lastErr); }
    st.lastOk = Date.now();
    return txt ? JSON.parse(txt) : null;
  }
  const list = (table, order) => rest(table + qs({ select: '*', order: order || 'id.asc' }));
  const insert = (table, row) => rest(table + '?select=*', { method: 'POST', body: row, headers: { Prefer: 'return=representation' } }).then(rows => rows && rows[0]);
  const update = (table, id, patch) => rest(table + '?id=eq.' + encodeURIComponent(id) + '&select=*', { method: 'PATCH', body: patch, headers: { Prefer: 'return=representation' } }).then(rows => rows && rows[0]);
  const remove = (table, id) => rest(table + '?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
  const upsert = (table, row) => rest(table + '?select=*', { method: 'POST', body: row, headers: { Prefer: 'resolution=merge-duplicates,return=representation' } }).then(rows => rows && rows[0]);

  /* ---------- Storage ---------- */
  async function uploadBlob(prefix, blob, ext) {
    await pickKey();
    const path = String(prefix || 'misc').replace(/^\/+|\/+$/g, '') + '/' +
      Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7) + '.' + (ext || 'jpg');
    const r = await fetch(SB_URL + '/storage/v1/object/' + BUCKET + '/' + path, {
      method: 'POST',
      headers: { apikey: st.key, 'Content-Type': blob.type || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': '3600' },
      body: blob
    });
    if (!r.ok) { const t = await r.text(); throw new Error('사진 업로드 실패 ' + r.status + ' ' + t.slice(0, 120)); }
    return SB_URL + '/storage/v1/object/public/' + BUCKET + '/' + path;
  }
  async function uploadDataUrl(prefix, dataUrl) {
    const blob = await (await fetch(dataUrl)).blob();
    return uploadBlob(prefix, blob, 'jpg');
  }

  /* ---------- 사진 읽기(축소) + 임시 보관함 ---------- */
  function readPhoto(file, cb) {
    if (!file) { cb('사진 파일을 찾지 못했어요.'); return; }
    if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name || '')) { cb('사진 파일만 붙일 수 있어요.'); return; }
    const fr = new FileReader();
    fr.onerror = () => cb('사진을 읽지 못했어요. 다시 한 번 골라 주세요.');
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => cb('이 사진은 열 수 없어요. HEIC 사진은 JPEG로 바꿔 주세요.');
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          if (!w || !h) { cb('사진 크기를 읽지 못했어요.'); return; }
          const ratio = Math.min(1, 1200 / Math.max(w, h));
          w = Math.round(w * ratio); h = Math.round(h * ratio);
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const g = c.getContext('2d');
          if (!g) { cb('사진을 처리하지 못했어요.'); return; }
          g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
          cb(null, { dataUrl: c.toDataURL('image/jpeg', 0.78), w: w, h: h });
        } catch (e) { cb('사진을 줄이는 데 실패했어요. 다른 사진으로 해 보세요.'); }
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  let seq = 0;
  const box = {};
  const photos = {
    list(tag) { return (box[tag] || []).slice(); },
    add(tag, obj, max) {
      const arr = box[tag] || (box[tag] = []);
      if (arr.length >= (max || 4)) return 'full';
      obj._k = obj._k || ('ph' + (++seq));
      arr.push(obj);
      return 'ok';
    },
    del(k) { for (const t in box) { const i = box[t].findIndex(o => o._k === k); if (i >= 0) { box[t].splice(i, 1); return true; } } return false; },
    delTag(tag) { delete box[tag]; },
    move(from, to) { box[to] = (box[to] || []).concat(box[from] || []); delete box[from]; }
  };

  /* ---------- 급여 계산 (2026 최저시급 10,320원 · 4대보험) ---------- */
  const MIN_WAGE = { 2025: 10030, 2026: 10320 };
  const payYear = new Date().getFullYear();
  const WAGE = MIN_WAGE[payYear] || 10320;
  function toMin(hhmm) { const p = String(hhmm || '09:00').split(':'); return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0); }
  function fmtMin(m) { const mm = ((m % 1440) + 1440) % 1440; return pad2(Math.floor(mm / 60)) + ':' + pad2(mm % 60); }
  function effEndMin(m) { return toMin(m && m.end) + Number(m && m.extMin || 0); }
  function payroll(m, over5) {
    m = m || {};
    const s = toMin(m.start), e0 = toMin(m.end), e = e0 + Number(m.extMin || 0);
    const rawMin = e0 >= s ? (e0 - s) : (1440 - s + e0);
    const breakMin = rawMin >= 480 ? 60 : (rawMin >= 240 ? 30 : 0);
    const baseMin = Math.max(0, rawMin - breakMin);
    const extMin = Number(m.extMin || 0);
    let nightMin = 0;
    for (let t = s; t < s + rawMin + extMin; t += 10) {
      const tod = ((t % 1440) + 1440) % 1440;
      if (tod >= 1320 || tod < 360) nightMin += 10;
    }
    const basePay = Math.round((baseMin / 60) * WAGE);
    const extPay = Math.round((extMin / 60) * WAGE * (over5 ? 1.5 : 1.0));
    const nightPay = over5 ? Math.round((nightMin / 60) * WAGE * 0.5) : 0;
    const bonus = Math.max(0, Number(m.bonus) || 0);
    const gross = basePay + extPay + nightPay + bonus;
    const fl10 = v => Math.floor(v / 10) * 10;
    const np = fl10(gross * 0.0475);
    const hi = fl10(gross * 0.03595);
    const ltc = fl10(hi * 0.1314);
    const ei = fl10(gross * 0.009);
    const insTotal = np + hi + ltc + ei;
    return {
      baseMin, extMin, nightMin, basePay, extPay, nightPay, bonus, total: gross,
      np, hi, ltc, ei, insTotal, netPay: Math.max(0, gross - insTotal), effEnd: fmtMin(e)
    };
  }

  /* ---------- 실시간 ---------- */
  let onChange = null, busy = false;
  function debounce(fn, ms) { let t; return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(null, a), ms); }; }
  async function startChannel() {
    if (!window.supabase || !window.supabase.createClient) { st.rt = 'poll'; return; }
    try {
      await pickKey();
      st.sb = window.supabase.createClient(SB_URL, st.key, { auth: { persistSession: false, autoRefreshToken: false } });
      const ch = st.sb.channel('sc-realtime');
      TABLES.forEach(t => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => fire('realtime')));
      ch.subscribe(s => { st.rt = s === 'SUBSCRIBED' ? 'realtime' : (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' ? 'poll' : st.rt); notifyStatus(); });
      setTimeout(() => { if (st.rt === 'none') st.rt = 'poll'; notifyStatus(); }, 6000);
      return ch;
    } catch (e) { st.rt = 'poll'; notifyStatus(); }
  }
  const fire = debounce(function (why) {
    if (!onChange || busy) return;
    busy = true;
    Promise.resolve(onChange(why)).catch(() => {}).then(() => { busy = false; });
  }, 400);
  function watch(fn, pollMs) {
    onChange = fn;
    startChannel();
    setInterval(() => { if (!document.hidden) fire('poll'); }, pollMs || 12000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) fire('visible'); });
  }
  let statusFn = null;
  function notifyStatus() { if (statusFn) try { statusFn(st.rt); } catch (e) {} }
  function onStatus(fn) { statusFn = fn; notifyStatus(); }

  /* ---------- 닉네임(호칭) ----------
     nickname 컬럼이 있으면 DB에도 같이 저장하고, 없으면(스키마 미적용) 조용히 건너뜁니다.
     화면 표시는 localStorage 세션 값으로 항상 동작하므로 로그인 흐름은 그대로입니다. */
  let nickState = '';   /* '' 모름 · 'ok' 컬럼 있음 · 'none' 컬럼 없음 */
  async function saveNickname(table, id, nickname) {
    const nick = String(nickname == null ? '' : nickname).trim();
    if (!id || !nick || nickState === 'none') return false;
    try {
      await rest(table + '?id=eq.' + encodeURIComponent(id) + '&select=id,nickname',
        { method: 'PATCH', body: { nickname: nick }, headers: { Prefer: 'return=representation' } });
      nickState = 'ok';
      return true;
    } catch (e) {
      if (/nickname/i.test(String((e && e.message) || e))) nickState = 'none';
      return false;
    }
  }

  /* ---------- 공통 로그인(전화번호 기준 upsert) ---------- */
  async function findPerson(table, phone) {
    const rows = await list(table);
    const norm = String(phone || '').replace(/[^0-9]/g, '');
    return rows.find(r => String(r.phone || '').replace(/[^0-9]/g, '') === norm) || null;
  }

  return {
    SB_URL, BUCKET, TABLES, st,
    init: pickKey, list, insert, update, remove, upsert,
    uploadBlob, uploadDataUrl, readPhoto, photos,
    watch, onStatus, findPerson, saveNickname,
    won, num, esc, uid, nowISO, today, pad2,
    payroll, toMin, fmtMin, effEndMin, WAGE,
    lastError: () => st.lastErr
  };
})();
