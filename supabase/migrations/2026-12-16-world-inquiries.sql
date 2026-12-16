-- ============================================================
-- 꽃폈네 메타버스 — FM 쩡이 문의 게시판 · 방명록 (world_inquiries)
-- 2026-12-16 시안용 추가 테이블
-- Supabase 대시보드 > SQL Editor 에 그대로 붙여넣고 Run 하면 됩니다.
-- (이 파일이 없어도 사이트는 '미리보기 모드'로 동작합니다 — 이 기기에만 저장)
-- ============================================================

create table if not exists world_inquiries (
  id            uuid primary key default gen_random_uuid(),
  -- 'inquiry'  : FM 쩡이에게 남긴 문의 (연락처 있음 · 비공개)
  -- 'guestbook': 방명록 한 줄 (연락처 없음 · 공개)
  kind          text not null default 'inquiry'
                check (kind in ('inquiry', 'guestbook')),
  category      text not null default '체험 문의'
                check (category in ('체험 문의', '농산물·스토리박스 문의', '협업 문의', '방명록')),
  author_name   text not null check (char_length(author_name) between 2 and 24),
  -- 문의 답변용 연락처. 방명록에는 절대 저장하지 않는다 (아래 check)
  contact       text check (char_length(contact) <= 80),
  title         text check (char_length(title) <= 80),
  body          text not null check (char_length(body) between 2 and 1200),
  -- 어느 공간에서 남겼는지: '신월리 농장' | '덕산 농장' | 'AI·농업 체험교실'
  space         text not null default 'AI·농업 체험교실',
  status        text not null default 'new'
                check (status in ('new', 'answered', 'hidden')),
  -- 개인정보 수집 동의 시각 (동의 없이는 저장되지 않는다)
  consented_at  timestamptz,
  created_at    timestamptz not null default now(),

  -- 방명록은 공개되므로 연락처·제목을 담지 않는다
  constraint guestbook_is_public_only check (
    kind <> 'guestbook' or (contact is null and title is null)
  ),
  -- 문의는 동의 시각이 있어야 한다
  constraint inquiry_needs_consent check (
    kind <> 'inquiry' or consented_at is not null
  )
);

create index if not exists world_inquiries_created_idx
  on world_inquiries (kind, created_at desc);

create index if not exists world_inquiries_space_idx
  on world_inquiries (space, created_at desc);

-- ============================================================
-- RLS — 누구나 '방명록'만 읽고, 문의·방명록 모두 새 글만 쓸 수 있다
-- ============================================================
alter table world_inquiries enable row level security;

-- 공개 읽기: 방명록 중 숨김 처리되지 않은 글만
drop policy if exists "public_guestbook_read" on world_inquiries;
create policy "public_guestbook_read" on world_inquiries
  for select using (kind = 'guestbook' and status <> 'hidden');

-- 익명 접수: 새 글(new)로만, 형식 검사를 통과해야 한다
drop policy if exists "public_inquiry_insert" on world_inquiries;
create policy "public_inquiry_insert" on world_inquiries
  for insert with check (
    status = 'new'
    and consented_at is not null
    and char_length(author_name) between 2 and 24
    and char_length(body) between 2 and 1200
    and (kind <> 'guestbook' or contact is null)
  );

-- 수정·삭제는 관리자(service_role)만 — anon 정책을 만들지 않는다
-- 답변 완료·숨김 처리는 관리자 화면에서 service_role 키로 수행한다.

-- ============================================================
-- 참고: 사이트의 게시판이 실제 접수 모드로 바뀌는 조건
--   Vercel 환경변수에 NEXT_PUBLIC_SUPABASE_URL 과
--   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY(또는 _ANON_KEY)가 있어야 하며,
--   이 테이블이 만들어져 있어야 합니다. 둘 중 하나가 없으면
--   게시판은 자동으로 '미리보기 모드'(이 기기 저장)로 내려갑니다.
-- ============================================================
