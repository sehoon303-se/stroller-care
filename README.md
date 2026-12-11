# 리보카 RiBoCa · 아이 탈것·놀이기구 케어 렌탈

> 타고, 뛰고, 깨끗하게. 리보카

아이는 크고, 물건은 돌고 — 타고(Ride), 뛰놀고(Bounce), 깨끗하게 돌아오는(Care) 아이 물건을 맡아 케어하고 다시 돌려드립니다.
맡기고 수익 받는 길(Share)까지 4개 서비스 메뉴가 **하나의 Supabase DB**를 함께 씁니다.
한 곳에서 예약·수거·검수·세척·출고·정산을 하면 다른 앱 화면에 실시간으로 반영됩니다.

## 앱 주소

| 앱 | URL | 로그인 |
| --- | --- | --- |
| 대여자 (리보카 Ride·Bounce·Care) | https://sehoon303-se.github.io/stroller-care/ | 이름·휴대폰·동네 (+닉네임 선택, 또는 테스트 계정 버튼) |
| 공급자 (리보카 Share · 리보카 RiBoCa) | https://sehoon303-se.github.io/stroller-care/supplier.html | 이름·휴대폰·동네·정산계좌 (+닉네임 선택) |
| 관리자 | https://sehoon303-se.github.io/stroller-care/admin.html | 로그인 없음 |
| 매니저 (현장) | https://sehoon303-se.github.io/stroller-care/manager.html | 관리자가 등록한 이름·연락처 (+닉네임·호칭 선택) |

데모 계정

- 공급자/대여자: **정세훈 / 010-8858-0399 / 창원 의창구 팔용동**
- 매니저: **김수거 010-2211-3344** (09:00~18:00), **이케어 010-5566-7788** (10:00~21:00)

## 서비스 메뉴 4종

| 메뉴 | 내용 | 품목 |
| --- | --- | --- |
| **리보카 Ride** (타는 것) | 유아 전동차·웨건·붕붕카·유모차 + 유아차·카시트·아기식탁의자·신생아침대 | 유모차, 카시트, 유아차, 유아 전동차, 웨건, 붕붕카, 아기식탁의자, 신생아침대 |
| **리보카 Bounce** (흔들고 뛰는 것) | 흔들고 뛰는 놀이기구 | 바운서, 점퍼루, 쏘서 |
| **리보카 Care** (세척만 맡기기) | 집에 있는 물건을 세척만 맡기는 서비스 | 유모차·카시트·유아차·유아 전동차·웨건·붕붕카·바운서·점퍼루·쏘서 |
| **리보카 Share** (맡기고 수익 받기) | 내 아이 물건을 맡기고 수익 받기 — 공급자 앱 | 등록한 제품 전체 → 리보카 Ride·Bounce 로 대여 |

(대여자 홈의 서비스 메뉴·품목 칩, 공급자 등록 폼, 관리자 제품 탭 필터·배지에서 모두 고를 수 있습니다. 리보카 Care·Share 메뉴는 각각 세척 예약 화면과 공급자 앱으로 이어집니다.)

## 표기 규칙

- 상호는 항상 `리보카 RiBoCa` 로 쓰고, 대문자 **R·B·C** 를 브랜드 색으로 강조합니다.
- 이름 옆에는 설명 문구 `아이 탈것·놀이기구 케어 렌탈` 을 함께 둡니다.
- 슬로건: `타고, 뛰고, 깨끗하게. 리보카`
- 로고: `assets/riboca-logo.png` (2026-12-12 최종 확정본 **'예수의 빛' 3곳 — `i` 위 1곳 + 아래 문구 `BABY GEAR ✦ CARE ✦ RENTAL` 사이 2곳** 512px · webp · `assets/apple-touch-icon.png` 180px 동봉) — 파비콘, 상단 헤더 34~36px (로그인 화면 상단의 큰 96px 로고는 2026-12-12 사용자 요청으로 제거). 자산 참조에는 `?v=20261212b` 캐시 표식을 붙입니다.
- 닉네임: 로그인 시 선택 입력. 화면에는 닉네임(없으면 이름)이 표시되고, 세션(`localStorage`)에 저장됩니다. `schema.sql` 13번 블록(`nickname` 컬럼)을 실행한 DB에서는 함께 저장되어 관리자 회원 목록에도 보입니다.

## 브랜드 색

| 이름 | 값 | 쓰는 곳 |
| --- | --- | --- |
| Aqua Ride | `#34CBD6` (진한 톤 `#149BA6`, 소형 글자 `#117F89`) | 리보카 Ride, 주 동작 버튼·선택 상태 |
| Coral Bounce | `#FD623C` (`#D8401F`) | 리보카 Bounce, 할인·주의 표시 |
| Mint Care | `#65C17A` (`#2F9447`/`#2A7C3D`) | 리보카 Care(세척), 케어 인증 |
| Charcoal | `#55595B` | 본문·부제, 짙은 카드 |
| Warm Cream | `#F8DEC4` | 바깥 배경·포인트 |
| Soft Ivory | `#FBECDD` | 앱 배경(paper) |

- 색은 `brand_patch.py`의 페이지별 `<style id="riboca-brand">`에서 CSS 변수만 덮어씁니다(원본 규칙 유지).
- 기능성 테두리는 그대로 둡니다: 대여 앱 `이용현황`(붉은 `#B1383A`)·`대여 가능 목록`(녹색 `#2F8F62`), 공급자 `보유제품`(녹색)·`새 제품 등록`(붉은 `#D9383A`), 관리자 `공급자`(붉은)·`수요자`(녹색)·`매니저`(노란 형광 `#E5D200`).

## 데이터

- Supabase 프로젝트 `stroller-care` · 리전 서울(ap-northeast-2) · 무료 플랜
- 테이블: `items` `rentals` `wash_orders` `wanted_reqs` `suppliers` `renters` `managers` `pickle_plan`
- 사진: Storage public 버킷 `item-photos`
- `schema.sql` — 이 스키마 전체(테이블·RLS·Realtime·버킷·샘플데이터). SQL Editor에서 실행하면 그대로 재현됩니다.
- `items` 샘플 20대는 그대로 쓰고, 서비스 메뉴는 품목(`cat`)에서 계산합니다(바운서·점퍼루·쏘서 → 리보카 Bounce, 나머지 → 리보카 Ride).

## 수요 테스트 페이지 (2026-12-12)

- `interest.html` — 정식 오픈 전 수요를 재는 1장짜리 페이지. 품목 9종(유아 전동차·붕붕카·웨건·바운서·점퍼루·쏘서·유모차·카시트 + 세척만 맡기기)에 '관심 있어요' 버튼, 누르면 기간·동·연락처(선택)·동의를 받는 시트가 열립니다. 가격은 표시하지 않습니다.
- 기록은 Supabase `interest_clicks`로 **INSERT만** 합니다(공개 키로 SELECT 불가). `?src=daangn` 같은 유입 표식, `?test=1`(테스트 기록 모드, `is_test=true`)을 지원합니다.
- 결과는 `admin.html` → **수요 테스트** 탭에서 관리자 확인 번호(기본 `1212`, `app_config`에 해시로 보관)를 넣어 봅니다. 품목·기간·동·유입 분포와 최근 20건(연락처는 뒤 4자리), '실제만 / 테스트 포함' 전환.
- 시트의 개인정보 문구: "연락처는 수요 확인 안내 목적으로만 쓰고, 확인 후 바로 폐기합니다."

## 연결 방식

- `common.js`가 Supabase REST(PostgREST)와 Storage를 `fetch`로 직접 호출합니다(CDN 미로드 시에도 동작).
- 실시간: supabase-js CDN이 로드되면 Realtime(`postgres_changes`) 구독, 아니면 12초 자동 새로고침.
- 브라우저에는 **공개 키(publishable / anon)만** 들어 있습니다. `service_role` 키는 사용하지 않습니다.

## 폴더

```
index.html    대여자 앱
interest.html 수요 테스트 페이지 (관심 있어요 1장)
supplier.html 공급자 앱 (리보카 Share)
admin.html    관리자 앱
manager.html  매니저 앱
common.js     공용 Supabase 모듈
build.py      mini-apps 원본 + parts/*.js → 배포용 4개 페이지 빌드 스크립트
brand_patch.py 빌드 후 브랜드(리보카 RiBoCa·서비스 메뉴 4종) 문구 패치
parts/        각 앱 스크립트 원본(빌드 소스)
schema.sql    DB 스키마
```

## 상태 흐름

`registered` → `pickup`(수거) → `inspect`(검수) → `wash`(세척·살균) → `ship`(출고) → `ready`(대여가능) ⇄ `rented`(대여중)

## 주의

- 무료 플랜은 7일 미사용 시 프로젝트가 일시정지됩니다(실서비스 전 Pro 검토).
- RLS는 현재 anon 전체 허용(데모). 실제 영업 배포 전 역할별 정책으로 좁혀야 합니다.
