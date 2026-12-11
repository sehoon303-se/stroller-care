-- =====================================================================
-- stroller-care · 유모차·카시트 케어 허브 — 4개 앱 공용 스키마 v1
-- project: stroller-care (ref aliwmffcigzsqixtskpe, Seoul ap-northeast-2)
-- 2026-12-11 · 대여자(index) · 공급자(supplier) · 관리자(admin) · 매니저(manager)
-- 2026-12-12 · 로그인 정보에 닉네임(호칭) 컬럼 추가 — 없어도 앱은 동작합니다(13번 블록 참고)
-- 재실행해도 안전(idempotent). 샘플 데이터는 기존 행을 덮어쓰지 않습니다.
-- =====================================================================
create extension if not exists pgcrypto;

create or replace function public.sc_touch() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------------
-- 1) items — 리보카 RiBoCa 품목 (리보카 Ride: 타는 것 / 리보카 Bounce: 흔들고 뛰는 것 / 리보카 Care·Share 서비스)
--    상태 흐름: registered → pickup → inspect → wash → ship → ready ⇄ rented
-- ---------------------------------------------------------------------
create table if not exists public.items (
  id            text primary key,
  cat           text not null default '유모차',
  brand         text not null default '',
  model         text not null default '',
  type          text not null default '휴대용',
  model_year    integer,
  day           integer not null default 2400,
  status        text not null default 'ready'
                check (status in ('registered','pickup','inspect','wash','ship','ready','rented','retired')),
  grade         text not null default '',
  washed        text not null default '',
  checks        jsonb not null default '[]'::jsonb,
  owner         text not null default '',
  phone         text not null default '',
  area          text not null default '',
  supplier_id   text,
  assignee      text not null default '',
  note          text not null default '',
  photos        jsonb not null default '[]'::jsonb,
  before_photos jsonb not null default '[]'::jsonb,
  after_photos  jsonb not null default '[]'::jsonb,
  staff_checks  jsonb not null default '[]'::jsonb,
  staff_done    boolean not null default false,
  earned        integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
drop trigger if exists trg_items_touch on public.items;
create trigger trg_items_touch before update on public.items
  for each row execute function public.sc_touch();

-- ---------------------------------------------------------------------
-- 2) rentals — 대여 예약 (예약 시 0원, 반납 검수 후 자동결제)
-- ---------------------------------------------------------------------
create table if not exists public.rentals (
  id           text primary key,
  item_id      text,
  renter       text not null default '',
  renter_phone text not null default '',
  renter_area  text not null default '',
  days         integer not null default 7,
  base         integer not null default 0,
  disc         integer not null default 0,
  x_fee        integer not null default 0,
  ext          boolean not null default false,
  deliv_fee    integer not null default 0,
  deliv_label  text not null default '',
  opt_fee      integer not null default 0,
  opt_label    text not null default '',
  total        integer not null default 0,
  pay_name     text not null default '',
  open         boolean not null default true,
  rating       integer default 5,
  fav          boolean not null default false,
  start_at     timestamptz default now(),
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3) wash_orders — 단독 세척 예약 (사진 포함)
-- ---------------------------------------------------------------------
create table if not exists public.wash_orders (
  id           text primary key,
  renter       text not null default '',
  renter_phone text not null default '',
  item_label   text not null default '',
  way_label    text not null default '',
  day          text not null default '',
  total        integer not null default 0,
  status       text not null default 'requested',
  photos       jsonb not null default '[]'::jsonb,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4) wanted_reqs — 대여자 입고 요청 (관리자 연결 대기)
-- ---------------------------------------------------------------------
create table if not exists public.wanted_reqs (
  id           text primary key,
  renter       text not null default '',
  renter_phone text not null default '',
  cat          text not null default '',
  type         text not null default '',
  days         integer not null default 7,
  query        text not null default '',
  matched      boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5) suppliers — 공급자 (정산 계좌)
-- ---------------------------------------------------------------------
create table if not exists public.suppliers (
  id         text primary key,
  name       text not null,
  phone      text not null default '',
  area       text not null default '',
  nickname   text not null default '',
  bank       text not null default '',
  items      text not null default '',
  earned     integer not null default 0,
  paid       boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_suppliers_touch on public.suppliers;
create trigger trg_suppliers_touch before update on public.suppliers
  for each row execute function public.sc_touch();

-- ---------------------------------------------------------------------
-- 6) renters — 대여자(수요자)
-- ---------------------------------------------------------------------
create table if not exists public.renters (
  id         text primary key,
  name       text not null,
  phone      text not null default '',
  area       text not null default '',
  nickname   text not null default '',
  history    text not null default '',
  status     text not null default '신규',
  cls        text not null default 'b-wait',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_renters_touch on public.renters;
create trigger trg_renters_touch before update on public.renters
  for each row execute function public.sc_touch();

-- ---------------------------------------------------------------------
-- 7) managers — 매니저 (업무시간·연장·급여·지급계좌)
-- ---------------------------------------------------------------------
create table if not exists public.managers (
  id         text primary key,
  name       text not null,
  phone      text not null default '',
  nickname   text not null default '',
  role       text not null default '',
  bank       text not null default '',
  work_start text not null default '09:00',
  work_end   text not null default '18:00',
  ext_min    integer not null default 0,
  bonus      integer not null default 0,
  paid       boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_managers_touch on public.managers;
create trigger trg_managers_touch before update on public.managers
  for each row execute function public.sc_touch();

-- ---------------------------------------------------------------------
-- 8) pickle_plan — 관리자 화면의 '피클 오늘 할 일'
-- ---------------------------------------------------------------------
create table if not exists public.pickle_plan (
  id         text primary key,
  title      text not null,
  sub        text not null default '',
  done       boolean not null default false,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_items_status    on public.items(status);
create index if not exists idx_items_supplier  on public.items(supplier_id);
create index if not exists idx_items_assignee  on public.items(assignee);
create index if not exists idx_rentals_item    on public.rentals(item_id);
create index if not exists idx_rentals_phone   on public.rentals(renter_phone);
create index if not exists idx_wash_phone      on public.wash_orders(renter_phone);
create index if not exists idx_suppliers_phone on public.suppliers(phone);
create index if not exists idx_renters_phone   on public.renters(phone);
create index if not exists idx_managers_phone  on public.managers(phone);

-- ---------------------------------------------------------------------
-- 9) 샘플 데이터 (없을 때만 삽입 — 실행 중 데이터는 보존)
-- ---------------------------------------------------------------------
insert into public.suppliers (id,name,phone,area,bank,items,earned,paid) values
 ('s1','정세훈','010-8858-0399','창원 의창구 팔용동','카카오뱅크 3333-01-1234567','멜리오 · 요요2 (2대)',52500,false),
 ('s2','김OO 공급자','010-3321-4810','창원 성산구 상남동','국민은행 123401-04-882190','부가부 버터플라이 (1대)',36000,false),
 ('s3','이OO 공급자','010-7712-9034','창원 의창구 명곡동','신한은행 110-321-441098','타보 쌍둥이 듀오 (1대)',0,false),
 ('s4','박OO 공급자','010-5504-2198','창원 마산회원구 합성동','농협 302-1092-4412-81','조이 아이스핀 360 (1대)',0,false)
on conflict (id) do nothing;

insert into public.renters (id,name,phone,area,history,status,cls) values
 ('u0','정세훈','010-8858-0399','창원 의창구 팔용동','멜리오 30일 대여 중','대여 중','b-go'),
 ('u1','최OO 대여자','010-9120-3341','창원 성산구 중앙동','싸이벡스 멜리오 30일 대여 중','대여 중','b-go'),
 ('u2','한OO 고객','010-4482-7715','창원 의창구 도계동','유모차 분해 세척 예약 (12/14)','세척 예약','b-wait'),
 ('u3','강OO 대여자','010-6290-1183','창원 의창구 봉곡동','요요2 (14일) 입고 연결 대기','연결 대기','b-wait')
on conflict (id) do nothing;

insert into public.managers (id,name,phone,role,bank,work_start,work_end,ext_min,bonus,paid) values
 ('m1','김수거','010-2211-3344','수거·출고 담당','카카오뱅크 3333-02-8899112','09:00','18:00',0,0,false),
 ('m2','이케어','010-5566-7788','검수·세척 담당','국민은행 452101-04-773310','10:00','21:00',0,0,false)
on conflict (id) do nothing;

insert into public.items
 (id,cat,brand,model,type,model_year,day,status,grade,washed,checks,owner,phone,area,supplier_id,assignee,note) values
 ('i1','유모차','부가부','버터플라이','휴대용',2024,2400,'ready','A','12/09','[]','김OO 공급자','010-3321-4810','창원 성산구 상남동','s2','',''),
 ('i2','유모차','스토케','엑스플로리 X','디럭스',2023,5000,'ready','A','12/08','[]','김OO 공급자','010-3321-4810','창원 성산구 상남동','s2','',''),
 ('i3','유모차','줄즈','데이5','절충형',2022,3300,'ready','A','12/10','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('i4','유모차','잉글레시나','퀴드2','휴대용',2023,2000,'ready','B','12/07','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('i5','유모차','싸이벡스','멜리오','절충형',2024,3500,'rented','A','12/10','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('i6','유모차','베이비젠','요요2','휴대용',2022,2200,'pickup','','','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','김수거','방문 30분 전 연락 후 현관 앞 수거 부탁드립니다.'),
 ('i7','유모차','타보','쌍둥이 듀오','쌍둥이',2021,3900,'inspect','','','[true,true,true,false,false,false]','이OO 공급자','010-7712-9034','창원 의창구 명곡동','s3','이케어','접이 힌지 유격과 브레이크 2곳 꼼꼼히 확인해 주세요.'),
 ('i8','카시트','조이','아이스핀 360','카시트',2023,2300,'wash','B','','[true,true,true,false,false]','박OO 공급자','010-5504-2198','창원 마산회원구 합성동','s4','이케어','버클 틈새 고온 스팀 집중 세척해 주세요.'),
 ('c1','카시트','싸이벡스','제로나 Gi','카시트',2024,2750,'ready','A','12/10','[]','김OO 공급자','010-3321-4810','창원 성산구 상남동','s2','',''),
 ('c2','카시트','브라이택스','듀얼픽스 i-Size','카시트',2023,2500,'ready','A','12/09','[]','박OO 공급자','010-5504-2198','창원 마산회원구 합성동','s4','',''),
 ('w1','유아차','킨즈','무브','유아차',2024,3500,'ready','A','12/10','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('h1','아기식탁의자','스토케','트립트랩','아기식탁의자',2023,3000,'ready','A','12/09','[]','김OO 공급자','010-3321-4810','창원 성산구 상남동','s2','',''),
 ('b1','신생아침대','리안','드림콧','신생아침대',2024,2500,'ready','A','12/08','[]','박OO 공급자','010-5504-2198','창원 마산회원구 합성동','s4','',''),
 ('e1','유아 전동차','벤츠','유아전동차 AMG G63','유아 전동차',2025,9800,'ready','A','12/11','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('g1','웨건','폼포라','N2 웨건','웨건',2024,6500,'ready','A','12/11','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('p1','붕붕카','아이팜','붕붕카','붕붕카',2025,2000,'ready','A','12/11','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('bs1','바운서','베이비뵨','블리스 메쉬 바운서','바운서',2024,2500,'ready','A','12/11','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('jj1','점퍼루','졸리점퍼','슈퍼스탠드 점퍼루','점퍼루',2024,2200,'ready','A','12/11','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','',''),
 ('ss1','쏘서','엔픽스','액트360 쏘서','쏘서',2024,2000,'ready','A','12/11','[]','정세훈','010-8858-0399','창원 의창구 팔용동','s1','','')
on conflict (id) do nothing;

insert into public.rentals
 (id,item_id,renter,renter_phone,renter_area,days,base,disc,x_fee,ext,deliv_fee,deliv_label,opt_fee,opt_label,total,pay_name,open,rating,fav,start_at) values
 ('r0','i5','최OO 대여자','010-9120-3341','창원 성산구 중앙동',30,105000,10500,0,true,8000,'배송·회수',0,'','117500','신용카드 ••42',true,5,false,now() - interval '3 days')
on conflict (id) do nothing;

insert into public.wash_orders (id,renter,renter_phone,item_label,way_label,day,total,status) values
 ('w0','한OO 고객','010-4482-7715','유모차 분해 세척','집 앞 수거','12/14(월)',47000,'requested')
on conflict (id) do nothing;

insert into public.wanted_reqs (id,renter,renter_phone,cat,type,days,query,matched) values
 ('q0','강OO 대여자','010-6290-1183','유모차','휴대용',14,'요요2',false)
on conflict (id) do nothing;

insert into public.pickle_plan (id,title,sub,done,sort) values
 ('p1','베이비젠 요요2 수거 배정 확인','오후 수거 · 김수거 매니저 배정',false,1),
 ('p2','타보 쌍둥이 듀오 검수 마무리 및 세척 넘기기','이케어 매니저 · 체크 3/6 완료',false,2),
 ('p3','강OO 대여자 요요2 입고 연결 알림 발송','연결 대기 1건 처리',false,3),
 ('p4','당근 동네생활 0원 수요 테스트 글 1건 올리기','창원 유모차·카시트 당일 픽업 홍보',false,4)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 10) RLS — 앱은 로그인 없는 anon 키로 동작(데모). 운영 시 역할별로 좁힐 것.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['items','rentals','wash_orders','wanted_reqs','suppliers','renters','managers','pickle_plan']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', 'anon_all_'||t, t);
    execute format('create policy %I on public.%I for all to anon, authenticated using (true) with check (true)', 'anon_all_'||t, t);
    execute format('grant all on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 11) Realtime — 4개 앱이 같은 행을 실시간 구독
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['items','rentals','wash_orders','wanted_reqs','suppliers','renters','managers','pickle_plan']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
              when undefined_object then null;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 12) Storage — 제품·세척 사진용 public 버킷 item-photos
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('item-photos','item-photos', true)
on conflict (id) do update set public = true;

drop policy if exists sc_photos_read   on storage.objects;
drop policy if exists sc_photos_insert on storage.objects;
drop policy if exists sc_photos_update on storage.objects;
drop policy if exists sc_photos_delete on storage.objects;
create policy sc_photos_read   on storage.objects for select to anon, authenticated using (bucket_id = 'item-photos');
create policy sc_photos_insert on storage.objects for insert to anon, authenticated with check (bucket_id = 'item-photos');
create policy sc_photos_update on storage.objects for update to anon, authenticated using (bucket_id = 'item-photos') with check (bucket_id = 'item-photos');
create policy sc_photos_delete on storage.objects for delete to anon, authenticated using (bucket_id = 'item-photos');

-- ---------------------------------------------------------------------
-- 13) 이미 만들어진 DB용 추가 마이그레이션 — 닉네임(호칭) 컬럼
--   Supabase 대시보드 > SQL Editor 에서 이 3줄만 한 번 실행하면 됩니다.
--   앱은 이 컬럼이 없어도 로그인 세션(localStorage)에 닉네임을 저장해 화면에 표시하고,
--   컬럼이 생기면 로그인할 때 자동으로 DB에도 함께 저장합니다.
-- ---------------------------------------------------------------------
alter table public.renters   add column if not exists nickname text not null default '';
alter table public.suppliers add column if not exists nickname text not null default '';
alter table public.managers  add column if not exists nickname text not null default '';

-- ---------------------------------------------------------------------
-- 14) 검증용 요약
-- ---------------------------------------------------------------------
select
  (select count(*) from public.items)        as items,
  (select count(*) from public.rentals)      as rentals,
  (select count(*) from public.wash_orders)  as wash_orders,
  (select count(*) from public.wanted_reqs)  as wanted_reqs,
  (select count(*) from public.suppliers)    as suppliers,
  (select count(*) from public.renters)      as renters,
  (select count(*) from public.managers)     as managers,
  (select count(*) from public.pickle_plan)  as pickle_plan,
  (select count(*) from pg_publication_tables where pubname='supabase_realtime' and schemaname='public') as realtime_tables;

-- ---------------------------------------------------------------------
-- 15) 수요 테스트(interest.html) — 관심 클릭 기록 테이블 (insert만 허용)
--   홈페이지는 공개(anon) 키로 INSERT만 하고, SELECT는 막아 둡니다.
--   집계는 관리자 확인 번호를 받는 SECURITY DEFINER 함수 interest_stats(p, include_test)로만 봅니다.
-- ---------------------------------------------------------------------
create table if not exists public.interest_clicks (
  id uuid primary key default gen_random_uuid(),
  item text not null,
  period text,
  area text,
  contact text,
  source text,
  is_test boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists interest_clicks_created_at_idx on public.interest_clicks (created_at desc);
create index if not exists interest_clicks_item_idx on public.interest_clicks (item);

alter table public.interest_clicks enable row level security;

drop policy if exists interest_clicks_insert_only on public.interest_clicks;
create policy interest_clicks_insert_only on public.interest_clicks
  for insert to anon, authenticated with check (true);   -- select/update/delete 정책 없음 = 공개 키로 못 읽음

grant insert on public.interest_clicks to anon, authenticated;
revoke truncate, references, trigger on public.interest_clicks from anon, authenticated;

-- 관리자 확인 번호는 해시로만 보관하는 비공개 설정 테이블(정책 없음 → anon 접근 불가)
create table if not exists public.app_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_config enable row level security;
revoke all on public.app_config from anon, authenticated;

insert into public.app_config (key, value)
values ('interest_admin_pin', extensions.crypt('1212', extensions.gen_salt('bf')))
on conflict (key) do update set value = excluded.value, updated_at = now();
--   번호를 바꾸려면: update public.app_config set value = extensions.crypt('새번호', extensions.gen_salt('bf')) where key='interest_admin_pin';

create or replace function public.interest_stats(p text, p_include_test boolean default false)
returns jsonb language plpgsql security definer set search_path = public, extensions
as $fn$
declare
  ok boolean := false;
  res jsonb;
begin
  select (value = extensions.crypt(coalesce(p, ''), value)) into ok
    from public.app_config where key = 'interest_admin_pin';
  if not coalesce(ok, false) then return jsonb_build_object('ok', false, 'error', 'pin'); end if;

  select jsonb_build_object(
    'ok', true,
    'include_test', p_include_test,
    'total', (select count(*) from public.interest_clicks),
    'total_real', (select count(*) from public.interest_clicks where not is_test),
    'total_test', (select count(*) from public.interest_clicks where is_test),
    'items', coalesce((select jsonb_agg(jsonb_build_object('k', item, 'n', n) order by n desc, item) from (
        select item, count(*)::int as n from public.interest_clicks where (p_include_test or not is_test) group by item) t), '[]'::jsonb),
    'periods', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc, k) from (
        select coalesce(period, '미입력') as k, count(*)::int as n from public.interest_clicks where (p_include_test or not is_test) group by 1) t), '[]'::jsonb),
    'areas', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc, k) from (
        select coalesce(nullif(area, ''), '미입력') as k, count(*)::int as n from public.interest_clicks where (p_include_test or not is_test) group by 1) t), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc, k) from (
        select coalesce(nullif(source, ''), '직접') as k, count(*)::int as n from public.interest_clicks group by 1) t), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from (
        select item, coalesce(period, '') as period, coalesce(area, '') as area,
               case when coalesce(contact, '') = '' then null
                    else '****' || right(regexp_replace(contact, '\s', '', 'g'), 4) end as contact,
               coalesce(source, '') as source, is_test, created_at
          from public.interest_clicks order by created_at desc limit 20) r), '[]'::jsonb)
  ) into res;
  return res;
end;
$fn$;

revoke all on function public.interest_stats(text, boolean) from public;
grant execute on function public.interest_stats(text, boolean) to anon, authenticated;

-- 확인: select public.interest_stats('1212') as stats;
