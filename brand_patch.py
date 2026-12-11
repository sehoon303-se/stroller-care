#!/usr/bin/env python3
# web/stroller-care/brand_patch.py
# 브랜드(리틀라이드 · Little Ride / Little Care) 반영 패치.
# build.py 가 mini-apps 원본에서 페이지를 만든 뒤 이 패치를 적용합니다.
#   - 상호명·한 줄 소개·슬로건: 마크업(문구)만 교체
#   - 서비스 라인 탭(Little Ride / Little Care): 마크업 추가 — 동작은 parts/*.js
#   - 색·로고·레이아웃은 건드리지 않습니다.
import re


def _rep(text, old, new, count=0):
    n = text.count(old)
    assert n >= 1, f'패치 대상 문자열을 찾지 못했습니다: {old[:70]}'
    return text.replace(old, new, count if count else -1)


PATCH = {
    'index.html': [
        ('<title>유모차·카시트 대여</title>',
         '<title>리틀라이드 · 아이 탈것 케어 렌탈</title>'),
        ('<span class="brand-name">유모차·카시트 대여</span>',
         '<span class="brand-name">리틀라이드 <em style="font-style:normal;font:700 9.5px var(--mono);letter-spacing:.12em;color:var(--mute)">LITTLE RIDE</em></span>'),
        ('''        <span class="eyebrow"><i></i>Care Center Sign In</span>
        <h1 class="hello">필요한 유모차·카시트<br>바로 빌려 보세요</h1>
        <p class="hello-sub">배송·회수 안내와 예약 확인을 위해 먼저 로그인해 주세요.</p>''',
         '''        <span class="eyebrow"><i></i>Little Ride · Care Rental</span>
        <h1 class="hello">아이 탈것, 깨끗하게<br>빌려 쓰는 케어 렌탈</h1>
        <p class="hello-sub">크는 건 아이가, 관리를 리틀라이드가.<br>배송·회수 안내와 예약 확인을 위해 먼저 로그인해 주세요.</p>'''),
        ('''          <span class="eyebrow"><i></i>Care Center</span>
          <h1 class="hello">필요한 유모차·카시트<br>있으신가요?</h1>
          <p class="hello-sub">검수 · 분해세척 · 살균을 마친 제품만<br>바로 빌려 드려요.</p>''',
         '''          <span class="eyebrow"><i></i>Little Ride · Care Rental</span>
          <h1 class="hello">우리 아이 탈것<br>깨끗하게 빌려 타세요</h1>
          <p class="hello-sub">크는 건 아이가, 관리를 리틀라이드가<br>검수 · 분해세척 · 살균을 마친 제품만 바로 빌려 드려요.</p>'''),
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
          </span>''',
         '''          <span style="flex:1">
            <span class="wt">Little Care · 집에 있는 물건 세척만 맡기기</span>
            <span class="ws">유모차·카시트·전동차·바운서 분해 세척·살균 25,000원~ · 집 앞 수거</span>
          </span>'''),
        ('<span style="font-weight:700;font-size:17px;letter-spacing:-.02em">단독 세척 예약</span>',
         '<span style="font-weight:700;font-size:17px;letter-spacing:-.02em">Little Care · 세척만 맡기기</span>'),
        ('''      <div class="wash-hero">
        <h2>빌려주지 않아도 괜찮아요<br>세척만 맡기세요</h2>
        <p>대여용과 같은 분해 세척 · 살균 · 건조 · 안전 점검을 받아요</p>
      </div>
      <div><div class="sec-t">맡길 물건</div><div id="wash-items"></div></div>''',
         '''      <div class="wash-hero">
        <h2>빌려주지 않아도 괜찮아요<br>세척만 맡기세요</h2>
        <p>리틀라이드가 집에 있는 아이 탈것을 대여용과 같은 분해 세척 · 살균 · 건조 · 안전 점검으로 돌려드려요</p>
      </div>
      <div><div class="sec-t">맡길 물건 <span>Little Care</span></div><div id="wash-items" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px"></div></div>'''),
        ('<div class="sec-t">맡길 유모차·카시트 상태 사진</div>',
         '<div class="sec-t">맡길 물건 상태 사진</div>'),
        ('<div class="ph-hint">유모차는 전체 모습이 보이게, 카시트는 시트와 벨트가 함께 보이게 찍어 둔 사진을 올려 주세요. 세척 전 상태를 남겨 두면 맡기고 받을 때 비교할 수 있어요.</div>',
         '<div class="ph-hint">제품 전체 모습이 보이게 찍어 둔 사진을 올려 주세요. 유모차·카시트는 시트와 벨트가 함께 보이면 더 좋아요. 세척 전 상태를 남겨 두면 맡기고 받을 때 비교할 수 있어요.</div>'),
    ],
    'supplier.html': [
        ('<title>내 유모차·카시트 올리기</title>',
         '<title>내 물건 올리기 · 리틀라이드</title>'),
        ('<span class="brand-name">내 유모차·카시트 올리기</span>',
         '<span class="brand-name">내 물건 올리기 · 리틀라이드</span>'),
        ('''      <span class="eyebrow"><i></i>Supplier Sign In</span>
      <h1 class="hello">내 유모차·카시트로<br>매달 정산받기</h1>
      <p class="hello-sub">수거 안내와 매월 10일 정산금 입금을 위해 먼저 로그인해 주세요.</p>''',
         '''      <span class="eyebrow"><i></i>Little Ride · Supplier</span>
      <h1 class="hello">내 아이 탈것으로<br>매달 정산받기</h1>
      <p class="hello-sub">아이 탈것, 깨끗하게 빌려 쓰는 케어 렌탈 — 수거 안내와 매월 10일 정산금 입금을 위해 먼저 로그인해 주세요.</p>'''),
        ('''      <span class="eyebrow"><i></i>Supplier Ledger</span>
      <h1 class="hello">내 유모차·카시트로<br>매달 정산받는 장부</h1>
      <p class="hello-sub">제품을 등록하면 케어센터가 수거·세척·대여를 맡고, 대여료의 50%를 정산해 드려요.</p>''',
         '''      <span class="eyebrow"><i></i>Little Ride · Supplier Ledger</span>
      <h1 class="hello">내 아이 탈것으로<br>매달 정산받는 장부</h1>
      <p class="hello-sub">크는 건 아이가, 관리를 리틀라이드가 — 제품을 등록하면 리틀라이드가 수거·세척·대여를 맡고, 대여료의 50%를 정산해 드려요.</p>'''),
        ('<label class="fld">품목<select id="l-cat"><option>유모차</option><option>카시트</option><option>유아차</option><option>아기식탁의자</option><option>신생아침대</option></select></label>',
         '''<label class="fld">품목<select id="l-cat"><option>유모차</option><option>카시트</option><option>유아차</option><option>유아 전동차</option><option>웨건</option><option>붕붕카</option><option>아기식탁의자</option><option>신생아침대</option><option>바운서</option><option>점퍼루</option><option>쏘서</option></select></label>
      <div class="fld full"><span>서비스 라인</span><div id="l-line" style="height:42px;border:1px dashed var(--line);border-radius:12px;padding:0 12px;display:flex;align-items:center;font-weight:700;font-size:13px;background:var(--paper)">Little Ride · 타는 것</div></div>'''),
        ('<div class="ph-hint">유모차는 전체 모습이 보이게, 카시트는 시트와 벨트가 함께 보이게 찍어 둔 사진을 올려 주세요. 이 사진은 케어센터가 검수할 때 함께 보고, 대여자에게 보이는 대표 사진이 돼요.</div>',
         '<div class="ph-hint">제품 전체 모습이 보이게 찍어 둔 사진을 올려 주세요. 리틀라이드가 검수할 때 함께 보고, 대여자에게 보이는 대표 사진이 돼요.</div>'),
        ('<div class="ph-hint" id="sheet-hint">첫 번째 사진이 대표 사진이 돼요. 유모차는 전체 모습이, 카시트는 시트와 벨트가 함께 보이게 찍어 둔 사진을 올려 주세요.</div>',
         '<div class="ph-hint" id="sheet-hint">첫 번째 사진이 대표 사진이 돼요. 제품 전체 모습이 보이게 찍어 둔 사진을 올려 주세요.</div>'),
    ],
    'admin.html': [
        ('<title>유모차·카시트 관리자</title>',
         '<title>리틀라이드 관리자</title>'),
        ('<div class="brand"><span class="brand-dot"></span>유모차·카시트 관리자</div>',
         '<div class="brand"><span class="brand-dot"></span>리틀라이드 관리자</div>'),
    ],
    'manager.html': [
        ('<title>유모차·카시트 매니저</title>',
         '<title>리틀라이드 매니저</title>'),
        ('<div class="brand"><span class="brand-dot"></span>유모차·카시트 매니저</div>',
         '<div class="brand"><span class="brand-dot"></span>리틀라이드 매니저</div>'),
    ],
}


def apply(page, text):
    for old, new in PATCH.get(page, []):
        text = _rep(text, old, new)
    return text
