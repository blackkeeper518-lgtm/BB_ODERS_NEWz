

# BB STORE Reassembly — next architecture pass

## Phase 0 — Contract freeze and room inventory
- [ ] คง route aliases เดิมทั้งหมด รวม `/control-room`, `/andromeda`, `/vagabond`, `/connect`
- [ ] คง data contracts ของ `canonical.ts`, n8n parsing/deduplication, `upsert_key`, `order_time_display` และ SENT lifecycle
- [ ] คง Meta reply payload/lifecycle, LINE adapter และ Telegram queue/write behavior
- [x] ยืนยันว่า `MobileInbox.tsx` ไม่มี diff ในงาน Appearance รอบล่าสุด
- [x] สร้าง `plan.md` และแบ่ง room เป็น P0/P1/P2

## Phase 1 — Shared runtime boundary
- [ ] เพิ่ม room manifest สำหรับ route → room id, data lane, skin id และ shell mode
- [ ] เพิ่ม `data-room`/`data-skin` บน route root โดยไม่ย้าย query หรือ business logic
- [ ] แยก semantic tokens และ shared shell rules ออกจาก room-specific selectors
- [ ] ทำให้ Sidebar, top status bar, universal search และ notifications เป็น shared shell ที่ใช้ token กลาง
- [ ] สร้าง `/manus-routes.json` ให้สะท้อน route set จริงก่อน production preview

## Phase 2 — P0 room skins
- [ ] ประกอบ `order-control`: background, hero, metrics, filters, list/detail, ticker, Safety Radar และ buttons จาก `--global-*`
- [ ] รักษา date cut-off, search, selection, edit, mark SENT และ cross-room universal search เดิม
- [ ] ประกอบ `telegram` และ sent history โดยไม่เปลี่ยน queue/send/write lifecycle
- [ ] ประกอบ `parcel-mapping` โดยไม่เปลี่ยน tracking mapping หรือส่งข้อความกลับลูกค้า
- [ ] ประกอบ `chat-hub` จาก page root/external skin โดยไม่แตะ Mobile Inbox หรือ `components/chat/*`

## Phase 3 — P1/P2 rooms
- [ ] รวม skin ของ operations: Order Editor, Close Job, Order History, Alert, Blackbox, Stock, LINE
- [ ] รวม skin ของ supporting views: Order Buckets, Daily Order/Chat Summary, Performance, Mapping Dashboard
- [ ] แยก Secret Gallery เป็น admin skin โดยไม่ทำ security/vault refactor ปะปนกับ visual work
- [ ] ปรับ Appearance Control ให้เป็น control plane ของ global shell + room scopes โดย mobile เป็น read-only
- [ ] ปรับ Home, Script Atelier และ System Manual ให้อยู่ใน admin skin เดียวกัน

## Phase 4 — Legacy strangler migration
- [ ] หยุดเพิ่ม room-specific rule ใน `index.css`
- [ ] ย้าย CSS เป็น `styles/tokens.css` และ `styles/skins/*.css` ตาม room boundary
- [ ] scope generic selectors/keyframes ใน `cyber-frames.css`
- [ ] ลด `!important` เหลือเฉพาะ overlay/portal boundary ที่จำเป็น
- [ ] ลบ legacy blocks เฉพาะหลัง room นั้นผ่าน build และ behavior checks

## Delivery checks
- [ ] `pnpm install --frozen-lockfile`
- [ ] `pnpm check`
- [ ] `pnpm test`
- [ ] `pnpm build`
- [ ] `git diff --check`
- [ ] ยืนยัน `test -z "$(git diff -- client/src/pages/MobileInbox.tsx client/src/components/chat)"`
- [ ] ล้าง `node_modules/` และ `dist/` ก่อน commit
- [ ] commit/push เป็น phase เล็ก ๆ ไป `origin/main`
