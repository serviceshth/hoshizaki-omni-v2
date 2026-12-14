# HOSHIZAKI (THAILAND) — Enterprise Omni Suite V2.12 (KPI Dashboard, Recurring PM Scheduler, Van Stock & Chat Check-In)

## รายการอัปเดตหลักใน V2.12 (`v2.12.0-KPI-PM-SCHEDULER-VAN-STOCK-CHAT-CHECKIN`)
1. **Executive Service KPI & Live Audit Trail Log (`หน้าหลักรวม / Operations Hub`):**
   - แสดงอัตราซ่อมจบในรอบแรก (`First-Time Fix Rate`), ใบเสนอราคารอ K.Wanwipha ตรวจ / รอ K.Thanakrit Approve, รอบล้าง PM ที่ใกล้ครบกำหนด และตารางประวัติการออกเอกสาร/ส่งอีเมล PDF ย้อนหลังเรียงจากปัจจุบัน
2. **ปฏิทินรอบล้าง PM รายไตรมาสอัตโนมัติ (`หน้า 5. ตรวจเช็ก & PM`):**
   - คำนวณวันนัดล้าง PM ครั้งถัดไป (`+90 วัน`) และแสดงรายการที่ใกล้ครบกำหนดภายใน 30 วัน พร้อมปุ่ม **`💰 ออก QT ต่อรอบ PM`** ในคลิกเดียว
3. **ระบบคุมสต็อกอะไหล่ติดรถช่าง (`หน้าคลังสินค้า / Van Stock Ledger`):**
   - ตัดยอดอะไหล่จากรถช่างอัตโนมัติเมื่อบันทึก `Job Report` และแจ้งเตือนเมื่ออะไหล่ใกล้หมดพร้อมปุ่ม **`📦 ขอเบิกเติมคลัง`**
4. **คำสั่งลัดสำหรับช่างในกลุ่ม LINE & Telegram (`GAS v1217.0`):**
   - ช่างสามารถพิมพ์ `ENROUTE DSP-...`, `CHECKIN DSP-...` หรือ `CHECKOUT DSP-...` ในกลุ่ม LINE หรือ Telegram เพื่อลงเวลาปฏิบัติงานเข้า Google Sheet อัตโนมัติ (มีฟังก์ชัน `authorizeEmailAndDrivePermissions` อยู่บนสุดสำหรับกดอนุญาตสิทธิ์ 1 ครั้ง)
