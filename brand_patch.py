#!/usr/bin/env python3
# web/stroller-care/brand_patch.py
# 브랜드(리보카 RiBoCa · 리보카 Ride / Bounce / Care / Share) 반영 패치.
# build.py 가 mini-apps 원본에서 페이지를 만든 뒤 이 패치를 적용합니다.
#   - 상호명·설명 문구·슬로건: 마크업(문구)만 교체
#   - 서비스 메뉴 4종(리보카 Ride / Bounce / Care / Share): 마크업 추가 — 동작은 parts/*.js
#   - 로고(assets/riboca-logo.png): 파비콘·apple-touch-icon·상단 헤더 아이콘
#     (로그인 화면 상단의 큰 로고는 사용자 요청으로 제거 — 헤더의 작은 로고만 둡니다)
#   - 색: 확정된 브랜드 팔레트를 CSS 변수로 덮어쓰기(원본 규칙은 그대로 두고 맨 뒤에서 재정의)
#
# [브랜드 팔레트]
#   Aqua Ride   #34CBD6  (진한 톤 #149BA6 / 소형 글자용 #117F89)
#   Coral Bounce#FD623C  (진한 톤 #D8401F)
#   Mint Care   #65C17A  (진한 톤 #2F9447)
#   Charcoal    #55595B
#   Warm Cream  #F8DEC4  (포인트로만: 진한 카드 위 글자·토글 손잡이)
#   Soft Ivory  #FBECDD  (팔레트 기준값 — 앱 바탕으로는 더 밝은 톤을 씁니다)
#
# [2026-12-12 사용자 요청] "앱 베이지 바탕화면의 갈색 계열이 너무 어둡다"
#   → 앱 바탕을 크림·베이지에서 아주 옅은 아쿠아(#F6FCFD)·민트 틴트로 바꿉니다.
#     · 앱 바탕(paper)  #F6FCFD  (화이트에 가까운 아쿠아 틴트)
#     · 바깥 배경(body) #E4F1F4  (옅은 아쿠아 그레이)
#     · 선(line)        #D8E9EC  (따뜻한 베이지 선 → 옅은 아쿠아 그레이 선)
#     · 화면 위 그라데이션도 크림 #F8DEC4 → 아쿠아 #DDF3F8 · 민트 #E9F7EE
#   · Warm Cream #F8DEC4 은 진한 카드 위 포인트로만 남깁니다.
#   · 글자색(Charcoal #55595B)·기능성 테두리·상태 배지 색은 그대로 둡니다.
#
# 주의: 사용자가 직접 지정한 기능성 테두리는 절대 건드리지 않습니다.
#   대여 앱  이용현황 #B1383A(붉은) · 대여 가능 목록 #2F8F62(녹색)
#   공급자   보유제품 #2F8F62(녹색) · 새 제품 등록 #D9383A(붉은)
#   관리자   공급자 #D9383A(붉은) · 수요자 #2F8F62(녹색) · 매니저 #E5D200(노란 형광)

TAGLINE = '아이 탈것·놀이기구 케어 렌탈'
SLOGAN = '타고, 뛰고, 깨끗하게. 리보카'

LOGO = 'assets/riboca-logo.png'
APPLE_ICON = 'assets/apple-touch-icon.png'
# 로고 자산을 바꿀 때 브라우저·홈화면 캐시가 옛 그림을 붙들지 않도록 붙이는 버전 표식
LOGO_VER = '?v=20261212b'  # 2026-12-12 최종 로고('예수의 빛' 3곳 — i 위 1 + 아래 문구 사이 2)

# 대문자 R·B·C 를 각각 Aqua · Coral · Mint 로 강조한 워드마크
W = (('R', '#149BA6'), ('i', None), ('B', '#D8401F'), ('o', None), ('C', '#2F9447'), ('a', None))


def wordmark(*_ignored):
    """`RiBoCa` — R=아쿠아, B=코랄, C=민트로 강조한 워드마크."""
    body = ''.join(f'<b style="font-weight:900;color:{c}">{ch}</b>' if c else ch for ch, c in W)
    return ('<em style="font-style:normal;font:700 10px var(--mono);letter-spacing:.08em;'
            'color:var(--mute);margin-left:2px;position:relative;top:-1px">'
            + body + '</em>')


def brand_block(name, accent='--mint-dk'):
    """상호(`리보카 …RiBoCa`) + 설명 문구를 항상 함께 두는 헤더 블록."""
    return ('<span class="brand-name" style="display:flex;flex-direction:column;line-height:1.16">'
            f'<span>{name} {wordmark(accent)}</span>'
            '<span style="font:600 9.5px Pretendard,sans-serif;color:var(--mute);letter-spacing:-.005em">'
            f'{TAGLINE}</span></span>')


def _rep(text, old, new, count=0):
    n = text.count(old)
    assert n >= 1, f'패치 대상 문자열을 찾지 못했습니다: {old[:70]}'
    return text.replace(old, new, count if count else -1)


def logo_img(size, cls=''):
    c = f' class="{cls}"' if cls else ''
    return (f'<img{c} src="{LOGO}{LOGO_VER}" alt="리보카 RiBoCa" width="{size}" height="{size}" '
            'decoding="async">')


# ── 1. 파비콘 · apple-touch-icon ─────────────────────────────────────────────
LOGO_HEAD = (
    f'<link rel="icon" type="image/png" sizes="512x512" href="{LOGO}{LOGO_VER}">\n'
    f'<link rel="shortcut icon" href="{LOGO}{LOGO_VER}">\n'
    f'<link rel="apple-touch-icon" sizes="180x180" href="{APPLE_ICON}{LOGO_VER}">\n'
    '<meta name="theme-color" content="#F6FCFD">\n'
)

# ── 2. 상단 헤더: 브랜드 텍스트 왼쪽의 작은 정사각 로고(34~36px) ──────────────
HEADER_SVG = '''        <span class="brand-mark">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"><path d="M3.6 12.6 11.4 4.8h7.8v7.8l-7.8 7.8z"/><circle cx="15.6" cy="8.4" r="1.3"/></svg>
        </span>'''
HEADER_SVG_NEW = '        <span class="brand-mark logo">' + logo_img(36) + '</span>'

# ── 3. 페이지별 색 덮어쓰기 ─────────────────────────────────────────────────
BASE_ROOT = '''  color-scheme:light;
  --paper:#F6FCFD;--card:#FFFFFF;--ink:#3B4042;--mute:#55595B;--line:#D8E9EC;
  --sh:0 10px 28px rgba(59,72,75,.07);
  --mint:#34CBD6;--mint-dk:#149BA6;--mint-bg:#E3F7F9;
  --coral:#FD623C;--coral-dk:#D8401F;--coral-bg:#FFEAE3;
  --butter:#F7CE7A;--butter-bg:#FDF4E1;--sky:#8FB6DE;--sky-bg:#EBF2FB;
  --care:#65C17A;--care-dk:#2F9447;--care-bg:#EAF6EC;
  --cream:#F8DEC4;--ivory:#FBECDD;--charcoal:#55595B;'''

LOGO_CSS = '''.brand-mark.logo{width:36px;height:36px;border-radius:11px;background:#fff;box-shadow:0 4px 10px rgba(85,89,91,.16);overflow:hidden;display:block;flex:none}
.brand-mark.logo img{width:100%;height:100%;display:block;object-fit:cover}
.login-wrap{min-height:0;overflow-y:auto}'''

# 대여 앱(index) — 주 색은 리보카 Ride 아쿠아
# 2026-12-12 밝은 바탕: 어두운 갈색 베이지·탁한 크림 → 화이트 + 아쿠아·민트 옅은 틴트
#   (바탕·카드·헤더·로그인 배경 안쪽의 크림색 판·입력칸을 밝게 바꾸되,
#    이용현황(붉음)·대여 가능(녹색)·공급자/수요자·매니저(노란 형광) 같은 기능성 색은 건드리지 않습니다)
BRIGHT = '''
/* ── 2026-12-12 밝은 바탕 ── */
.fld input,.fld select{background:#F4FBFC}
.pill,.search,.opt,.sum,.rate,.form-add input,.gbtn,.ba-col,.asg,.mgr-form input,.cust-box,.lock-time{background:#F4FBFC}
.ph-t{background:#EFF8FA}
.sum,.rate{border-color:#CFE7EB}
.sum .tot{border-top-color:#CFE7EB}
.opt .bx{border-color:#D5E6EA}
.tgl .knob{background:#E7F1F3}
.search input::placeholder,.fld input::placeholder{color:#98A6A9}
.hero::after{background:linear-gradient(to top,rgba(255,255,255,.62),rgba(255,255,255,0))}
.ck-i{color:#4F5557}'''

CSS_INDEX = '''/* ===== 리보카 RiBoCa 브랜드 ===== */
:root{
''' + BASE_ROOT + '''
}
body{background:#E4F1F4}
.app{background-image:
  radial-gradient(120% 62% at 6% -8%,#FFFFFF 0%,rgba(255,255,255,0) 62%),
  radial-gradient(90% 50% at 104% 0%,#DDF3F8 0%,rgba(221,243,248,0) 56%),
  radial-gradient(70% 44% at 50% 106%,#E9F7EE 0%,rgba(233,247,238,0) 60%),
  radial-gradient(rgba(85,95,97,.03) .5px,rgba(0,0,0,0) .6px),
  radial-gradient(rgba(85,95,97,.018) .5px,rgba(0,0,0,0) .6px);
  background-size:auto,auto,auto,6px 6px,13px 13px;background-position:0 0,0 0,0 0,0 0,4px 7px}
.sticky-cta{background:rgba(248,253,254,.94)}

/* 로고 */
''' + LOGO_CSS + '''
.brand-mark{background:var(--mint-dk);box-shadow:0 4px 10px rgba(20,155,166,.22)}
.btn-primary,.login-btn,.cta{box-shadow:0 8px 18px rgba(20,155,166,.26)}
.cta.coral{background:var(--coral-dk);box-shadow:0 10px 22px rgba(216,64,31,.22)}
#scr-wash .cta.coral{background:var(--care-dk);box-shadow:0 10px 22px rgba(47,148,71,.24)}

/* 서비스 라인: Ride 아쿠아 · Bounce 코랄 · Care 민트 · Share 아쿠아/민트 */
#ask-line .pill{background:#fff;border-color:var(--line)}
#ask-line .pill[data-line="전체"]{--pl:#34CBD6;--pl-dk:#117F89;--pl-bg:#E3F7F9}
#ask-line .pill[data-line="리보카 Ride"]{--pl:#34CBD6;--pl-dk:#117F89;--pl-bg:#E3F7F9}
#ask-line .pill[data-line="리보카 Bounce"]{--pl:#FD623C;--pl-dk:#B93B18;--pl-bg:#FFEAE3}
#ask-line .pill[data-line="리보카 Care"]{--pl:#65C17A;--pl-dk:#2A7C3D;--pl-bg:#EAF6EC}
#ask-line .pill[data-line="리보카 Share"]{--pl:#34CBD6;--pl-dk:#2A7C3D;--pl-bg:#E4F7F0}
#ask-line .pill b{color:var(--pl-dk)}
#ask-line .pill.on{background:var(--pl-bg);border-color:var(--pl);color:var(--pl-dk);box-shadow:inset 0 0 0 1px var(--pl)}
#ask-cat[data-line="리보카 Bounce"] .pill.on{background:var(--coral-bg);border-color:var(--coral);color:#B93B18;box-shadow:inset 0 0 0 1px var(--coral)}
.ln{font-weight:700;color:#117F89}
.ln.bounce{color:var(--coral-dk)}

/* 리보카 Care = 민트 */
.wash-hero{background:var(--care-bg);border-color:#CDE9D5}
.wash-hero h2{color:#226B37}
.wash-hero p{color:#38794A}
.wash-cta{background:var(--care-bg);border-color:#CDE9D5}
.wash-cta .wash-ico{background:var(--care-dk)}
.wash-cta .ws,.wash-cta .wa{color:#2A7038}
#wash-items .pill.coral.on,#wash-ways .pill.coral.on,#wash-days .pill.coral.on{background:var(--care-bg);border-color:var(--care);color:#2A7C3D;box-shadow:inset 0 0 0 1px var(--care)}
.caretag,.ph-card{border-color:var(--care)}
.tag-badge{color:#2A7C3D;background:var(--care-bg);border-color:var(--care)}
#scr-wash .sec-t span{color:#2A7C3D;font-weight:700;font-size:12px}
.ct-title,.cs{color:#2A7C3D}
.grade{background:#2A7C3D}
.avail{color:#2A7C3D;border-color:var(--care)}
.chip.on{background:var(--mint-dk)}
.eyebrow i{background:var(--mint)}''' + BRIGHT

# 공급자 앱(supplier) — 리보카 Share: 민트 + 아쿠아
CSS_SUPPLIER = '''/* ===== 리보카 RiBoCa 브랜드 ===== */
:root{
  color-scheme:light;
  --paper:#F6FCFD;--card:#FFFFFF;--ink:#3B4042;--mute:#55595B;--line:#D8E9EC;
  --sh:0 10px 28px rgba(59,72,75,.07);
  --mint:#65C17A;--mint-dk:#2F9447;--mint-bg:#EAF6EC;
  --coral:#FD623C;--coral-dk:#D8401F;--coral-bg:#FFEAE3;
  --butter:#F7CE7A;--butter-dk:#A9791B;--butter-bg:#FDF4E1;
  --sky:#8FB6DE;--sky-bg:#EBF2FB;
  --brand:#34CBD6;--brand-dk:#149BA6;--brand-bg:#E3F7F9;
  --cream:#F8DEC4;--ivory:#FBECDD;--charcoal:#55595B;
}
body{background:#E4F1F4}
.app{background-image:
  radial-gradient(110% 55% at 100% -6%,#DDF3F8 0%,rgba(221,243,248,0) 60%),
  radial-gradient(90% 46% at -6% 4%,#E9F7EE 0%,rgba(233,247,238,0) 58%),
  radial-gradient(rgba(85,95,97,.03) .5px,rgba(0,0,0,0) .6px),
  radial-gradient(rgba(85,95,97,.018) .5px,rgba(0,0,0,0) .6px);
  background-size:auto,auto,6px 6px,13px 13px;background-position:0 0,0 0,0 0,4px 7px}

/* 로고 */
''' + LOGO_CSS + '''
/* 리보카 Share = 민트, 주 동작·강조는 아쿠아 */
.eyebrow{color:var(--brand-dk)}
.eyebrow i{background:var(--brand)}
.login-btn,.reg-btn{background:var(--brand-dk);box-shadow:0 8px 18px rgba(20,155,166,.24)}
.ledger{background:linear-gradient(145deg,#3F4446 0%,#55595B 100%)}
.ledger::before{background:radial-gradient(circle,rgba(52,203,214,.34) 0%,rgba(52,203,214,0) 72%)}
.lg-l span{background:var(--brand);color:#0C4A50}
.lg-amt em{color:var(--cream)}
.lg-note-row b{color:var(--cream)}
.tgl.on{background:var(--brand-dk);border-color:var(--brand-dk)}
.tgl.on .knob{background:var(--cream)}
.reg-h span{color:var(--mute)}
.st-ready{color:var(--mint-dk);background:var(--mint-bg);border-color:var(--mint)}
.ln{font-weight:800;font-size:9.5px;border-radius:5px;padding:1px 5px;background:var(--mint-bg);color:#2A7C3D}
.ln[data-line="리보카 Bounce"]{background:var(--coral-bg);color:var(--coral-dk)}
.ln[data-line="리보카 Ride"]{background:var(--brand-bg);color:#117F89}''' + BRIGHT

# 관리자 앱(admin) — 운영 화면: 아쿠아 + 아이보리
CSS_ADMIN = '''/* ===== 리보카 RiBoCa 브랜드 ===== */
:root{
  color-scheme:light;
  --paper:#F6FCFD;--card:#FFFFFF;--ink:#3B4042;--mute:#55595B;--line:#D8E9EC;
  --sh:0 10px 28px rgba(59,72,75,.07);
  --accent:#149BA6;--accent-bg:#E3F7F9;
  --warn:#8A7312;--warn-bg:#FDF3DC;
  --brand:#34CBD6;--brand-dk:#149BA6;--brand-bg:#E3F7F9;
  --mint:#65C17A;--mint-dk:#2F9447;--mint-bg:#EAF6EC;
  --coral:#FD623C;--coral-dk:#D8401F;--coral-bg:#FFEAE3;
  --cream:#F8DEC4;--ivory:#FBECDD;--charcoal:#55595B;
}
body{background:#E4F1F4}
.app{background-image:
  radial-gradient(120% 58% at 4% -8%,#FFFFFF 0%,rgba(255,255,255,0) 62%),
  radial-gradient(90% 50% at 104% 0%,#DDF3F8 0%,rgba(221,243,248,0) 56%),
  radial-gradient(70% 44% at 50% 106%,#E9F7EE 0%,rgba(233,247,238,0) 60%);
  background-size:auto,auto,auto;background-position:0 0,0 0,0 0}
.brand .brand-mark.logo{width:34px;height:34px;border-radius:10px;background:#fff;box-shadow:0 3px 8px rgba(85,89,91,.16);overflow:hidden;display:block;flex:none}
.brand .brand-mark.logo img{width:100%;height:100%;display:block;object-fit:cover}
.kpi.acc b{color:var(--brand-dk)}
.pickle-box{border-color:var(--brand)}
.tab.on,.gbtn.on,.asg.on{background:var(--charcoal);border-color:var(--charcoal)}''' + BRIGHT

# 매니저 앱(manager) — 운영 화면: 아쿠아 + 아이보리
CSS_MANAGER = '''/* ===== 리보카 RiBoCa 브랜드 ===== */
:root{
  color-scheme:light;
  --paper:#F6FCFD;--card:#FFFFFF;--ink:#3B4042;--mute:#55595B;--line:#D8E9EC;
  --sh:0 10px 28px rgba(59,72,75,.07);
  --accent:#149BA6;--accent-bg:#E3F7F9;
  --warn:#8A7312;--warn-bg:#FDF3DC;
  --brand:#34CBD6;--brand-dk:#149BA6;--brand-bg:#E3F7F9;
  --mint:#65C17A;--mint-dk:#2F9447;--mint-bg:#EAF6EC;
  --coral:#FD623C;--coral-dk:#D8401F;--coral-bg:#FFEAE3;
  --cream:#F8DEC4;--ivory:#FBECDD;--charcoal:#55595B;
}
body{background:#E4F1F4}
.app{background-image:
  radial-gradient(120% 58% at 4% -8%,#FFFFFF 0%,rgba(255,255,255,0) 62%),
  radial-gradient(90% 50% at 104% 0%,#DDF3F8 0%,rgba(221,243,248,0) 56%),
  radial-gradient(70% 44% at 50% 106%,#E9F7EE 0%,rgba(233,247,238,0) 60%);
  background-size:auto,auto,auto;background-position:0 0,0 0,0 0;
  box-shadow:0 0 32px rgba(85,89,91,.08)}
.brand .brand-mark.logo{width:34px;height:34px;border-radius:10px;background:#fff;box-shadow:0 3px 8px rgba(85,89,91,.16);overflow:hidden;display:block;flex:none}
.brand .brand-mark.logo img{width:100%;height:100%;display:block;object-fit:cover}
.act{background:var(--brand-dk)}
.login-btn{background:var(--brand-dk);box-shadow:0 8px 18px rgba(20,155,166,.22)}
.kpi.acc b{color:var(--brand-dk)}''' + BRIGHT

BRAND_CSS = {'index.html': CSS_INDEX, 'supplier.html': CSS_SUPPLIER,
             'admin.html': CSS_ADMIN, 'manager.html': CSS_MANAGER}


PATCH = {
    'index.html': [
        # 로그인 정보에 닉네임(선택) 칸 추가 — 이름·휴대폰·동네는 그대로 필수
        ('''        <p>이름과 휴대폰 번호, 받으실 동네만 입력하면 바로 이용할 수 있어요.</p>
        <label class="fld">이름<input id="auth-name" required placeholder="예: 정세훈"></label>''',
         '''        <p>이름과 휴대폰 번호, 받으실 동네를 입력하면 바로 이용할 수 있어요. 닉네임은 인사말에 표시돼요.</p>
        <label class="fld">이름<input id="auth-name" required placeholder="예: 정세훈"></label>
        <label class="fld">닉네임 (선택)<input id="auth-nick" placeholder="예: 리보카맘 / 세훈아빠"></label>'''),
        ('<title>유모차·카시트 대여</title>',
         f'<title>리보카 RiBoCa · {TAGLINE}</title>'),
        ('<span class="brand-name">유모차·카시트 대여</span>',
         brand_block('리보카')),
        ('''        <span class="eyebrow"><i></i>Care Center Sign In</span>
        <h1 class="hello">필요한 유모차·카시트<br>바로 빌려 보세요</h1>
        <p class="hello-sub">배송·회수 안내와 예약 확인을 위해 먼저 로그인해 주세요.</p>''',
         f'''        <span class="eyebrow"><i></i>RiBoCa · Care Rental</span>
        <h1 class="hello">타고, 뛰고, 깨끗하게.<br>리보카</h1>
        <p class="hello-sub">타고(Ride), 뛰놀고(Bounce), 깨끗하게 돌아오는(Care) 아이 물건 — 타는 것부터 세척만 맡기기, 맡기고 수익 받기까지.<br>배송·회수 안내와 예약 확인을 위해 먼저 로그인해 주세요.</p>'''),
        ('''          <span class="eyebrow"><i></i>Care Center</span>
          <h1 class="hello">필요한 유모차·카시트<br>있으신가요?</h1>
          <p class="hello-sub">검수 · 분해세척 · 살균을 마친 제품만<br>바로 빌려 드려요.</p>''',
         f'''          <span class="eyebrow"><i></i>RiBoCa · Care Rental</span>
          <h1 class="hello">우리 아이 탈것·놀이기구<br>깨끗하게 빌려 쓰세요</h1>
          <p class="hello-sub">아이는 크고, 물건은 돌고 — 검수 · 분해세척 · 살균을 마친 제품만<br>바로 빌려 드려요.</p>'''),
        ('''        <div class="ask">
          <div>
            <div class="step"><span class="n">1</span><span class="t">어떤 제품이 필요하세요?</span></div>
            <div id="ask-cat" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px"></div>
          </div>

          <div id="ask-type-wrap">
            <div class="step"><span class="n">2</span><span class="t">원하시는 형태가 있나요?</span></div>
            <div id="ask-types"></div>
          </div>

          <div>
            <div class="step"><span class="n">3</span><span class="t">얼마나 쓰실 예정인가요?</span><em>모델명 검색</em></div>''',
         '''        <div class="ask">
          <div>
            <div class="step"><span class="n">1</span><span class="t">어떤 서비스가 필요하세요?</span></div>
            <div id="ask-line" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px"></div>
          </div>

          <div>
            <div class="step"><span class="n">2</span><span class="t">어떤 제품이 필요하세요?</span></div>
            <div id="ask-cat" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px"></div>
          </div>

          <div id="ask-type-wrap">
            <div class="step"><span class="n">3</span><span class="t">원하시는 형태가 있나요?</span></div>
            <div id="ask-types"></div>
          </div>

          <div>
            <div class="step"><span class="n">4</span><span class="t">얼마나 쓰실 예정인가요?</span><em>모델명 검색</em></div>'''),
        ('''          <span style="flex:1">
            <span class="wt">우리 집 유모차·카시트 세척만 맡기기</span>
            <span class="ws">분해 세척·살균 35,000원~ · 집 앞 수거</span>
          </span>
          <span class="wa">›</span>
        </button>''',
         '''          <span style="flex:1">
            <span class="wt">리보카 Care · 집에 있는 물건 세척만 맡기기</span>
            <span class="ws">유모차·카시트·전동차·바운서 분해 세척·살균 25,000원~ · 집 앞 수거</span>
          </span>
          <span class="wa">›</span>
        </button>
        <a class="wash-cta" href="supplier.html" style="text-decoration:none;background:var(--mint-bg);border-color:var(--mint)">
          <span class="wash-ico" style="background:var(--mint-dk)"><svg width="26" height="26" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21h30v18H9z"/><path d="M9 21 7 13h34l-2 8"/><path d="M19 27h10M24 22v10"/></svg></span>
          <span style="flex:1">
            <span class="wt">리보카 Share · 내 아이 물건 맡기고 수익 받기</span>
            <span class="ws" style="color:var(--mint-dk)">수거·세척·대여는 리보카가 · 대여료 50% 정산</span>
          </span>
          <span class="wa" style="color:var(--mint-dk)">›</span>
        </a>'''),
        ('<span style="font-weight:700;font-size:17px;letter-spacing:-.02em">단독 세척 예약</span>',
         '<span style="font-weight:700;font-size:17px;letter-spacing:-.02em">리보카 Care · 세척만 맡기기</span>'),
        ('''      <div class="wash-hero">
        <h2>빌려주지 않아도 괜찮아요<br>세척만 맡기세요</h2>
        <p>대여용과 같은 분해 세척 · 살균 · 건조 · 안전 점검을 받아요</p>
      </div>
      <div><div class="sec-t">맡길 물건</div><div id="wash-items"></div></div>''',
         f'''      <div class="wash-hero">
        <h2>빌려주지 않아도 괜찮아요<br>리보카 Care, 세척만 맡기세요</h2>
        <p>집에 있는 아이 탈것·놀이기구를 대여용과 같은 분해 세척 · 살균 · 건조 · 안전 점검으로 돌려드려요</p>
      </div>
      <div><div class="sec-t">맡길 물건 <span>리보카 Care</span></div><div id="wash-items" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px"></div></div>'''),
        ('<div class="sec-t">맡길 유모차·카시트 상태 사진</div>',
         '<div class="sec-t">맡길 물건 상태 사진</div>'),
        ('<div class="ph-hint">유모차는 전체 모습이 보이게, 카시트는 시트와 벨트가 함께 보이게 찍어 둔 사진을 올려 주세요. 세척 전 상태를 남겨 두면 맡기고 받을 때 비교할 수 있어요.</div>',
         '<div class="ph-hint">제품 전체 모습이 보이게 찍어 둔 사진을 올려 주세요. 유모차·카시트는 시트와 벨트가 함께 보이면 더 좋아요. 세척 전 상태를 남겨 두면 맡기고 받을 때 비교할 수 있어요.</div>'),
    ],
    'supplier.html': [
        # 로그인 정보에 닉네임(선택) 칸 추가 — 이름·휴대폰·동네·계좌 흐름은 그대로
        ('''      <p>휴대폰 번호와 수거 동네만 입력하면 바로 시작할 수 있어요.</p>
      <label class="fld">이름<input id="auth-name" required placeholder="예: 정세훈"></label>''',
         '''      <p>휴대폰 번호와 수거 동네를 입력하면 바로 시작할 수 있어요. 닉네임·정산 계좌는 선택이에요.</p>
      <label class="fld">이름<input id="auth-name" required placeholder="예: 정세훈"></label>
      <label class="fld">닉네임 (선택)<input id="auth-nick" placeholder="예: 리보카맘 / 세훈아빠"></label>'''),
        ('<title>내 유모차·카시트 올리기</title>',
         '<title>리보카 Share · 리보카 RiBoCa</title>'),
        ('<span class="brand-name">내 유모차·카시트 올리기</span>',
         brand_block('리보카 Share')),
        ('''      <span class="eyebrow"><i></i>Supplier Sign In</span>
      <h1 class="hello">내 유모차·카시트로<br>매달 정산받기</h1>
      <p class="hello-sub">수거 안내와 매월 10일 정산금 입금을 위해 먼저 로그인해 주세요.</p>''',
         f'''      <span class="eyebrow"><i></i>RiBoCa Share · Supplier</span>
      <h1 class="hello">내 아이 물건으로<br>매달 정산받기</h1>
      <p class="hello-sub">리보카 Share — 내 아이 물건을 맡기고 수익 받기. 수거·세척·대여는 리보카가 맡고, 대여료의 50%를 정산해 드려요.<br>수거 안내와 매월 10일 정산금 입금을 위해 먼저 로그인해 주세요.</p>'''),
        ('''      <span class="eyebrow"><i></i>Supplier Ledger</span>
      <h1 class="hello">내 유모차·카시트로<br>매달 정산받는 장부</h1>
      <p class="hello-sub">제품을 등록하면 케어센터가 수거·세척·대여를 맡고, 대여료의 50%를 정산해 드려요.</p>''',
         f'''      <span class="eyebrow"><i></i>RiBoCa Share · Supplier Ledger</span>
      <h1 class="hello">내 아이 물건으로<br>매달 정산받는 장부</h1>
      <p class="hello-sub">리보카 Share — 제품을 등록하면 리보카가 수거·세척·대여를 맡고, 대여료의 50%를 정산해 드려요.</p>'''),
        ('<label class="fld">품목<select id="l-cat"><option>유모차</option><option>카시트</option><option>유아차</option><option>유아 전동차</option><option>웨건</option><option>붕붕카</option><option>아기식탁의자</option><option>신생아침대</option><option>바운서</option><option>점퍼루</option><option>쏘서</option></select></label>',
         '''<label class="fld">품목<select id="l-cat"><option>유모차</option><option>카시트</option><option>유아차</option><option>유아 전동차</option><option>웨건</option><option>붕붕카</option><option>아기식탁의자</option><option>신생아침대</option><option>바운서</option><option>점퍼루</option><option>쏘서</option></select></label>
      <div class="fld full"><span>서비스 라인</span><div id="l-line" style="height:42px;border:1px dashed var(--line);border-radius:12px;padding:0 12px;display:flex;align-items:center;font-weight:700;font-size:13px;background:var(--paper)">리보카 Ride · 타는 것</div></div>'''),
        ('<div class="ph-hint">유모차는 전체 모습이 보이게, 카시트는 시트와 벨트가 함께 보이게 찍어 둔 사진을 올려 주세요. 이 사진은 케어센터가 검수할 때 함께 보고, 대여자에게 보이는 대표 사진이 돼요.</div>',
         '<div class="ph-hint">제품 전체 모습이 보이게 찍어 둔 사진을 올려 주세요. 리보카가 검수할 때 함께 보고, 대여자에게 보이는 대표 사진이 돼요.</div>'),
        ('<div class="ph-hint" id="sheet-hint">첫 번째 사진이 대표 사진이 돼요. 유모차는 전체 모습이, 카시트는 시트와 벨트가 함께 보이게 찍어 둔 사진을 올려 주세요.</div>',
         '<div class="ph-hint" id="sheet-hint">첫 번째 사진이 대표 사진이 돼요. 제품 전체 모습이 보이게 찍어 둔 사진을 올려 주세요.</div>'),
    ],
    'admin.html': [
        ('<title>유모차·카시트 관리자</title>',
         f'<title>리보카 RiBoCa 관리자 · {TAGLINE}</title>'),
        ('<div class="brand"><span class="brand-dot"></span>유모차·카시트 관리자</div>',
         f'<div class="brand">{logo_img(34, "brand-mark logo")}리보카 {wordmark()} 관리자</div>'),
    ],
    'manager.html': [
        # 매니저 로그인에도 닉네임(호칭, 선택) 칸 — 매칭은 이름·연락처 그대로
        ('''      <label class="fld">연락처<input id="mgr-phone" type="tel" required placeholder="010-0000-0000"></label>''',
         '''      <label class="fld">연락처<input id="mgr-phone" type="tel" required placeholder="010-0000-0000"></label>
      <label class="fld">닉네임·호칭 (선택)<input id="mgr-nick" placeholder="예: 수거왕 · 비우면 이름으로 표시"></label>'''),
        ('<title>유모차·카시트 매니저</title>',
         f'<title>리보카 RiBoCa 매니저 · {TAGLINE}</title>'),
        ('<div class="brand"><span class="brand-dot"></span>유모차·카시트 매니저</div>',
         f'<div class="brand">{logo_img(34, "brand-mark logo")}리보카 {wordmark()} 매니저</div>'),
    ],
}


def add_logo_head(text):
    anchor = '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    assert anchor in text, 'viewport meta 를 찾지 못했습니다'
    return text.replace(anchor, anchor + '\n' + LOGO_HEAD, 1)


def add_header_logo(page, text):
    if page == 'index.html':
        text = _rep(text, HEADER_SVG, HEADER_SVG_NEW)
    elif page == 'supplier.html':
        text = _rep(text, '<span class="brand-mark">₩</span>',
                    '<span class="brand-mark logo">' + logo_img(36) + '</span>')
    return text


def add_brand_css(page, text):
    css = BRAND_CSS[page]
    anchor = '</style>\n</head>'
    assert anchor in text, '스타일 블록 끝을 찾지 못했습니다'
    block = '</style>\n<style id="riboca-brand">\n' + css + '\n</style>\n</head>'
    return text.replace(anchor, block, 1)


def apply(page, text):
    text = add_logo_head(text)
    for old, new in PATCH.get(page, []):
        text = _rep(text, old, new)
    text = add_header_logo(page, text)
    return add_brand_css(page, text)
