# BB STORE — Room-Based Reassembly Plan

## เป้าหมาย
ประกอบหน้าเว็บ BB STORE ใหม่ทั้งระบบในฐานะ operation rooms ที่อ่าน/ควบคุมผลลัพธ์จาก n8n และ server adapters โดยคง business logic, query contracts, route aliases และลำดับการเขียนข้อมูลเดิมไว้ทั้งหมด ธีมจาก ROOM 04 ต้องเปลี่ยนหน้าตาได้จริง แต่ต้องไม่ทำให้ CSS ของห้องหนึ่งไหลไปทับอีกห้อง

## ขอบเขตที่ห้ามเปลี่ยน
- `client/src/pages/MobileInbox.tsx` และ `client/src/components/chat/*` เป็น isolated legacy island ห้ามแก้โครงสร้าง, logic หรือ style
- `client/src/lib/canonical.ts` เป็น source-of-truth adapter; ห้ามเปลี่ยน `upsert_key`, `order_time_display`, การตีความ SENT หรือ n8n parsing/deduplication
- `server/routers.ts`, `server/supabase.ts`, `server/line.ts`, `server/meta.ts` และ payload/lifecycle ของ Meta → write-back ไม่เปลี่ยนเพื่อแก้ visual
- ไม่แก้ database schema หรือ n8n workflow ในรอบประกอบหน้าตา

## Design Movement
BB Cosmic / Warp Drive operations console: technical, sparse, translucent, signal-driven และใช้สี accent เป็นสัญญาณ ไม่ใช้เป็นพื้นทึบทั้งหน้า

## Core Principles
1. Shared runtime ให้ semantic tokens และ shell behavior เท่านั้น ไม่กำหนด identity ของห้อง
2. ทุก room มี DOM boundary และ stylesheet ของตัวเอง
3. สถานะสำคัญอ่านง่ายกว่าความ glow; spacing และ hierarchy มาก่อน decoration
4. ธีม 73 แบบเปลี่ยน token/skin ได้โดยไม่เปลี่ยน data semantics

## Color Philosophy
`--global-bg`, `--global-surface`, `--global-primary`, `--global-accent`, `--global-text` และ `--global-text-muted` มาจาก ROOM 04; primary/accent ใช้กับ signal, border, active state และ focus ส่วน surface/background ต้องโปร่งและมี contrast คงที่

## Layout Paradigm
ใช้ workspace แบบ rail + command header + split list/detail ตามลักษณะของแต่ละห้อง ไม่ใช้ card grid หนาแน่นเป็นค่าเริ่มต้น และคง mobile-inbox layout ที่มีอยู่โดยไม่แตะต้อง

## Shared architecture
- `GlobalThemeRuntime`: โหลด/บันทึก theme และ appearance catalog เดิม พร้อม expose semantic variables
- `RoomRuntime`/room manifest: map route → `roomId`, data lane, skin id และ shell mode โดยไม่แตะ query/data
- `DashboardLayout`: shared navigation, universal search และ notification polling; ลด hardcoded identity ทีละส่วน
- `styles/tokens.css`: reset และ semantic variables ที่ใช้ร่วมกัน
- `styles/skins/*.css`: room-scoped styles; selector ต้องมี room root เป็น ancestor

## Room map
- P0: `order-control`, `chat-hub`, `telegram`, `parcel-mapping`
- P1: `operations` (order editor, history, alert, blackbox, close job, stock, line)
- P2: `admin` (appearance, secret gallery, script atelier, manual, performance, mapping dashboards, project home)
- `mobile-inbox`: read-only boundary; ไม่ mutate จากงานนี้

## Implementation order
1. Freeze contracts และเพิ่ม room manifest/DOM markers โดยไม่เปลี่ยน behavior
2. แยก semantic token/runtime จาก room-specific CSS; หยุดเพิ่ม selector global ใน `index.css`
3. ประกอบ Order Control ให้เป็น room แรก: background, hero, metrics, filters, list/detail, ticker, radar, buttons
4. ประกอบ Telegram/Parcel/operations ตามลำดับ โดยคง queue และ write lifecycle
5. ประกอบ ChatHub จาก page root และ external skin เท่านั้น; ไม่แตะ `components/chat/*` และไม่แตะ Mobile Inbox
6. แยก Secret Gallery และ Appearance Control เป็น admin/control plane; scope selection ต้องไม่ทำให้ mobile ถูก mutate
7. ย้าย legacy CSS แบบ strangler: ย้าย block ทีละห้อง, ลด `!important`, ค่อยลบเมื่อห้องผ่าน build และ functional checks
8. ตรวจ route manifest, TypeScript/build/test และ diff boundary ก่อน commit/push แต่ละ phase

## Files to add
- `client/src/runtime/room-manifest.ts`
- `client/src/runtime/RoomRuntime.tsx`
- `client/src/styles/tokens.css`
- `client/src/styles/skins/order-control.css`
- `client/src/styles/skins/chat-hub.css`
- `client/src/styles/skins/telegram.css`
- `client/src/styles/skins/operations.css`
- `client/src/styles/skins/admin.css`

## Files to edit first
`client/src/App.tsx`, `client/src/main.tsx`, `client/src/contexts/GlobalThemeRuntime.tsx`, `client/src/components/DashboardLayout.tsx`, page roots ของ P0 rooms และ `client/src/index.css` เฉพาะการย้าย/ลด block ที่มี boundary แล้ว

## Acceptance direction
การเปลี่ยนธีมจาก ROOM 04 ต้องเห็นผลใน shared shell และห้องที่รองรับโดยไม่กระทบ data flow; Order Control ต้องคง ticker, date cut-off, search, list/detail และสถานะ SENT; ChatHub/Telegram/Parcel ต้องคง adapter/payload เดิม; Mobile Inbox ต้องไม่มี diff และหน้าตา/logic ต้องไม่ถูกเปลี่ยน
