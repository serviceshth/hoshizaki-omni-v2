/**
 * HOSHIZAKI (THAILAND) — V2.2 API, Local JSON & Cross-Module Store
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
    tickets: JSON.parse(localStorage.getItem("HTH_V2_TICKETS") || "[]"),
    quotations: JSON.parse(localStorage.getItem("HTH_V2_QUOTATIONS") || "[]"),
    jobReports: JSON.parse(localStorage.getItem("HTH_V2_JOB_REPORTS") || "[]"),
    inspPmReports: JSON.parse(localStorage.getItem("HTH_V2_INSP_PM_REPORTS") || "[]")
  },

  saveStore() {
    localStorage.setItem("HTH_V2_TICKETS", JSON.stringify(this.store.tickets));
    localStorage.setItem("HTH_V2_QUOTATIONS", JSON.stringify(this.store.quotations));
    localStorage.setItem("HTH_V2_JOB_REPORTS", JSON.stringify(this.store.jobReports));
    localStorage.setItem("HTH_V2_INSP_PM_REPORTS", JSON.stringify(this.store.inspPmReports));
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
