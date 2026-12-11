# 리보카 RiBoCa · 아이 탈것·놀이기구 케어 렌탈

> 타고, 뛰고, 깨끗하게. 리보카

아이는 크고, 물건은 돌고 — 타고(Ride), 뛰놀고(Bounce), 깨끗하게 돌아오는(Care) 아이 물건을 맡아 케어하고 다시 돌려드립니다.
맡기고 수익 받는 길(Share)까지 4개 서비스 메뉴가 **하나의 Supabase DB**를 함께 씁니다.
한 곳에서 예약·수거·검수·세척·출고·정산을 하면 다른 앱 화면에 실시간으로 반영됩니다.

## 앱 주소

| 앱 | URL | 로그인 |
| --- | --- | --- |
| 대여자 (리보카 Ride·Bounce·Care) | https://sehoon303-se.github.io/stroller-care/ | 이름·휴대폰·동네 (또는 테스트 계정 버튼) |
| 공급자 (리보카 Share · 리보카 RiBoCa) | https://sehoon303-se.github.io/stroller-care/supplier.html | 이름·휴대폰·동네·정산계좌 |
| 관리자 | https://sehoon303-se.github.io/stroller-care/admin.html | 로그인 없음 |
| 매니저 (현장) | https://sehoon303-se.github.io/stroller-care/manager.html | 관리자가 등록한 이름·연락처 |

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
- 색·로고·레이아웃은 리틀라이드 시절 팔레트를 그대로 씁니다.

## 데이터

- Supabase 프로젝트 `stroller-care` · 리전 서울(ap-northeast-2) · 무료 플랜
- 테이블: `items` `rentals` `wash_orders` `wanted_reqs` `suppliers` `renters` `managers` `pickle_plan`
- 사진: Storage public 버킷 `item-photos`
- `schema.sql` — 이 스키마 전체(테이블·RLS·Realtime·버킷·샘플데이터). SQL Editor에서 실행하면 그대로 재현됩니다.
- `items` 샘플 20대는 그대로 쓰고, 서비스 메뉴는 품목(`cat`)에서 계산합니다(바운서·점퍼루·쏘서 → 리보카 Bounce, 나머지 → 리보카 Ride).

## 연결 방식

- `common.js`가 Supabase REST(PostgREST)와 Storage를 `fetch`로 직접 호출합니다(CDN 미로드 시에도 동작).
- 실시간: supabase-js CDN이 로드되면 Realtime(`postgres_changes`) 구독, 아니면 12초 자동 새로고침.
- 브라우저에는 **공개 키(publishable / anon)만** 들어 있습니다. `service_role` 키는 사용하지 않습니다.

## 폴더

```
index.html    대여자 앱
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
