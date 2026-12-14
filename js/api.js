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
    inspPmReports: [],
    auditLogs: []
  },

  initStore() {
    const hasSaved = localStorage.getItem("HTH_V2_INITIALIZED_V212");
    if (!hasSaved && window.HTH_SAMPLE_SEED) {
      this.store.tickets = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.tickets || []));
      this.store.quotations = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.quotations || []));
      this.store.dispatchQueue = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.dispatchQueue || []));
      this.store.jobReports = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.jobReports || []));
      this.store.inspPmReports = JSON.parse(JSON.stringify(window.HTH_SAMPLE_SEED.inspPmReports || []));
      this.saveStore();
      localStorage.setItem("HTH_V2_INITIALIZED_V212", "1");
    } else {
      this.store.tickets = JSON.parse(localStorage.getItem("HTH_V2_TICKETS") || "[]");
      this.store.quotations = JSON.parse(localStorage.getItem("HTH_V2_QUOTATIONS") || "[]");
      this.store.dispatchQueue = JSON.parse(localStorage.getItem("HTH_V2_DISPATCH_QUEUE") || "[]");
      this.store.jobReports = JSON.parse(localStorage.getItem("HTH_V2_JOB_REPORTS") || "[]");
      this.store.inspPmReports = JSON.parse(localStorage.getItem("HTH_V2_INSP_PM_REPORTS") || "[]");
      this.store.auditLogs = JSON.parse(localStorage.getItem("HTH_V2_AUDIT_LOGS") || "[]");
    }
    if (!this.store.auditLogs || !this.store.auditLogs.length) {
      this.store.auditLogs = [
        {
          timestamp: new Date().toLocaleString("th-TH"),
          docType: "QUOTATION_APPROVED",
          docId: "HTH-QT2-2612206",
          actor: "Ms.Wanwipha Nakamrod -> Mr.Thanakrit Chanmokonpanit",
          customer: "NT ICEPRO CO., LTD. (B-301SA / R01962A)",
          summary: "อนุมัติใบเสนอราคารอบ 2 และส่งสำเนา PDF เข้าเมล์ wanwipha@hoshizaki.co.th (CC แผนก Service)"
        },
        {
          timestamp: new Date().toLocaleString("th-TH"),
          docType: "JOB_REPORT_SAVED",
          docId: "JOB-20261209-201",
          actor: "Mr.Surin Sarawong (Rin)",
          customer: "ร้านชาบูโอซาก้า สาขาสยาม (B-301SA / R01962A)",
          summary: "บันทึกใบงานช่างพร้อมรายการอะไหล่ PMP-301A, VAL-220B ส่งต่อ K.Wanwipha ออก QT-2"
        }
      ];
      localStorage.setItem("HTH_V2_AUDIT_LOGS", JSON.stringify(this.store.auditLogs));
    }
  },

  saveStore() {
    localStorage.setItem("HTH_V2_TICKETS", JSON.stringify(this.store.tickets));
    localStorage.setItem("HTH_V2_QUOTATIONS", JSON.stringify(this.store.quotations));
    localStorage.setItem("HTH_V2_DISPATCH_QUEUE", JSON.stringify(this.store.dispatchQueue));
    localStorage.setItem("HTH_V2_JOB_REPORTS", JSON.stringify(this.store.jobReports));
    localStorage.setItem("HTH_V2_INSP_PM_REPORTS", JSON.stringify(this.store.inspPmReports));
    localStorage.setItem("HTH_V2_AUDIT_LOGS", JSON.stringify(this.store.auditLogs || []));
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

  smartSearchParts(rawQuery, prefixFilter) {
    const list = this.cache.parts || [];
    const pfx = String(prefixFilter || "").trim().toUpperCase();
    const raw = String(rawQuery || "").trim().toUpperCase();

    // Split by spaces, commas, semicolons, pipes (e.g. "comp, rt-1" or "cont im" or "rt-1 comp")
    const tokens = raw.split(/[\s,;|]+/).map(t => t.trim()).filter(Boolean);

    // Engineering abbreviation & synonym expansion (supports 3-4 char prefixes)
    const expandToken = (tok) => {
      const clean = tok.replace(/[^A-Z0-9\-\/]/g, "");
      const out = new Set([tok]);
      if (clean && clean !== tok) out.add(clean);

      const aliases = [
        { keys: ["COMP", "CMP", "คอม"], add: ["CMP", "COMPRESSOR"] },
        { keys: ["CONT", "CTRL", "PCB", "บอร์ด", "แผง"], add: ["PCB", "CONTROLLER", "CONTROL"] },
        { keys: ["PUMP", "PMP", "ปั๊ม", "ปั้ม"], add: ["PMP", "PUMP"] },
        { keys: ["VALV", "VAL", "SOL", "วาล์ว"], add: ["VAL", "VALVE", "SOLENOID"] },
        { keys: ["FAN", "BLAD", "พัดลม", "ใบพัด"], add: ["FAN", "BLADE", "MOTOR"] },
        { keys: ["MOTO", "MTR", "มอเตอร์"], add: ["MTR", "MOTOR"] },
        { keys: ["SENS", "SNS", "THER", "FLOA", "เซนเซอร์", "ลูกลอย"], add: ["SNS", "SENSOR", "THERM", "FLOAT", "SWITCH"] },
        { keys: ["FILT", "FLT", "กรอง", "ฟิลเตอร์"], add: ["FLT", "FILTER"] },
        { keys: ["DRAI", "DRN", "HOSE", "PIPE", "น้ำทิ้ง", "ท่อ"], add: ["DRN", "DRAIN", "HOSE", "PIPE"] },
        { keys: ["GASK", "GSK", "SEAL", "PACK", "ยาง", "ซีล"], add: ["GSK", "GASKET", "SEAL", "PACKING"] }
      ];

      aliases.forEach(group => {
        if (group.keys.some(k => tok.startsWith(k) || k.startsWith(tok) && tok.length >= 3)) {
          group.add.forEach(a => out.add(a));
        }
      });
      return Array.from(out);
    };

    return list.filter(p => {
      const partPfx = String(p.Part_Prefix || "").trim().toUpperCase();
      if (pfx && partPfx !== pfx) return false;
      if (!tokens.length) return true;

      const haystack = `${p.Part_Code || ""} ${partPfx} ${p.Model_Fit || ""} ${p.Part_Name_TH || ""} ${p.Part_Name_EN || ""}`.toUpperCase();
      const words = haystack.split(/[\s,;\-\/\(\)\[\]:_]+/).filter(Boolean);

      // Every token (in any order) must match either via substring, 3-4 char word prefix, or synonym alias
      return tokens.every(tok => {
        const variants = expandToken(tok);
        return variants.some(v => {
          if (haystack.includes(v)) return true;
          if (v.length >= 3) {
            return words.some(w => w.startsWith(v));
          }
          return false;
        });
      });
    });
  },

  async notifyAndArchiveServiceDoc(docType, docRecord, eventSummary) {
    const mailCfg = window.HTH_V2_CONFIG.getServiceDepartmentEmails
      ? window.HTH_V2_CONFIG.getServiceDepartmentEmails()
      : { primaryAdminEmail: "wanwipha@hoshizaki.co.th", ccEmails: ["service@hoshizaki.co.th"] };

    const docId = (docRecord && (docRecord.qtNumber || docRecord.jobId || docRecord.docId)) || "DOC-LOG";
    const actor = (docRecord && (docRecord.issueByName || docRecord.technician)) || "Service Staff";
    const customer = (docRecord && docRecord.customerName) || "-";
    this.store.auditLogs = this.store.auditLogs || [];
    this.store.auditLogs.unshift({
      timestamp: new Date().toLocaleString("th-TH"),
      docType: docType,
      docId: docId,
      actor: actor,
      customer: customer,
      summary: eventSummary || docType
    });
    this.saveStore();
    if (window.HTH_APP && typeof window.HTH_APP.renderExecutiveKpiAndAudit === "function") {
      window.HTH_APP.renderExecutiveKpiAndAudit();
    }

    try {
      const res = await this.postGas({
        action: "NOTIFY_AND_ARCHIVE_DOC",
        docType: docType,
        eventSummary: eventSummary || "",
        primaryEmail: mailCfg.primaryAdminEmail,
        ccEmails: mailCfg.ccEmails,
        headOffice: window.HTH_V2_CONFIG.HEAD_OFFICE,
        record: docRecord
      });
      return res;
    } catch (e) {
      return { status: "LOCAL_QUEUED", primaryEmail: mailCfg.primaryAdminEmail, ccEmails: mailCfg.ccEmails };
    }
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
