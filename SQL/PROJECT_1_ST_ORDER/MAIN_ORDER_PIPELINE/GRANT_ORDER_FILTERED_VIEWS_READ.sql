-- สิทธิ์วิวคัดกรองสำหรับเว็บและเซิร์ฟเวอร์
-- service_role: อ่าน/เขียน/แก้ไข/ลบครบตามสิทธิ์ของวิว
-- anon/authenticated: อ่านอย่างเดียวเฉพาะวิวที่เปิดให้เว็บ

grant usage on schema public to anon, authenticated;
grant usage on schema public to service_role;

grant all privileges
on table public."🛰️PIONEER_xXx_CAPSULE"
to service_role;

grant all privileges
on table public."🌟GENESIS_xXx_HISTORY"
to service_role;

grant all privileges
on table public."🔸PARADOX_xXx_EXCHANGE"
to service_role;

grant select
on table public."🛰️PIONEER_xXx_CAPSULE"
to anon, authenticated;

grant select
on table public."🌟GENESIS_xXx_HISTORY"
to anon, authenticated;

grant select
on table public."🔸PARADOX_xXx_EXCHANGE"
to anon, authenticated;

notify pgrst, 'reload schema';
