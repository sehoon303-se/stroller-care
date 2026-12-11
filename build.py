#!/usr/bin/env python3
# web/stroller-care/build.py
# mini-apps/ 의 원본 HTML(디자인·마크업)에 parts/*.js(Supabase 연동 스크립트)를 붙여
# 배포용 4개 페이지를 만듭니다.  실행:  python3 build.py
import pathlib

import brand_patch

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
APPS = ROOT / 'mini-apps'

PAGES = [
    ('stroller-care-claude/index.html', 'index.html', 'parts/renter.js'),
    ('stroller-care-supplier/index.html', 'supplier.html', 'parts/supplier.js'),
    ('stroller-care-admin/index.html', 'admin.html', 'parts/admin.js'),
    ('stroller-care-staff/index.html', 'manager.html', 'parts/manager.js'),
]

HEAD = ('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>\n'
        '<script src="common.js"></script>\n<script>\n')
TAIL = '</script>\n</body>\n</html>\n'

# 공급자 앱 등록 폼: 품목·종류 선택지에 3개 품목 추가
CAT_SELECT_OLD = '<label class="fld">품목<select id="l-cat"><option>유모차</option><option>카시트</option></select></label>'
CAT_SELECT_NEW = ('<label class="fld">품목<select id="l-cat"><option>유모차</option><option>카시트</option>'
                  '<option>유아차</option><option>아기식탁의자</option><option>신생아침대</option></select></label>')

for src, out, part in PAGES:
    text = (APPS / src).read_text(encoding='utf-8')
    idx = text.index('\n<script>\n')
    head = text[:idx + 1]
    js = (HERE / part).read_text(encoding='utf-8')
    body = head + HEAD + js + TAIL
    if out == 'supplier.html':
        assert CAT_SELECT_OLD in body, '공급자 품목 select 를 찾지 못했습니다'
        body = body.replace(CAT_SELECT_OLD, CAT_SELECT_NEW)
    body = brand_patch.apply(out, body)          # 리틀라이드 브랜드·서비스 라인 반영
    (HERE / out).write_text(body, encoding='utf-8')
    print(f'{out}: {body.count(chr(10))} lines')
