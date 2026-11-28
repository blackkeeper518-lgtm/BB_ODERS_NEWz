-- ROOM 04 · APP BACKGROUND / COSMIC SCENE CATALOG
-- Run after app_customization.sql in the ROOM 04 Supabase project.
-- Background scenes are data-driven; the client maps approved scene keys to CSS layers.
-- No raw CSS is stored in this table.

create extension if not exists pgcrypto;

create table if not exists public.app_backgrounds (
  id uuid primary key default gen_random_uuid(),
  background_key text not null unique,
  name text not null,
  description text not null default '',
  background_type text not null default 'cosmic',
  scene_type text not null default 'cosmic' check (scene_type in ('cosmic', 'gradient', 'flat', 'custom')),
  scene_config jsonb not null default '{}'::jsonb,
  animation_profile text not null default 'none',
  motion_enabled boolean not null default true,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  version integer not null default 1,
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.app_backgrounds
  add column if not exists description text not null default '',
  add column if not exists background_type text,
  add column if not exists scene_type text not null default 'cosmic',
  add column if not exists scene_config jsonb not null default '{}'::jsonb,
  add column if not exists animation_profile text not null default 'none',
  add column if not exists motion_enabled boolean not null default true,
  add column if not exists is_enabled boolean not null default true,
  add column if not exists sort_order integer not null default 0,
  add column if not exists version integer not null default 1,
  add column if not exists created_by text,
  add column if not exists updated_by text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- ROOM 04 may already have an older app_backgrounds table with a required
-- background_type column. Normalize it before any seed insert.
update public.app_backgrounds
set background_type = coalesce(nullif(background_type, ''), nullif(scene_type, ''), 'cosmic')
where background_type is null or background_type = '';

-- Older ROOM 04 installs used a narrower CHECK list for background_type and
-- reject the Cosmic catalog value. Keep the legacy column for compatibility,
-- but let scene_type be the authoritative validated scene discriminator.
alter table public.app_backgrounds
  drop constraint if exists app_backgrounds_background_type_check;

alter table public.app_backgrounds
  alter column background_type set default 'cosmic',
  alter column background_type set not null;

create index if not exists app_backgrounds_enabled_order_idx
  on public.app_backgrounds (is_enabled, sort_order);

create index if not exists app_backgrounds_scene_type_idx
  on public.app_backgrounds (scene_type, is_enabled);

create index if not exists app_backgrounds_scene_config_gin_idx
  on public.app_backgrounds using gin (scene_config);

create or replace function public.touch_app_backgrounds_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_backgrounds_touch_updated_at on public.app_backgrounds;
create trigger app_backgrounds_touch_updated_at
before update on public.app_backgrounds
for each row execute function public.touch_app_backgrounds_updated_at();

alter table public.app_backgrounds enable row level security;

drop policy if exists app_backgrounds_public_read on public.app_backgrounds;
create policy app_backgrounds_public_read on public.app_backgrounds
for select to anon, authenticated
using (is_enabled = true);

drop policy if exists app_backgrounds_secret_write on public.app_backgrounds;
create policy app_backgrounds_secret_write on public.app_backgrounds
for all to anon, authenticated
using (true) with check (true);

-- Cosmic scene catalog. The runtime owns the visual implementation; these rows
-- only describe approved layers and motion profiles.
insert into public.app_backgrounds
  (background_key, name, description, background_type, scene_type, scene_config, animation_profile, motion_enabled, sort_order, version, updated_by)
values
('event-horizon', 'Event Horizon', 'ฉากหลักแบบ BB Cosmic: ดาว, glow สองมุม และลำแสงเฉียง', 'cosmic', 'cosmic',
 '{"layers":{"stars":{"enabled":true,"opacity":0.34,"density":"medium"},"glowA":{"enabled":true,"colorToken":"accent","opacity":0.22,"position":"top-left","blur":180},"glowB":{"enabled":true,"colorToken":"primary","opacity":0.16,"position":"bottom-right","blur":220},"streaks":{"enabled":true,"opacity":0.08},"grid":{"enabled":false},"rings":{"enabled":false},"rain":{"enabled":false},"tunnel":{"enabled":false}},"motion":{"intensity":0.65,"reducedMotion":"disable"}}'::jsonb,
 'star-drift', true, 10, 1, 'bbcosmic-seed'),
('star-vault', 'Star Vault', 'ดาวหนาแน่นและการเคลื่อนตัวช้า เหมาะกับห้องข้อมูล', 'cosmic', 'cosmic',
 '{"layers":{"stars":{"enabled":true,"opacity":0.58,"density":"high"},"glowA":{"enabled":true,"colorToken":"accent","opacity":0.12,"position":"top-right","blur":240},"glowB":{"enabled":false},"streaks":{"enabled":false},"grid":{"enabled":false},"rings":{"enabled":false},"rain":{"enabled":false},"tunnel":{"enabled":false}},"motion":{"intensity":0.35,"reducedMotion":"disable"}}'::jsonb,
 'star-drift-slow', true, 20, 1, 'bbcosmic-seed'),
('neon-rain', 'Neon Rain', 'เส้นฝนดิจิทัลบาง ๆ พร้อม glow ควบคุมความแรงได้', 'cosmic', 'cosmic',
 '{"layers":{"stars":{"enabled":true,"opacity":0.18,"density":"low"},"glowA":{"enabled":true,"colorToken":"accent","opacity":0.18,"position":"top-left","blur":160},"glowB":{"enabled":true,"colorToken":"primary","opacity":0.14,"position":"top-right","blur":190},"streaks":{"enabled":false},"grid":{"enabled":true,"opacity":0.12},"rings":{"enabled":false},"rain":{"enabled":true,"opacity":0.22,"density":"medium"},"tunnel":{"enabled":false}},"motion":{"intensity":0.7,"reducedMotion":"disable"}}'::jsonb,
 'rain-fall', true, 30, 1, 'bbcosmic-seed'),
('orbital-rings', 'Orbital Rings', 'วงแหวนโคจรแบบ HUD พร้อมดาวพื้นหลังที่นิ่งกว่า', 'cosmic', 'cosmic',
 '{"layers":{"stars":{"enabled":true,"opacity":0.22,"density":"low"},"glowA":{"enabled":true,"colorToken":"accent","opacity":0.16,"position":"center","blur":210},"glowB":{"enabled":false},"streaks":{"enabled":false},"grid":{"enabled":false},"rings":{"enabled":true,"count":3,"opacity":0.28},"rain":{"enabled":false},"tunnel":{"enabled":false}},"motion":{"intensity":0.45,"reducedMotion":"disable"}}'::jsonb,
 'rings-spin', true, 40, 1, 'bbcosmic-seed'),
('cosmic-tunnel', 'Cosmic Tunnel', 'อุโมงค์แสงด้านหลังสำหรับหน้า control room ที่ต้องการ depth', 'cosmic', 'cosmic',
 '{"layers":{"stars":{"enabled":true,"opacity":0.25,"density":"medium"},"glowA":{"enabled":true,"colorToken":"primary","opacity":0.2,"position":"center","blur":260},"glowB":{"enabled":true,"colorToken":"accent","opacity":0.12,"position":"bottom","blur":220},"streaks":{"enabled":true,"opacity":0.14},"grid":{"enabled":false},"rings":{"enabled":false},"rain":{"enabled":false},"tunnel":{"enabled":true,"opacity":0.3}},"motion":{"intensity":0.55,"reducedMotion":"disable"}}'::jsonb,
 'tunnel-breathe', true, 50, 1, 'bbcosmic-seed'),
('grid-vault', 'Grid Vault', 'กริด control room เรียบคม ลดสิ่งรบกวนรอบการ์ด', 'cosmic', 'cosmic',
 '{"layers":{"stars":{"enabled":false},"glowA":{"enabled":true,"colorToken":"accent","opacity":0.08,"position":"top-right","blur":200},"glowB":{"enabled":false},"streaks":{"enabled":false},"grid":{"enabled":true,"opacity":0.2,"size":32},"rings":{"enabled":false},"rain":{"enabled":false},"tunnel":{"enabled":false}},"motion":{"intensity":0.2,"reducedMotion":"disable"}}'::jsonb,
 'grid-pulse', true, 60, 1, 'bbcosmic-seed'),
('flat-clean', 'Flat Clean', 'พื้นเรียบ ไม่มี animation และไม่มีสีล้นขอบการ์ด', 'flat', 'flat',
 '{"layers":{"stars":{"enabled":false},"glowA":{"enabled":false},"glowB":{"enabled":false},"streaks":{"enabled":false},"grid":{"enabled":false},"rings":{"enabled":false},"rain":{"enabled":false},"tunnel":{"enabled":false}},"motion":{"intensity":0,"reducedMotion":"disable"}}'::jsonb,
 'none', false, 70, 1, 'bbcosmic-seed')
on conflict (background_key) do nothing;

-- Compatibility keys used by the first Appearance Control Room release.
insert into public.app_backgrounds
  (background_key, name, description, background_type, scene_type, scene_config, animation_profile, motion_enabled, sort_order, version, updated_by)
values
('ambient-soft', 'Ambient Soft', 'แสงพื้นหลังอ่อนแบบ Event Horizon ไม่ขยายพื้นผิวของ card', 'cosmic', 'cosmic',
 '{"layers":{"stars":{"enabled":true,"opacity":0.24,"density":"low"},"glowA":{"enabled":true,"colorToken":"primary","opacity":0.11,"position":"top-left","blur":220},"glowB":{"enabled":true,"colorToken":"accent","opacity":0.09,"position":"top-right","blur":220},"streaks":{"enabled":false},"grid":{"enabled":false},"rings":{"enabled":false},"rain":{"enabled":false},"tunnel":{"enabled":false}},"motion":{"intensity":0.3,"reducedMotion":"disable"}}'::jsonb,
 'star-drift-slow', true, 5, 1, 'bbcosmic-compat'),
('ambient-corners', 'Ambient Corners', 'แสงสองมุมแบบ control room แยกจาก card และ sidebar', 'cosmic', 'cosmic',
 '{"layers":{"stars":{"enabled":true,"opacity":0.28,"density":"low"},"glowA":{"enabled":true,"colorToken":"primary","opacity":0.16,"position":"top-left","blur":200},"glowB":{"enabled":true,"colorToken":"accent","opacity":0.13,"position":"bottom-right","blur":220},"streaks":{"enabled":true,"opacity":0.05},"grid":{"enabled":false},"rings":{"enabled":false},"rain":{"enabled":false},"tunnel":{"enabled":false}},"motion":{"intensity":0.4,"reducedMotion":"disable"}}'::jsonb,
 'star-drift', true, 6, 1, 'bbcosmic-compat')
on conflict (background_key) do nothing;

notify pgrst, 'reload schema';
