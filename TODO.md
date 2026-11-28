# BB STORE Cosmic Appearance System — progress

## Order Control
- [x] แสดง KPI 4 ช่อง: 263 ออเดอร์, 14 จัดส่งแล้ว, COD 112,290 ฿, รอตรวจสลิป 6; ตารางและรายละเอียดออเดอร์คลิกดูได้
- [x] ค้นหาและกรองสถานะทั้งหมด / ยืนยัน / รอตรวจสลิป / จัดส่งแล้ว; ลุคเป็นชั้นแยกจากข้อมูลออเดอร์

## Appearance Control Room — หกชั้นแยกจากกัน
- [x] Dark Base คือโครงสร้างมืดกลางทั้งเว็บ (Black Void / Deep Graphite / Midnight Navy) คุมพื้น panel surface ตัวอักษรและเส้นแบ่ง
- [x] Accent Theme คือ identity และเส้นเน้น (Ember/Mint, Violet/Cyan, Ice/Gold, Crimson/Steel) เปลี่ยนได้โดยไม่เปลี่ยน Dark Base หรือ Background
- [x] Background คือบรรยากาศด้านหลัง (Event Horizon, Deep Void, Nebula Drift, Comet Trail, Star Cluster, Neon Rain, Orbital Rings, Solar Corona, Hyperspace Warp) เปลี่ยนได้โดยไม่เปลี่ยน Accent Theme
- [x] Card Material แยกจาก Base/Accent/Background: Gradient, Glass, Carbon (ทุกแบบยังใช้การไล่สี ไม่ใช้สีพื้นแบน)
- [x] Frame แยกจากวัสดุการ์ด: Ticks, Double, Rails, Bracket; ปรับ radius, glow, border width และ tick length ได้
- [x] Button style แยกจาก 6 layer: Gradient, Neon Outline, Glass, Cut Corner; ปรับความโค้งและแสงเรืองได้ พร้อม live button samples
- [x] State เป็น semantic palette แยกจาก Accent: success / warning / danger / info; มีชุด Signal, Cool, Arcade และใช้กับป้ายสถานะออเดอร์
- [x] บันทึก layer แยกกันใน localStorage และซิงก์หน้า Order Control ที่เปิดค้างในแท็บอื่นทันทีโดยไม่ reload; การเปลี่ยนหน้าตาไม่แตะข้อมูลออเดอร์
- [x] ส่งออก CSS รวมค่าทั้งหกชั้นและการตั้งค่ากรอบ/ปุ่ม; ดาวน์โหลดเป็น .css ได้เพื่อเอาไป map เข้ากับ GlobalThemeRuntime / appearance model จริง
- [x] ส่งออก/ดาวน์โหลด JSON preset ที่ระบุทั้งหก layer IDs, สี State และค่ากรอบ/ปุ่ม; CSS frame export ครบทั้งติ่งมุมสองสีและ card gradient

## Mobile reachability and demo clarity
- [x] บนจอแคบ แถบเลือก Background ยังเลื่อนและกดได้, header ไม่บีบลิงก์, ตัวกรองออเดอร์ห่อบรรทัดได้ และแถวออเดอร์ไม่ล้นจอ
- [x] ระบุว่าข้อมูลออเดอร์/การอนุมัติเป็น DEMO และปุ่มใน Button Lab เป็นตัวอย่างรูปลักษณ์เท่านั้น ไม่บันทึกหรือเรียกคำสั่งจริง
