-- 해온 HAEON · Supabase 설정
-- Supabase 대시보드 > SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하면 돼요.
-- 중간고사 때 만든 readings 표는 건드리지 않아요.

-- 1) 조명 상태 (한 줄만 써요)
create table if not exists public.lamp_state (
  id          int primary key default 1,
  level       int not null default 0,          -- 지금 켜진 판 수 (0~9)
  brightness  int not null default 40,         -- 조명 밝기 (0~255)
  seen_at     timestamptz not null default now(), -- 노트북 연결 프로그램이 마지막으로 확인한 시각
  updated_at  timestamptz not null default now(),
  constraint lamp_state_single check (id = 1)
);
insert into public.lamp_state (id) values (1) on conflict (id) do nothing;

-- 2) 도장 기록 (칭찬 한 번 = 한 줄)
create table if not exists public.stamps (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  level       int not null,                    -- 몇 번째 판이 켜졌는지 (1~9)
  text        text,                            -- 칭찬 한 줄
  routine     text,                            -- 공부, 운동, 생활, 관계
  mood        text,                            -- 뿌듯, 홀가분, 신남, 보통
  source      text not null default 'lamp'     -- lamp: 조명에서 꾹, app: 앱에서 해 띄우기
);

-- 3) 앱 → 조명 명령
create table if not exists public.commands (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  cmd         text not null,                   -- S (한 칸 켜기), R (비우기), B40 (밝기)
  payload     jsonb,                           -- S 일 때 칭찬 내용
  done        boolean not null default false
);

-- 4) 누구나 읽고 쓸 수 있게 (로그인 없는 시연용)
alter table public.lamp_state enable row level security;
alter table public.stamps     enable row level security;
alter table public.commands   enable row level security;

drop policy if exists "haeon read lamp"    on public.lamp_state;
drop policy if exists "haeon write lamp"   on public.lamp_state;
drop policy if exists "haeon read stamps"  on public.stamps;
drop policy if exists "haeon add stamps"   on public.stamps;
drop policy if exists "haeon edit stamps"  on public.stamps;
drop policy if exists "haeon read cmds"    on public.commands;
drop policy if exists "haeon add cmds"     on public.commands;
drop policy if exists "haeon edit cmds"    on public.commands;

create policy "haeon read lamp"   on public.lamp_state for select using (true);
create policy "haeon write lamp"  on public.lamp_state for update using (true) with check (true);
create policy "haeon read stamps" on public.stamps     for select using (true);
create policy "haeon add stamps"  on public.stamps     for insert with check (true);
create policy "haeon edit stamps" on public.stamps     for update using (true) with check (true);
create policy "haeon read cmds"   on public.commands   for select using (true);
create policy "haeon add cmds"    on public.commands   for insert with check (true);
create policy "haeon edit cmds"   on public.commands   for update using (true) with check (true);

-- 5) 실시간 반영 켜기 (앱이 1초 안에 바뀌도록)
do $$
begin
  begin alter publication supabase_realtime add table public.lamp_state; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.stamps;     exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.commands;   exception when duplicate_object then null; end;
end $$;
