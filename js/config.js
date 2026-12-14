/**
 * HOSHIZAKI (THAILAND) — V2.2 End-to-End Service Workflow Configuration
 * Switch ENV_MODE between "SANDBOX" and "LIVE" in one place.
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
    APP_VERSION: "v2.2.0-SERVICE-WORKFLOW",
    ENV_MODE: localStorage.getItem("HTH_V2_ENV_MODE") || "SANDBOX",
    GAS_URLS: {
      SANDBOX: savedSb,
      LIVE: localStorage.getItem("HTH_V2_GAS_LIVE") || DEFAULT_LIVE
    },
    COMPANY_CONTACT_BLOCK: [
      "For further inquiries, please contact us at:",
      "- Line Official: @hoshizakithailand",
      "- Tel: 020059980",
      "- Email: info@hoshizaki.co.th",
      "Business hours Monday - Friday: 08:30 - 17:30",
      "Or outside of business hours, please leave a message.",
      "Hoshizaki Thailand ขอขอบคุณ"
    ].join("\n"),
    ROLES: {
      ADMIN:      { label: "👑 Executive / Service Manager", views: ["hub", "intake", "quotation", "jobreport", "insp_pm", "service", "sales", "warehouse"], pin: "9999" },
      SERVICE:    { label: "🛠️ Service Admin & Technician", views: ["hub", "intake", "quotation", "jobreport", "insp_pm", "service"], pin: "1111" },
      ACCOUNTING: { label: "🧾 Accounting (วางบิล/ใบกำกับภาษี)", views: ["hub", "quotation", "service"], pin: "4444" },
      SALES:      { label: "💼 Sales & Marketing", views: ["hub", "service", "sales"], pin: "2222" },
      WAREHOUSE:  { label: "📦 Warehouse & GIT", views: ["hub", "warehouse", "service"], pin: "3333" }
    },
    TELEMETRY_SPECS: {
      "IM":  { label: "Cube Ice Maker (IM Series)", highPsi: [135, 265], lowPsi: [12, 42], volt: [198, 242], maxCycleMin: 30 },
      "KM":  { label: "Crescent Ice Maker (KM Series)", highPsi: [140, 275], lowPsi: [15, 45], volt: [198, 242], maxCycleMin: 32 },
      "FM":  { label: "Flake / Nugget Ice (FM/DCM)", highPsi: [130, 250], lowPsi: [14, 38], volt: [198, 242], maxCycleMin: 25 },
      "HR":  { label: "Refrigerator / Freezer (HR/HF/RT/FT)", highPsi: [120, 230], lowPsi: [5, 28], volt: [198, 242], maxCycleMin: 40 }
    }
  };
})();
