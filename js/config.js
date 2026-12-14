/**
 * HOSHIZAKI (THAILAND) — V2.6 Live Tech Radar, Urgent Dispatch & AI OCR Config
 */
(function() {
  const DEFAULT_SANDBOX = "https://script.google.com/macros/s/AKfycbww7hHJcJatn05JZoouSE5XuKZL-GH2khvB-I8il1m2zF6Eqk-za7hbZrKnAVLa_0_i4g/exec";
  const DEFAULT_LIVE = "https://script.google.com/macros/s/AKfycby_coDZUVdP0Cc5dwsY5SMuIHngvnPlRUddmsCsahTkgyKmBmpOIgB551ym8fu1W6Ix/exec";
  let savedSb = localStorage.getItem("HTH_V2_GAS_SANDBOX");
  if (!savedSb || savedSb === DEFAULT_LIVE) {
    savedSb = DEFAULT_SANDBOX;
    localStorage.setItem("HTH_V2_GAS_SANDBOX", DEFAULT_SANDBOX);
  }

  window.HTH_V2_CONFIG = {
    APP_VERSION: "v2.7.0-OMNI-BOT-DISPATCH-AND-RADAR",
    ENV_MODE: localStorage.getItem("HTH_V2_ENV_MODE") || "SANDBOX",
    GAS_URLS: {
      SANDBOX: savedSb,
      LIVE: localStorage.getItem("HTH_V2_GAS_LIVE") || DEFAULT_LIVE
    },
    HEAD_OFFICE: {
      companyEn: "Hoshizaki (Thailand) Limited",
      companyTh: "บริษัท โฮชิซากิ (ประเทศไทย) จำกัด",
      addressLine1: "NO. 99 CP TOWER NORTH PARK BUILDING 9TH FLOOR, ZONE D1, SOI NGAMWONGWAN 47 INTERSECTION 42,",
      addressLine2: "THUNG SONG HONG SUBDISTRICT, LAK SI DISTRICT, BANGKOK 10210",
      telFax: "TEL : 02-005-9980-83   FAX : 02-516-2646",
      taxId: "TAX ID : 0135558002599 (HEAD OFFICE)",
      bankRemark: "Please transfer to Krung-Sri Banking Future Park Rangsit Branch Current Account No. 062-0-04476-2",
      exWarehouseRemark: "The above offer is Ex-warehouse of Hoshizaki Thailand office (in Hankyu Hanshin Express W/H)"
    },
    COMPANY_CONTACT_BLOCK: [
      "For further inquiries, please contact us at:",
      "- Line Official: @hoshizakithailand",
      "- Tel: 02-005-9980-83",
      "- Email: info@hoshizaki.co.th",
      "Business hours Monday - Friday: 08:30 - 17:30",
      "Or outside of business hours, please leave a message.",
      "Hoshizaki Thailand ขอขอบคุณ"
    ].join("\n"),
    STAFF_PROFILES: {
      ISSUERS: ["MS.WANWIPHA NAKAN", "SERVICE ADMIN BKK", "SERVICE ADMIN PHUKET"],
      CHECKERS: ["MR.THANAKRIT", "SERVICE SUPERVISOR BKK"],
      MANAGERS: ["MR.THANAKRIT CHANMOKONPANIT", "MR. KENJI TAKAHASHI (SERVICE MANAGER)"],
      TECHNICIANS: [
        "[T01] ช่างบริการ กทม. 01 / BKK Tech 01",
        "[T02] Mr.Noparin Homhoul (Phuket)",
        "[T03] ช่างบริการ ภาคกลาง / Central Tech",
        "[T04] ช่างบริการ ภาคใต้ / South Tech"
      ]
    },
    TECH_FLEET_PROFILES: [
      {
        techName: "[T01] ช่างบริการ กทม. 01 / BKK Tech 01",
        shortName: "T01 กทม. 01",
        region: "BKK",
        phone: "081-901-1101",
        currentLat: 13.7462,
        currentLng: 100.5347,
        currentPlace: "สยามสแควร์ ซอย 5 (ปทุมวัน กทม.)",
        workState: "ON_SITE_WORKING",
        etaFinishMin: 25,
        vanStockSummary: "Van Stock พร้อม: PMP-301A, VAL-220B, SNS-088, FLT-201A"
      },
      {
        techName: "[T02] Mr.Noparin Homhoul (Phuket)",
        shortName: "T02 ภูเก็ต",
        region: "SOUTH",
        phone: "081-902-2202",
        currentLat: 7.9012,
        currentLng: 98.3345,
        currentPlace: "ถ.พระบารมี กะทู้ (มุ่งหน้าหาดป่าตอง ภูเก็ต)",
        workState: "EN_ROUTE",
        etaFinishMin: 45,
        vanStockSummary: "Van Stock พร้อม: FLT-201A, GSK-201W, VAL-220B, PCB-105X"
      },
      {
        techName: "[T03] ช่างบริการ ภาคกลาง / Central Tech",
        shortName: "T03 ภาคกลาง",
        region: "BKK",
        phone: "081-903-3303",
        currentLat: 13.8548,
        currentLng: 100.5562,
        currentPlace: "ศูนย์บริการหลักสี่ CP Tower North Park (ว่างพร้อมรับงานด่วน)",
        workState: "AVAILABLE",
        etaFinishMin: 0,
        vanStockSummary: "เบิกอะไหล่จากคลังหลักสี่ CP Tower ได้ทันที (Ready)"
      },
      {
        techName: "[T04] ช่างบริการ ภาคใต้ / South Tech",
        shortName: "T04 ภาคใต้",
        region: "SOUTH",
        phone: "081-904-4404",
        currentLat: 7.8845,
        currentLng: 98.3912,
        currentPlace: "อ.เมืองภูเก็ต (เสร็จงานรอบเช้า ว่างพร้อมรับงาน)",
        workState: "AVAILABLE",
        etaFinishMin: 0,
        vanStockSummary: "Van Stock พร้อม: PMP-301A, SNS-088, GSK-201W"
      }
    ],
    ROLES: {
      ADMIN:      { label: "👑 ผู้จัดการ / Service Manager", views: ["hub", "intake", "quotation", "dispatch", "jobreport", "insp_pm", "service", "sales", "warehouse"], pin: "9999" },
      SERVICE:    { label: "🛠️ แผนกบริการ / Service Admin & Tech", views: ["hub", "intake", "quotation", "dispatch", "jobreport", "insp_pm", "service"], pin: "1111" },
      ACCOUNTING: { label: "🧾 แผนกบัญชี / Accounting (Billing & Tax)", views: ["hub", "quotation", "service"], pin: "4444" },
      SALES:      { label: "💼 ฝ่ายขายและการตลาด / Sales & Marketing", views: ["hub", "service", "sales"], pin: "2222" },
      WAREHOUSE:  { label: "📦 คลังสินค้า / Warehouse & GIT", views: ["hub", "warehouse", "dispatch", "service"], pin: "3333" }
    },
    TELEMETRY_SPECS: {
      "IM":  { label: "Cube Ice Maker (IM Series)", highPsi: [135, 265], lowPsi: [12, 42], volt: [198, 242], maxCycleMin: 30 },
      "KM":  { label: "Crescent Ice Maker (KM Series)", highPsi: [140, 275], lowPsi: [15, 45], volt: [198, 242], maxCycleMin: 32 },
      "FM":  { label: "Flake / Nugget Ice (FM/DCM)", highPsi: [130, 250], lowPsi: [14, 38], volt: [198, 242], maxCycleMin: 25 },
      "HR":  { label: "Refrigerator / Freezer (HR/HF/RT/FT)", highPsi: [120, 230], lowPsi: [5, 28], volt: [198, 242], maxCycleMin: 40 }
    }
  };
})();
