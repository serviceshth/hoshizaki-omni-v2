/**
 * HOSHIZAKI (THAILAND) — V2.4 API, Local JSON & Extensible Workflow Store
 */
window.HTH_API = {
  cache: {
    serials: [],
    catalog: [],
    parts: [],
    dealers: [],
    pos: [],
    pendingSn: [],
    damageHold: []
  },

  store: {
    tickets: [],
    quotations: [],
    dispatchQueue: [],
    jobReports: [],
    inspPmReports: []
  },

  initStore() {
    const hasSaved = localStorage.getItem("HTH_V2_INITIALIZED_V210");
    if (!hasSaved && window.HTH_SAMPLE_SEED) {
      this.store.tickets = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.tickets || []));
      this.store.quotations = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.quotations || []));
      this.store.dispatchQueue = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.dispatchQueue || []));
      this.store.jobReports = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.jobReports || []));
      this.store.inspPmReports = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.inspPmReports || []));
      this.saveStore();
      localStorage.setItem("HTH_V2_INITIALIZED_V210", "1");
    } else {
      this.store.tickets = JSON.parse(localStorage.getItem("HTH_V2_TICKETS") || "[]");
      this.store.quotations = JSON.parse(localStorage.getItem("HTH_V2_QUOTATIONS") || "[]");
      this.store.dispatchQueue = JSON.parse(localStorage.getItem("HTH_V2_DISPATCH_QUEUE") || "[]");
      this.store.jobReports = JSON.parse(localStorage.getItem("HTH_V2_JOB_REPORTS") || "[]");
      this.store.inspPmReports = JSON.parse(localStorage.getItem("HTH_V2_INSP_PM_REPORTS") || "[]");
    }
  },

  saveStore() {
    localStorage.setItem("HTH_V2_TICKETS", JSON.stringify(this.store.tickets));
    localStorage.setItem("HTH_V2_QUOTATIONS", JSON.stringify(this.store.quotations));
    localStorage.setItem("HTH_V2_DISPATCH_QUEUE", JSON.stringify(this.store.dispatchQueue));
    localStorage.setItem("HTH_V2_JOB_REPORTS", JSON.stringify(this.store.jobReports));
    localStorage.setItem("HTH_V2_INSP_PM_REPORTS", JSON.stringify(this.store.inspPmReports));
    if (window.HTH_APP && typeof window.HTH_APP.updateAlertBadges === "function") {
      window.HTH_APP.updateAlertBadges();
    }
  },

  resetToSampleData() {
    if (!window.HTH_SAMPLE_SEED) return;
    this.store.tickets = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.tickets || []));
    this.store.quotations = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.quotations || []));
    this.store.dispatchQueue = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.dispatchQueue || []));
    this.store.jobReports = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.jobReports || []));
    this.store.inspPmReports = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.inspPmReports || []));
    this.saveStore();
    window.HTH_WORKFLOW.renderTicketsTable();
    window.HTH_WORKFLOW.renderQuotationsTable();
    window.HTH_DISPATCH.renderDispatchBoard();
    window.HTH_JOB.renderJobReportsHistory();
    window.HTH_JOB.renderInspPmHistory();
    window.HTH_APP.toast("🔄 รีเซ็ตและโหลดชุดข้อมูลตัวอย่าง 5 เคสครบวงจรเรียบร้อย!");
  },

  exportWorkflowJson() {
    const data = {
      exportedAt: new Date().toISOString(),
      version: window.HTH_V2_CONFIG.APP_VERSION,
      store: this.store
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Hoshizaki_Service_Workflow_Backup_" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    window.HTH_APP.toast("💾 ส่งออกไฟล์สำรอง Workflow JSON เรียบร้อย!");
  },

  getActiveGasUrl() {
    const cfg = window.HTH_V2_CONFIG;
    return cfg.GAS_URLS[cfg.ENV_MODE] || cfg.GAS_URLS.SANDBOX;
  },

  async postGas(payload) {
    const url = this.getActiveGasUrl();
    if (!url) throw new Error("GAS_URL_NOT_SET");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("HTTP_" + res.status);
    return await res.json();
  },

  async loadLocalDatasets() {
    const files = [
      ["serials", "./data/serials_sample_255_with_testcases.json"],
      ["catalog", "./data/catalog_582_models.json"],
      ["parts", "./data/spare_parts_596_noprice.json"],
      ["dealers", "./data/dealers_243_ownership.json"],
      ["pos", "./data/po_tracking_165_lots.json"],
      ["pendingSn", "./data/pending_sn_1355.json"],
      ["damageHold", "./data/damage_hold_616.json"]
    ];
    await Promise.all(files.map(async ([key, path]) => {
      try {
        const r = await fetch(path);
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data)) this.cache[key] = data;
        }
      } catch (e) {}
    }));
  },

  async searchSerial(snInput) {
    const q = String(snInput || "").trim().toUpperCase();
    if (!q) return [];
    try {
      const res = await this.postGas({ action: "SEARCH_SERIAL", serialNumber: q });
      if (res && res.status === "OK" && Array.isArray(res.results) && res.results.length > 0) {
        return res.results;
      }
    } catch (e) {}

    const localMatches = this.cache.serials.filter(r => String(r.Serial_Number || "").trim().toUpperCase() === q);
    return localMatches.map(r => {
      const dmg = this.cache.damageHold
        .filter(d => String(d.Serial_Number || "").trim().toUpperCase() === q)
        .map(d => `[${d.Model}] ${d.Condition_Remark}`);
      return {
        serialNumber: r.Serial_Number,
        model: r.Model,
        dealerName: r.Dealer_Name,
        customerName: r.Customer_Name,
        qtNumber: r.QT_Number || "-",
        poNumber: r.PO_Number || "-",
        installDate: r.Install_Date || "-",
        warrantyEnd: r.Warranty_End || "-",
        status: r.Status || "Active",
        salesperson: r.Salesperson || "-",
        blanketOrder: r.Blanket_Order || "-",
        factoryPo: r.Factory_PO || "-",
        warehouseRemark: r.Warehouse_Remark || "-",
        damageHoldNotes: dmg
      };
    });
  },

  async sendBotAlert(alertText, dispatchRecord) {
    if (navigator.clipboard && alertText) {
      navigator.clipboard.writeText(alertText).catch(() => {});
    }
    let deliveredVia = [];
    // 1. Push via Google Apps Script (triggers both LINE Messaging API & Telegram Bot)
    try {
      const res = await this.postGas({
        action: "SEND_DISPATCH_ALERT",
        alertText: alertText,
        dispatch: dispatchRecord || null
      });
      if (res && res.status === "OK") {
        if (res.pushedLine) deliveredVia.push("LINE OA Group");
        if (res.pushedTelegram) deliveredVia.push("Telegram Bot");
        if (!deliveredVia.length) deliveredVia.push("Google Sheet Sync");
      }
    } catch (e) {}

    // 2. Optional direct Telegram Bot push if configured in Browser Settings
    const directTgToken = localStorage.getItem("HTH_V2_DIRECT_TG_TOKEN") || "";
    const directTgChat = localStorage.getItem("HTH_V2_DIRECT_TG_CHAT") || "";
    if (directTgToken && directTgChat && alertText) {
      try {
        const tgRes = await fetch(`https://api.telegram.org/bot${encodeURIComponent(directTgToken)}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: directTgChat, text: alertText })
        });
        if (tgRes.ok && !deliveredVia.includes("Telegram Bot")) {
          deliveredVia.push("Telegram Direct");
        }
      } catch (e) {}
    }

    return deliveredVia;
  },

  exportSanitizedCsv(filename, headers, rows) {
    const esc = v => '"' + String(v === undefined || v === null ? "" : v).replace(/"/g, '""') + '"';
    const csv = "\uFEFF" + [headers.map(esc).join(",")].concat(rows.map(r => r.map(esc).join(","))).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};
