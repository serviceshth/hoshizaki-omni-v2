# HOSHIZAKI (THAILAND) — Enterprise Omni Suite V2 (Clean-Slate Architecture)

ชุดโครงสร้างระบบหน้าเว็บ **V2 Clean-Slate** ที่แยกออกจากระบบเดิม (`V1`) อย่างสมบูรณ์ เพื่อแก้ปัญหาหน้าจอล้น 80% และจัดระเบียบฟอร์มปฏิบัติงานช่างให้ใช้งานง่ายบนทุกขนาดหน้าจอ

## โครงสร้างโฟลเดอร์ใน Repository ใหม่ (`serviceshth/hoshizaki-omni-v2`)
- `index.html` — โครงสร้างหลักของแอป (Left Sidebar `215px` + Fluid Main Workspace พอดีจอ 100%)
- `css/theme.css` — ธีมสี Hoshizaki และรูปแบบการพิมพ์ใบงาน A4
- `js/config.js` — จุดตั้งค่า URL หลังบ้าน (`SANDBOX` / `LIVE`), สิทธิ์แผนก และเกณฑ์ค่ามาตรฐาน Telemetry
- `js/api.js` — ตัวเชื่อมต่อ Google Apps Script API และไฟล์ฐานข้อมูล JSON สำรอง
- `js/wizard-service.js` — ฟอร์มปฏิบัติงานช่าง 4 ขั้นตอน (`Service` / `PM` / `Inspection Report`)
- `js/dept-hub.js` — หน้าหลักรวม 4 แผนก (`Hub`, `S/N 360°`, `Sales`, `Warehouse & GIT`)
- `data/*.json` — ฐานข้อมูลสำรองของทั้ง 7 ตารางหลัก (พร้อมใช้งานทันทีแม้ยังไม่ได้เชื่อม GAS)
- `gas_backend/Hoshizaki_GAS_v1212_0_ReleaseFinal.js` — โค้ด Google Apps Script สำหรับนำไป Deploy ในชุด Sandbox

## ขั้นตอนการขึ้นระบบ V2 Sandbox (ไม่กระทบ V1 เดิม 100%)
1. **สร้าง Repository ใหม่บน GitHub:** ตั้งชื่อ `hoshizaki-omni-v2` แล้วอัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้ขึ้นไป จากนั้นเปิดใช้งาน **Settings -> Pages -> Branch: main**
2. **สร้าง Google Sheet สำรองสำหรับทดสอบ:** เปิด Google Sheet เดิม -> กด **ไฟล์ -> ทำสำเนา (Make a copy)** ตั้งชื่อ `HOSHIZAKI_DB_V2_SANDBOX`
3. **Deploy หลังบ้านชุดทดสอบ:** เปิด **ส่วนขยาย -> Apps Script** ใน Sheet ชุดใหม่ วางโค้ดจาก `gas_backend/Hoshizaki_GAS_v1212_0_ReleaseFinal.js` -> กด **Deploy -> New deployment -> Web app** (สิทธิ์ Anyone) แล้วนำ URL `/exec` มาใส่ในปุ่ม **⚙️ ตั้งค่า Sandbox / Live** บนหน้าเว็บ V2
4. **เมื่อทดสอบเสร็จสมบูรณ์ (Cutover):** กดปุ่ม **⚙️ ตั้งค่า Sandbox / Live** บนหน้าเว็บ V2 แล้วสลับโหมดเป็น **`LIVE`** เพื่อเชื่อมต่อกับฐานข้อมูลจริงของบริษัทได้ทันที

## URL หลังบ้านที่ผูกค่าเริ่มต้นไว้แล้วใน `js/config.js`
- **V2 SANDBOX Web App URL:** `https://script.google.com/macros/s/AKfycbww7hHJcJatn05JZoouSE5XuKZL-GH2khvB-I8il1m2zF6Eqk-za7hbZrKnAVLa_0_i4g/exec`
- **V1 LIVE Web App URL:** `https://script.google.com/macros/s/AKfycby_coDZUVdP0Cc5dwsY5SMuIHngvnPlRUddmsCsahTkgyKmBmpOIgB551ym8fu1W6Ix/exec`
- **หน้าอัปโหลด Excel 1 คลิก (Auto-Scan Importer) ของชุด Sandbox:** `https://script.google.com/macros/s/AKfycbww7hHJcJatn05JZoouSE5XuKZL-GH2khvB-I8il1m2zF6Eqk-za7hbZrKnAVLa_0_i4g/exec?page=import`
