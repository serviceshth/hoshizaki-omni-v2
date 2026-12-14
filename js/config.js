/**
 * HOSHIZAKI (THAILAND) — V2.10 Official Service Department Staff Roster & Dynamic Config
 */
(function() {
  const DEFAULT_SANDBOX = "https://script.google.com/macros/s/AKfycbww7hHJcJatn05JZoouSE5XuKZL-GH2khvB-I8il1m2zF6Eqk-za7hbZrKnAVLa_0_i4g/exec";
  const DEFAULT_LIVE = "https://script.google.com/macros/s/AKfycby_coDZUVdP0Cc5dwsY5SMuIHngvnPlRUddmsCsahTkgyKmBmpOIgB551ym8fu1W6Ix/exec";
  let savedSb = localStorage.getItem("HTH_V2_GAS_SANDBOX");
  if (!savedSb || savedSb === DEFAULT_LIVE) {
    savedSb = DEFAULT_SANDBOX;
    localStorage.setItem("HTH_V2_GAS_SANDBOX", DEFAULT_SANDBOX);
  }

  const DEFAULT_HEAD_OFFICE = {
    companyEn: "Hoshizaki (Thailand) Limited. (Head Office)",
    companyTh: "บริษัท โฮชิซากิ (ประเทศไทย) จำกัด (สำนักงานใหญ่)",
    shortBadge: "Soi Vibhavadi Rangsit 64 HQ",
    addressLine1: "No. 10/11, Building A 1st floor, Soi Vibhavadi Rangsit 64 (Mahanakorn),",
    addressLine2: "Talat Bang Khen Subdistrict, Lak Si District, Bangkok 10210",
    telFax: "TEL : 02-005-9980-83   FAX : 02-516-2646",
    taxId: "Tax no. 0135558002599",
    bankRemark: "Please transfer to Krung-Sri Banking Future Park Rangsit Branch Current Account No. 062-0-04476-2",
    exWarehouseRemark: "The above offer is Ex-warehouse of Hoshizaki Thailand office (in Hankyu Hanshin Express W/H)"
  };

  const DEFAULT_SERVICE_STAFF = [
    {
      staffId: "STF-01",
      fullName: "Mr.Thanakrit Chanmokonpanit",
      nickname: "Tae",
      position: "Services Unit Manager",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "thanakrit@hoshizaki.co.th",
      phone: "096-804-3989",
      ext: "020059980-83 ext. 31",
      region: "BKK",
      isFieldTech: false,
      isIssuer: true,
      isChecker: true,
      isApprover: true,
      active: true,
      currentLat: 13.8685,
      currentLng: 100.5782,
      currentPlace: "สำนักงานใหญ่ ซ.วิภาวดีรังสิต 64 (มหานคร) หลักสี่",
      workState: "AVAILABLE",
      etaFinishMin: 0,
      vanStockSummary: "Services Unit Manager (ผู้อนุมัติใบเสนอราคาและควบคุมงานบริการ)"
    },
    {
      staffId: "STF-02",
      fullName: "Mr.Noparin Homhoul",
      nickname: "Rinny",
      position: "Deputy Services Unit Manager",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "noparin@hoshizaki.co.th",
      phone: "097-230-5941",
      ext: "-",
      region: "BKK",
      isFieldTech: true,
      isIssuer: true,
      isChecker: true,
      isApprover: true,
      active: true,
      currentLat: 13.8670,
      currentLng: 100.5765,
      currentPlace: "สำนักงานใหญ่ ซ.วิภาวดีรังสิต 64 (พร้อมสนับสนุนงานเทคนิค/หน้างาน)",
      workState: "AVAILABLE",
      etaFinishMin: 0,
      vanStockSummary: "Deputy Manager • ตรวจสอบเทคนิค & ซัพพอร์ตหน้างานเร่งด่วน"
    },
    {
      staffId: "STF-03",
      fullName: "Mr.Surin Sarawong",
      nickname: "Rin",
      position: "Senior Services Staff",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "surin@hoshizaki.co.th",
      phone: "091-767-2018",
      ext: "-",
      region: "BKK",
      isFieldTech: true,
      isIssuer: false,
      isChecker: false,
      isApprover: false,
      active: true,
      currentLat: 13.7462,
      currentLng: 100.5347,
      currentPlace: "สยามสแควร์ ซอย 5 (ปทุมวัน กทม.)",
      workState: "ON_SITE_WORKING",
      etaFinishMin: 25,
      vanStockSummary: "Van Stock พร้อม: PMP-301A, VAL-220B, SNS-088, FLT-201A"
    },
    {
      staffId: "STF-04",
      fullName: "Mr.Nirun Sornrat",
      nickname: "Pui",
      position: "Services Staff",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "nirun@hoshizaki.co.th",
      phone: "091-767-2038",
      ext: "-",
      region: "BKK",
      isFieldTech: true,
      isIssuer: false,
      isChecker: false,
      isApprover: false,
      active: true,
      currentLat: 13.7335,
      currentLng: 100.5695,
      currentPlace: "สุขุมวิท 24 พร้อมพงษ์ (มุ่งหน้าเอ็มสเฟียร์ กทม.)",
      workState: "EN_ROUTE",
      etaFinishMin: 35,
      vanStockSummary: "Van Stock พร้อม: 1508115 Breaker, PCB-105X, VAL-220B, GSK-201W"
    },
    {
      staffId: "STF-05",
      fullName: "Ms.Wanwipha Nakamrod",
      nickname: "Oh",
      position: "Services admin Staff",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "wanwipha@hoshizaki.co.th",
      phone: "093-827-8132",
      ext: "020059980-83 ext. 30",
      region: "BKK",
      isFieldTech: false,
      isIssuer: true,
      isChecker: false,
      isApprover: false,
      active: true,
      currentLat: 13.8685,
      currentLng: 100.5782,
      currentPlace: "สำนักงานใหญ่ ซ.วิภาวดีรังสิต 64 (Service Admin ส่วนกลาง)",
      workState: "AVAILABLE",
      etaFinishMin: 0,
      vanStockSummary: "Services Admin • ออกใบเสนอราคา ประสานงานอะไหล่และคิวงาน"
    },
    {
      staffId: "STF-06",
      fullName: "Mr. Surin Tharapai",
      nickname: "Beer",
      position: "Services Staff",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "surin.t@hoshizaki.co.th",
      phone: "063-865-5442",
      ext: "-",
      region: "BKK",
      isFieldTech: true,
      isIssuer: true,
      isChecker: false,
      isApprover: false,
      active: true,
      currentLat: 13.8548,
      currentLng: 100.5562,
      currentPlace: "สำนักงานใหญ่ ซ.วิภาวดีรังสิต 64 (หลักสี่ — ว่างพร้อมรับงานด่วน)",
      workState: "AVAILABLE",
      etaFinishMin: 0,
      vanStockSummary: "เบิกอะไหล่จากคลังสำนักงานใหญ่ / Hankyu W/H ได้ทันที (Ready)"
    },
    {
      staffId: "STF-07",
      fullName: "Mr.Jeerapan Phrasawang",
      nickname: "Ceasar(ซีซ่า)",
      position: "Services Staff",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "jeerapan@hoshizaki.co.th",
      phone: "091-767-2079",
      ext: "-",
      region: "BKK",
      isFieldTech: true,
      isIssuer: true,
      isChecker: false,
      isApprover: false,
      active: true,
      currentLat: 13.7912,
      currentLng: 100.5745,
      currentPlace: "รัชดาภิเษก / ห้วยขวาง (ว่างพร้อมรับงานโซนกลางเมือง)",
      workState: "AVAILABLE",
      etaFinishMin: 0,
      vanStockSummary: "Van Stock พร้อม: PMP-301A, SNS-088, FLT-201A"
    },
    {
      staffId: "STF-08",
      fullName: "Mr.Pawat Warongtheradet",
      nickname: "Prince",
      position: "Services Staff",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "pawat@hoshizaki.co.th",
      phone: "099-508-1908",
      ext: "-",
      region: "BKK",
      isFieldTech: true,
      isIssuer: false,
      isChecker: false,
      isApprover: false,
      active: true,
      currentLat: 13.6682,
      currentLng: 100.6048,
      currentPlace: "บางนา-ตราด กม.4 (ว่างพร้อมรับงานโซนตะวันออก/สมุทรปราการ)",
      workState: "AVAILABLE",
      etaFinishMin: 0,
      vanStockSummary: "Van Stock พร้อม: VAL-220B, FAN-110A, GSK-201W"
    },
    {
      staffId: "OUT-01",
      fullName: "Provincial Outsource Team",
      nickname: "Outsource ต่างจังหวัด",
      position: "Outsource Service Partner",
      department: "Service and Japanese Corporate Department / Outsource Network",
      email: "info@hoshizaki.co.th",
      phone: "02-005-9980-83",
      ext: "-",
      region: "OUTSOURCE",
      isFieldTech: true,
      isIssuer: false,
      isChecker: false,
      isApprover: false,
      active: true,
      currentLat: 12.9236,
      currentLng: 100.8825,
      currentPlace: "เครือข่ายช่าง Outsource ต่างจังหวัด (ประสานงานจากส่วนกลาง กทม.)",
      workState: "AVAILABLE",
      etaFinishMin: 0,
      vanStockSummary: "รับอะไหล่จัดส่งจากส่วนกลาง กทม. (C05934-01 / Spare Parts)"
    }
  ];

  let savedProfile = {};
  try {
    savedProfile = JSON.parse(localStorage.getItem("HTH_V2_COMPANY_PROFILE") || "{}");
  } catch (e) {}

  let savedStaff = null;
  try {
    const raw = JSON.parse(localStorage.getItem("HTH_V2_SERVICE_STAFF") || "null");
    if (Array.isArray(raw) && raw.length > 0) savedStaff = raw;
  } catch (e) {}

  const DEFAULT_VAN_STOCK = [
    { id: "VS-01", techName: "Mr.Surin Sarawong (Rin)", partCode: "PMP-301A", partName: "WATER CIRCULATION PUMP ASSY", qty: 2, minQty: 1 },
    { id: "VS-02", techName: "Mr.Surin Sarawong (Rin)", partCode: "VAL-220B", partName: "WATER INLET SOLENOID VALVE 220V", qty: 2, minQty: 1 },
    { id: "VS-03", techName: "Mr.Surin Sarawong (Rin)", partCode: "FLT-201A", partName: "CONDENSER AIR FILTER MESH", qty: 3, minQty: 1 },
    { id: "VS-04", techName: "Mr.Nirun Sornrat (Pui)", partCode: "1508115", partName: "TYCO THERMAL CIRCUIT BREAKER W28-XQ1A-20", qty: 2, minQty: 1 },
    { id: "VS-05", techName: "Mr.Nirun Sornrat (Pui)", partCode: "PCB-105X", partName: "CONTROLLER BOARD (IM) NEW", qty: 1, minQty: 1 },
    { id: "VS-06", techName: "Mr.Jeerapan Phrasawang (Ceasar(ซีซ่า))", partCode: "SNS-088", partName: "FLOAT SWITCH / WATER LEVEL SENSOR", qty: 2, minQty: 1 },
    { id: "VS-07", techName: "Mr.Pawat Warongtheradet (Prince)", partCode: "FAN-110A", partName: "CONDENSER FAN MOTOR 220V", qty: 1, minQty: 1 },
    { id: "VS-08", techName: "Mr. Surin Tharapai (Beer)", partCode: "GSK-201W", partName: "WATER PAN GASKET & DRAIN SEAL KIT", qty: 2, minQty: 1 }
  ];

  let savedVanStock = null;
  try {
    const rawVs = JSON.parse(localStorage.getItem("HTH_V2_VAN_STOCK") || "null");
    if (Array.isArray(rawVs) && rawVs.length > 0) savedVanStock = rawVs;
  } catch (e) {}

  window.HTH_V2_DEFAULT_VAN_STOCK = DEFAULT_VAN_STOCK;
  window.HTH_V2_DEFAULT_HEAD_OFFICE = DEFAULT_HEAD_OFFICE;
  window.HTH_V2_DEFAULT_SERVICE_STAFF = DEFAULT_SERVICE_STAFF;

  window.HTH_V2_CONFIG = {
    APP_VERSION: "v2.12.0-KPI-PM-SCHEDULER-VAN-STOCK-CHAT-CHECKIN",
    ENV_MODE: localStorage.getItem("HTH_V2_ENV_MODE") || "SANDBOX",
    GAS_URLS: {
      SANDBOX: savedSb,
      LIVE: localStorage.getItem("HTH_V2_GAS_LIVE") || DEFAULT_LIVE
    },
    HEAD_OFFICE: Object.assign({}, DEFAULT_HEAD_OFFICE, savedProfile),
    SERVICE_STAFF: savedStaff || JSON.parse(JSON.stringify(DEFAULT_SERVICE_STAFF)),
    VAN_STOCK: savedVanStock || JSON.parse(JSON.stringify(DEFAULT_VAN_STOCK)),
    COMPANY_CONTACT_BLOCK: [
      "For further inquiries, please contact us at:",
      "- Line Official: @hoshizakithailand",
      "- Tel: 02-005-9980-83",
      "- Email: info@hoshizaki.co.th",
      "Business hours Monday - Friday: 08:30 - 17:30",
      "Or outside of business hours, please leave a message.",
      "Hoshizaki Thailand ขอขอบคุณ"
    ].join("\n"),

    formatTechDisplayLabel(stf) {
      const nick = stf.nickname ? ` (${stf.nickname})` : "";
      return `${stf.fullName}${nick}`;
    },

    getActiveStaff() {
      return (this.SERVICE_STAFF || []).filter(s => s.active !== false);
    },

    getIssuersList() {
      const list = this.getActiveStaff().filter(s => s.isIssuer).map(s => s.fullName);
      return list.length ? list : [
        "Ms.Wanwipha Nakamrod",
        "Mr.Thanakrit Chanmokonpanit",
        "Mr.Noparin Homhoul",
        "Mr.Jeerapan Phrasawang"
      ];
    },

    getServiceDepartmentEmails() {
      const staffEmails = this.getActiveStaff()
        .map(s => String(s.email || "").trim().toLowerCase())
        .filter(e => e && e.includes("@"));
      const all = Array.from(new Set(["wanwipha@hoshizaki.co.th", ...staffEmails, "service@hoshizaki.co.th"]));
      return {
        primaryAdminEmail: "wanwipha@hoshizaki.co.th",
        ccEmails: all.filter(e => e !== "wanwipha@hoshizaki.co.th"),
        allEmails: all
      };
    },

    getCheckersList() {
      const list = this.getActiveStaff().filter(s => s.isChecker).map(s => s.fullName.toUpperCase());
      return list.length ? list : ["MR.THANAKRIT CHANMOKONPANIT", "MR.NOPARIN HOMHOUL"];
    },

    getApproversList() {
      const list = this.getActiveStaff().filter(s => s.isApprover).map(s => s.fullName.toUpperCase());
      return list.length ? list : ["MR.THANAKRIT CHANMOKONPANIT"];
    },

    getFieldTechFleet() {
      return this.getActiveStaff()
        .filter(s => s.isFieldTech)
        .map(s => ({
          staffId: s.staffId,
          techName: this.formatTechDisplayLabel(s),
          shortName: s.nickname || s.fullName.split(" ")[0],
          position: s.position,
          region: s.region || "BKK",
          phone: s.phone || "-",
          email: s.email || "-",
          currentLat: Number(s.currentLat || 13.8685),
          currentLng: Number(s.currentLng || 100.5782),
          currentPlace: s.currentPlace || "สำนักงานใหญ่ ซ.วิภาวดีรังสิต 64",
          workState: s.workState || "AVAILABLE",
          etaFinishMin: Number(s.etaFinishMin || 0),
          vanStockSummary: s.vanStockSummary || "พร้อมเบิกอะไหล่จากส่วนกลาง กทม."
        }));
    },

    ROLES: {
      ADMIN:      { label: "👑 ผู้จัดการ / Services Unit Manager", views: ["hub", "intake", "quotation", "dispatch", "jobreport", "insp_pm", "service", "sales", "warehouse"], pin: "9999" },
      SERVICE:    { label: "🛠️ แผนกบริการส่วนกลาง / Service Admin & Tech", views: ["hub", "intake", "quotation", "dispatch", "jobreport", "insp_pm", "service"], pin: "1111" },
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
