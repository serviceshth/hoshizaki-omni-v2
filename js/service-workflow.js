/**
 * HOSHIZAKI (THAILAND) — V2.3 Bilingual (TH/EN) Inbound Intake & Quotation Builder (QT-1 & QT-2)
 */
window.HTH_WORKFLOW = {
  qtItems: [],

  init() {
    const today = new Date().toISOString().slice(0, 10);
    if (!document.getElementById("tkId").value) {
      document.getElementById("tkId").value = "TK-" + today.replace(/-/g, "") + "-" + Math.floor(100 + Math.random() * 899);
    }
    if (!document.getElementById("qtNumber").value) {
      this.resetQuotationForm("QT-1");
    }
    this.renderTicketsTable();
    this.renderQuotationsTable();
  },

  // ============================================================================
  // STEP 1: BILINGUAL TH/EN INBOUND INTAKE & DEALER HANDOVER
  // ============================================================================
  async lookupSerialForIntake(preset) {
    const input = document.getElementById("tkSnInput");
    const sn = (preset || input.value).trim().toUpperCase();
    if (!sn) return;
    input.value = sn;

    const results = await window.HTH_API.searchSerial(sn);
    if (!results.length) {
      window.HTH_APP.toast(`ℹ️ ไม่พบ S/N: ${sn} ในฐานข้อมูล / Serial not found (Manual entry allowed)`);
      return;
    }
    const r = results[0];
    document.getElementById("tkModel").value = r.model || "";
    document.getElementById("tkDealer").value = r.dealerName || "";
    if (!document.getElementById("tkCompany").value) {
      document.getElementById("tkCompany").value = r.customerName || "";
    }
    window.HTH_APP.toast(`✅ ดึงข้อมูลเครื่อง / Loaded: ${sn} (${r.model}) | Dealer: ${r.dealerName}`);
  },

  buildDealerHandoverText() {
    const tkId = document.getElementById("tkId").value.trim();
    const sn = document.getElementById("tkSnInput").value.trim() || "-";
    const model = document.getElementById("tkModel").value.trim() || "-";
    const dealer = document.getElementById("tkDealer").value.trim() || "Authorized Dealer / ตัวแทนจำหน่ายผู้ดูแล";
    const contact = document.getElementById("tkContactName").value.trim() || "-";
    const phone = document.getElementById("tkPhone").value.trim() || "-";
    const email = document.getElementById("tkEmail").value.trim() || "-";
    const mapUrl = document.getElementById("tkMapUrl").value.trim() || "-";
    const billing = document.getElementById("tkBillingInfo").value.trim() || "-";
    const symptom = document.getElementById("tkSymptom").value.trim() || "-";

    return [
      `📋 [HOSHIZAKI SERVICE HANDOVER / ใบส่งต่อประสานงานบริการ — ${tkId}]`,
      `เรียน ทีมบริการตัวแทนจำหน่าย / Dear Service Team: ${dealer}`,
      `รบกวนประสานงานติดต่อกลับลูกค้าเพื่อเข้าตรวจสอบและดูแลเครื่อง HOSHIZAKI ดังรายละเอียดครับ / Please contact the customer to arrange on-site inspection/service:`,
      `• S/N & รุ่นเครื่อง / Model: ${sn} | ${model}`,
      `• อาการเบื้องต้น / Reported Symptom: ${symptom}`,
      `• ชื่อผู้ติดต่อ / Contact Name: ${contact}`,
      `• เบอร์ติดต่อ / Phone: ${phone}`,
      `• อีเมล / Email: ${email}`,
      `• พิกัดสถานที่ / Google Maps Location: ${mapUrl}`,
      `• ข้อมูลออกใบเสนอราคา / Billing & Tax Info: ${billing}`,
      `========================================`,
      `📨 ข้อความแจ้งลูกค้า / Customer Support Notice:`,
      `แอดมินรบกวนขอข้อมูลติดต่อกลับ ทางแอดมินจะดำเนินการแจ้งประสานงานทางตัวแทนจำหน่ายติดต่อลูกค้ากลับไปครับ หรือลูกค้าสามารถติดต่อโดยตรงได้อีกช่องทางครับ / Our admin has coordinated with your authorized dealer to contact you shortly, or you may reach us directly via:`,
      window.HTH_V2_CONFIG.COMPANY_CONTACT_BLOCK
    ].join("\n");
  },

  previewAndCopyHandover() {
    const txt = this.buildDealerHandoverText();
    document.getElementById("tkHandoverPreview").value = txt;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(txt).catch(() => {});
    }
    window.HTH_APP.toast("📋 คัดลอกข้อความส่งต่อดีลเลอร์ (TH/EN) เรียบร้อย / Bilingual Handover Copied!");
  },

  async saveInboundTicket(routeOutcome) {
    const tkId = document.getElementById("tkId").value.trim();
    const record = {
      ticketId: tkId,
      createdAt: new Date().toLocaleString("th-TH"),
      channel: document.getElementById("tkChannel").value,
      serviceType: document.getElementById("tkServiceType").value,
      serialNumber: document.getElementById("tkSnInput").value.trim().toUpperCase() || "-",
      model: document.getElementById("tkModel").value.trim().toUpperCase() || "-",
      dealerName: document.getElementById("tkDealer").value.trim() || "-",
      companyName: document.getElementById("tkCompany").value.trim() || "-",
      contactName: document.getElementById("tkContactName").value.trim() || "-",
      phone: document.getElementById("tkPhone").value.trim() || "-",
      email: document.getElementById("tkEmail").value.trim() || "-",
      mapUrl: document.getElementById("tkMapUrl").value.trim() || "-",
      billingInfo: document.getElementById("tkBillingInfo").value.trim() || "-",
      symptom: document.getElementById("tkSymptom").value.trim() || "-",
      triageNote: document.getElementById("tkTriageNote").value.trim() || "-",
      outcome: routeOutcome
    };

    const idx = window.HTH_API.store.tickets.findIndex(x => x.ticketId === tkId);
    if (idx >= 0) window.HTH_API.store.tickets[idx] = record;
    else window.HTH_API.store.tickets.unshift(record);
    window.HTH_API.saveStore();
    this.renderTicketsTable();

    try {
      await window.HTH_API.postGas({ action: "SAVE_WORKFLOW_TICKET", ticket: record });
    } catch (e) {}

    if (routeOutcome === "CLOSED_REMOTE") {
      window.HTH_APP.toast(`✅ ปิดเคส / Closed Remote Triage: ${tkId}`);
    } else if (routeOutcome === "DEALER_HANDOVER") {
      this.previewAndCopyHandover();
      window.HTH_APP.toast(`🤝 ส่งต่อตัวแทนจำหน่าย / Dealer Handover Saved: ${tkId}`);
    } else if (routeOutcome === "TO_QT1") {
      this.openQuotationFromTicket(record);
    } else if (routeOutcome === "TO_JOB_REPORT") {
      window.HTH_JOB.loadFromTicket(record);
    }
  },

  renderTicketsTable() {
    const tbody = document.getElementById("tkHistoryBody");
    if (!tbody) return;
    const list = window.HTH_API.store.tickets;
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="color:var(--muted);text-align:center;">ยังไม่มีรายการรับเรื่อง / No inbound tickets recorded yet</td></tr>`;
      return;
    }
    const badgeMap = {
      CLOSED_REMOTE: `<span class="badge b-green">ปิดเคส / Closed (Remote)</span>`,
      DEALER_HANDOVER: `<span class="badge b-blue">ส่งต่อดีลเลอร์ / Dealer Handover</span>`,
      TO_QT1: `<span class="badge b-amber">ออกใบเสนอราคา / QT-1</span>`,
      TO_JOB_REPORT: `<span class="badge b-purple">เปิดใบงาน / Job Report</span>`
    };
    tbody.innerHTML = list.slice(0, 25).map(t => `
      <tr>
        <td><strong>${t.ticketId}</strong><br/><span style="font-size:10.5px;color:var(--muted);">${t.channel}</span></td>
        <td><strong>${t.serialNumber}</strong><br/><span style="font-size:11px;">${t.model}</span></td>
        <td>${t.contactName} (${t.phone})<br/><span style="font-size:10.5px;color:var(--muted);">${t.dealerName}</span></td>
        <td>${t.serviceType}</td>
        <td>${badgeMap[t.outcome] || t.outcome}</td>
        <td style="display:flex;gap:4px;flex-wrap:wrap;">
          <button class="btn" style="padding:3px 7px;font-size:11px;" onclick="HTH_WORKFLOW.openQuotationFromTicketById('${t.ticketId}')">💰 QT-1</button>
          <button class="btn btn-navy" style="padding:3px 7px;font-size:11px;" onclick="HTH_JOB.loadFromTicketById('${t.ticketId}')">📋 Job</button>
        </td>
      </tr>
    `).join("");
  },

  openQuotationFromTicketById(tkId) {
    const tk = window.HTH_API.store.tickets.find(x => x.ticketId === tkId);
    if (tk) this.openQuotationFromTicket(tk);
  },

  openQuotationFromTicket(tk) {
    window.HTH_APP.switchView("quotation");
    this.resetQuotationForm("QT-1");
    document.getElementById("qtRefDoc").value = tk.ticketId;
    document.getElementById("qtSn").value = tk.serialNumber !== "-" ? tk.serialNumber : "";
    document.getElementById("qtModel").value = tk.model !== "-" ? tk.model : "";
    document.getElementById("qtCustomer").value = tk.companyName !== "-" ? tk.companyName : tk.contactName;
    document.getElementById("qtDealer").value = tk.dealerName !== "-" ? tk.dealerName : "";
    document.getElementById("qtContact").value = `${tk.contactName} | ${tk.phone} | ${tk.email}`;
    document.getElementById("qtBilling").value = tk.billingInfo !== "-" ? tk.billingInfo : "";

    if (tk.serviceType.includes("ตรวจเช็ก") || tk.serviceType.includes("Service Fee")) {
      this.addQtLine("SVC-CHECK-01", "ค่าบริการเข้าตรวจเช็กเครื่องหน้างาน / On-Site Machine Inspection Service Fee", 1, "งาน / Job", 1500, "THB", 0);
    } else if (tk.serviceType.includes("PM")) {
      this.addQtLine("SVC-PM-01", "ค่าบริการบำรุงรักษาและล้างทำความสะอาด / Preventive Maintenance & Cleaning", 1, "ครั้ง / Time", 2500, "THB", 0);
    }
    window.HTH_APP.toast(`💰 สร้างใบเสนอราคารอบที่ 1 (QT-1) จาก ${tk.ticketId} เรียบร้อย`);
  },

  // ============================================================================
  // STEP 2: BILINGUAL TH/EN QUOTATION BUILDER (QT-1 & LINKED QT-2)
  // ============================================================================
  resetQuotationForm(roundType) {
    const today = new Date().toISOString().slice(0, 10);
    const pfx = roundType === "QT-2" ? "QT2-" : "QT1-";
    document.getElementById("qtRound").value = roundType || "QT-1";
    document.getElementById("qtNumber").value = pfx + today.replace(/-/g, "") + "-" + Math.floor(100 + Math.random() * 899);
    document.getElementById("qtDate").value = today;
    document.getElementById("qtRefDoc").value = "";
    document.getElementById("qtSn").value = "";
    document.getElementById("qtModel").value = "";
    document.getElementById("qtDealer").value = "";
    document.getElementById("qtDealerTier").value = "Standard Dealer / End-User (ราคามาตรฐาน)";
    document.getElementById("qtCustomer").value = "";
    document.getElementById("qtContact").value = "";
    document.getElementById("qtBilling").value = "";
    document.getElementById("qtReportNote").value = "";
    document.getElementById("qtStatus").value = "PENDING_MANAGER_APPROVAL";
    document.getElementById("qtManagerName").value = "";
    document.getElementById("qtBillingNoteReq").checked = false;
    document.getElementById("qtBillingNoteNo").value = "";
    document.getElementById("qtPaymentConfirmed").checked = false;
    document.getElementById("qtTaxInvoiceNo").value = "";
    this.qtItems = [];
    this.renderQtLines();
  },

  openQuotationFromJobReport(job) {
    window.HTH_APP.switchView("quotation");
    this.resetQuotationForm("QT-2");
    document.getElementById("qtRefDoc").value = job.jobId;
    document.getElementById("qtSn").value = job.serialNumber || "";
    document.getElementById("qtModel").value = job.model || "";
    document.getElementById("qtDealer").value = job.dealerName || "";
    document.getElementById("qtCustomer").value = job.customerName || "";
    document.getElementById("qtContact").value = `${job.contactName || "-"} | ${job.phone || "-"}`;
    document.getElementById("qtBilling").value = job.billingInfo || "";
    document.getElementById("qtReportNote").value =
      `อ้างอิง / Ref. Job Report: ${job.jobId} (${job.jobDate}) | อาการ / Symptom: "${job.symptom}" | ผลตรวจเช็ก / Findings: "${job.detectedCause}" | งานเพิ่มเติม / Additional Scope: ${job.followUpScope || "เปลี่ยนอะไหล่ตามรายการ / Spare parts replacement as listed"}`;

    if (Array.isArray(job.parts) && job.parts.length > 0) {
      job.parts.forEach(p => {
        this.addQtLine(p.code, p.name, p.qty || 1, "ชิ้น / Pcs", 0, "%", 0);
      });
    } else {
      this.addQtLine("PART-001", "รายการอะไหล่ที่ต้องเปลี่ยน / Spare Parts Replacement Item", 1, "ชิ้น / Pcs", 0, "%", 0);
    }
    window.HTH_APP.toast(`🔗 เชื่อมข้อมูลจาก Job Report (${job.jobId}) สร้างใบเสนอราคารอบที่ 2 (QT-2) แล้ว`);
  },

  searchPartsForQt() {
    const kw = document.getElementById("qtPartSearchInput").value.trim().toUpperCase();
    const list = window.HTH_API.cache.parts || [];
    const matches = list.filter(p =>
      !kw || `${p.Part_Code} ${p.Part_Prefix} ${p.Part_Name_TH}`.toUpperCase().includes(kw)
    ).slice(0, 8);

    const box = document.getElementById("qtPartQuickResults");
    if (!kw) {
      box.innerHTML = "";
      return;
    }
    if (!matches.length) {
      box.innerHTML = `<span style="font-size:11px;color:var(--muted);">ไม่พบรหัสอะไหล่ / Part not found (Click "+ เพิ่มรายการ / Add Line")</span>`;
      return;
    }
    box.innerHTML = matches.map(p => `
      <button class="btn" style="padding:3px 8px;font-size:11px;margin:2px;" onclick="HTH_WORKFLOW.addQtLine('${p.Part_Code}','${String(p.Part_Name_TH).replace(/'/g, "")}',1,'ชิ้น / Pcs',0,'%',0)">
        + [${p.Part_Code}] ${p.Part_Name_TH}
      </button>
    `).join("");
  },

  addQtLine(code, desc, qty, unit, unitPrice, discType, discVal) {
    this.qtItems.push({
      code: code || "",
      desc: desc || "",
      qty: Number(qty || 1),
      unit: unit || "รายการ / Item",
      unitPrice: Number(unitPrice || 0),
      discType: discType || "%",
      discVal: Number(discVal || 0)
    });
    this.renderQtLines();
  },

  addPresetWorkLine(presetType) {
    if (presetType === "HOTWORK") {
      this.addQtLine("SVC-HOTWORK", "งานระบบทำความเย็นและงานเชื่อมท่อทองแดง / Refrigeration System & Hotwork Service", 1, "งาน / Job", 3500, "%", 0);
    } else if (presetType === "BIGCLEAN") {
      this.addQtLine("SVC-BIGCLEAN", "งานล้างทำความสะอาดใหญ่และฆ่าเชื้อระบบทำน้ำแข็ง / Big Cleaning & Sanitization Service", 1, "เครื่อง / Unit", 2800, "%", 0);
    } else if (presetType === "CHECKFEE") {
      this.addQtLine("SVC-CHECK-01", "ค่าบริการตรวจเช็กเครื่องนอกสถานที่ / On-Site Machine Inspection Service Fee", 1, "ครั้ง / Time", 1500, "%", 0);
    } else {
      this.addQtLine("", "", 1, "ชิ้น / Pcs", 0, "%", 0);
    }
  },

  removeQtLine(idx) {
    this.qtItems.splice(idx, 1);
    this.renderQtLines();
  },

  updateQtLine(idx, field, val) {
    if (!this.qtItems[idx]) return;
    if (field === "qty" || field === "unitPrice" || field === "discVal") {
      this.qtItems[idx][field] = Number(val || 0);
    } else {
      this.qtItems[idx][field] = val;
    }
    this.recalcQtTotals();
  },

  calcLineNet(item) {
    const gross = item.qty * item.unitPrice;
    const discAmt = item.discType === "%"
      ? gross * (Math.min(100, Math.max(0, item.discVal)) / 100)
      : Math.min(gross, Math.max(0, item.discVal));
    return { gross, discAmt, net: Math.max(0, gross - discAmt) };
  },

  renderQtLines() {
    const tbody = document.getElementById("qtLinesBody");
    if (!tbody) return;
    if (!this.qtItems.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="color:var(--muted);text-align:center;">ยังไม่มีรายการ / No line items yet (Search parts or click preset buttons above)</td></tr>`;
      this.recalcQtTotals();
      return;
    }
    tbody.innerHTML = this.qtItems.map((it, idx) => {
      const { net } = this.calcLineNet(it);
      return `
        <tr>
          <td style="text-align:center;font-weight:700;">${idx + 1}</td>
          <td><input type="text" value="${it.code}" placeholder="Code" style="width:110px;" onchange="HTH_WORKFLOW.updateQtLine(${idx},'code',this.value)" /></td>
          <td><input type="text" value="${it.desc}" placeholder="รายละเอียด TH / Description EN..." style="min-width:210px;" onchange="HTH_WORKFLOW.updateQtLine(${idx},'desc',this.value)" /></td>
          <td><input type="number" min="1" value="${it.qty}" style="width:60px;" oninput="HTH_WORKFLOW.updateQtLine(${idx},'qty',this.value)" /></td>
          <td><input type="number" min="0" step="10" value="${it.unitPrice}" style="width:95px;text-align:right;" oninput="HTH_WORKFLOW.updateQtLine(${idx},'unitPrice',this.value)" /></td>
          <td>
            <div style="display:flex;gap:3px;align-items:center;">
              <input type="number" min="0" step="1" value="${it.discVal}" style="width:65px;text-align:right;" oninput="HTH_WORKFLOW.updateQtLine(${idx},'discVal',this.value)" />
              <select style="width:58px;padding:5px 4px;" onchange="HTH_WORKFLOW.updateQtLine(${idx},'discType',this.value)">
                <option value="%" ${it.discType === "%" ? "selected" : ""}>%</option>
                <option value="THB" ${it.discType === "THB" ? "selected" : ""}>฿</option>
              </select>
            </div>
          </td>
          <td style="text-align:right;font-weight:700;" id="qtLineNet_${idx}">${net.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td><button class="btn" style="padding:3px 7px;" onclick="HTH_WORKFLOW.removeQtLine(${idx})">✕</button></td>
        </tr>
      `;
    }).join("");
    this.recalcQtTotals();
  },

  recalcQtTotals() {
    let grossSum = 0, discSum = 0, netSum = 0;
    this.qtItems.forEach((it, idx) => {
      const c = this.calcLineNet(it);
      grossSum += c.gross;
      discSum += c.discAmt;
      netSum += c.net;
      const cell = document.getElementById("qtLineNet_" + idx);
      if (cell) cell.textContent = c.net.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    });
    const vat = netSum * 0.07;
    const grand = netSum + vat;
    const fmt = n => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ฿";
    document.getElementById("qtGrossSum").textContent = fmt(grossSum);
    document.getElementById("qtDiscSum").textContent = "-" + fmt(discSum);
    document.getElementById("qtBeforeVat").textContent = fmt(netSum);
    document.getElementById("qtVatAmt").textContent = fmt(vat);
    document.getElementById("qtGrandTotal").textContent = fmt(grand);
    return { grossSum, discSum, netSum, vat, grand };
  },

  approveQuotationByManager() {
    if (window.HTH_APP.activeRole !== "ADMIN") {
      window.HTH_APP.openModal("roleModal");
      window.HTH_APP.toast("🔐 เฉพาะ Service Manager (PIN: 9999) เท่านั้น / Service Manager PIN required");
      return;
    }
    document.getElementById("qtStatus").value = "APPROVED_BY_MANAGER";
    if (!document.getElementById("qtManagerName").value) {
      document.getElementById("qtManagerName").value = "Service Manager — HOSHIZAKI (THAILAND)";
    }
    this.saveQuotation();
    window.HTH_APP.toast("✅ Service Manager อนุมัติใบเสนอราคาแล้ว / Approved by Service Manager!");
  },

  async saveQuotation() {
    const qtNo = document.getElementById("qtNumber").value.trim();
    const totals = this.recalcQtTotals();
    const record = {
      qtNumber: qtNo,
      qtRound: document.getElementById("qtRound").value,
      qtDate: document.getElementById("qtDate").value,
      refDoc: document.getElementById("qtRefDoc").value.trim() || "-",
      serialNumber: document.getElementById("qtSn").value.trim().toUpperCase() || "-",
      model: document.getElementById("qtModel").value.trim().toUpperCase() || "-",
      dealerName: document.getElementById("qtDealer").value.trim() || "-",
      dealerTier: document.getElementById("qtDealerTier").value,
      customerName: document.getElementById("qtCustomer").value.trim() || "-",
      contactInfo: document.getElementById("qtContact").value.trim() || "-",
      billingInfo: document.getElementById("qtBilling").value.trim() || "-",
      reportNote: document.getElementById("qtReportNote").value.trim() || "-",
      status: document.getElementById("qtStatus").value,
      managerName: document.getElementById("qtManagerName").value.trim() || "-",
      billingNoteReq: document.getElementById("qtBillingNoteReq").checked,
      billingNoteNo: document.getElementById("qtBillingNoteNo").value.trim() || "-",
      paymentConfirmed: document.getElementById("qtPaymentConfirmed").checked,
      taxInvoiceNo: document.getElementById("qtTaxInvoiceNo").value.trim() || "-",
      items: JSON.parse(JSON.stringify(this.qtItems)),
      totals: totals
    };

    const idx = window.HTH_API.store.quotations.findIndex(x => x.qtNumber === qtNo);
    if (idx >= 0) window.HTH_API.store.quotations[idx] = record;
    else window.HTH_API.store.quotations.unshift(record);
    window.HTH_API.saveStore();
    this.renderQuotationsTable();

    try {
      await window.HTH_API.postGas({ action: "SAVE_QUOTATION", quotation: record });
    } catch (e) {}

    window.HTH_APP.toast(`✅ บันทึกใบเสนอราคา / Saved Quotation ${qtNo} (${record.qtRound})!`);
  },

  loadQuotationByNo(qtNo) {
    const q = window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo);
    if (!q) return;
    document.getElementById("qtRound").value = q.qtRound;
    document.getElementById("qtNumber").value = q.qtNumber;
    document.getElementById("qtDate").value = q.qtDate;
    document.getElementById("qtRefDoc").value = q.refDoc !== "-" ? q.refDoc : "";
    document.getElementById("qtSn").value = q.serialNumber !== "-" ? q.serialNumber : "";
    document.getElementById("qtModel").value = q.model !== "-" ? q.model : "";
    document.getElementById("qtDealer").value = q.dealerName !== "-" ? q.dealerName : "";
    document.getElementById("qtDealerTier").value = q.dealerTier || "Standard Dealer / End-User (ราคามาตรฐาน)";
    document.getElementById("qtCustomer").value = q.customerName !== "-" ? q.customerName : "";
    document.getElementById("qtContact").value = q.contactInfo !== "-" ? q.contactInfo : "";
    document.getElementById("qtBilling").value = q.billingInfo !== "-" ? q.billingInfo : "";
    document.getElementById("qtReportNote").value = q.reportNote !== "-" ? q.reportNote : "";
    document.getElementById("qtStatus").value = q.status;
    document.getElementById("qtManagerName").value = q.managerName !== "-" ? q.managerName : "";
    document.getElementById("qtBillingNoteReq").checked = Boolean(q.billingNoteReq);
    document.getElementById("qtBillingNoteNo").value = q.billingNoteNo !== "-" ? q.billingNoteNo : "";
    document.getElementById("qtPaymentConfirmed").checked = Boolean(q.paymentConfirmed);
    document.getElementById("qtTaxInvoiceNo").value = q.taxInvoiceNo !== "-" ? q.taxInvoiceNo : "";
    this.qtItems = JSON.parse(JSON.stringify(q.items || []));
    this.renderQtLines();
    window.HTH_APP.toast(`📂 โหลดใบเสนอราคา / Loaded ${qtNo}`);
  },

  renderQuotationsTable() {
    const tbody = document.getElementById("qtHistoryBody");
    if (!tbody) return;
    const list = window.HTH_API.store.quotations;
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="color:var(--muted);text-align:center;">ยังไม่มีประวัติใบเสนอราคา / No quotations recorded yet</td></tr>`;
      return;
    }
    tbody.innerHTML = list.slice(0, 25).map(q => {
      const acctBadges = [];
      if (q.billingNoteReq) acctBadges.push(`<span class="badge b-amber">วางบิล / Billing: ${q.billingNoteNo}</span>`);
      if (q.paymentConfirmed) acctBadges.push(`<span class="badge b-green">ชำระแล้ว / Paid • Tax INV: ${q.taxInvoiceNo}</span>`);
      if (!acctBadges.length) acctBadges.push(`<span class="badge b-gray">รอชำระเงิน / Pending Payment</span>`);
      return `
        <tr>
          <td><strong>${q.qtNumber}</strong> <span class="badge ${q.qtRound === "QT-2" ? "b-purple" : "b-blue"}">${q.qtRound}</span><br/><span style="font-size:10.5px;color:var(--muted);">Ref: ${q.refDoc}</span></td>
          <td><strong>${q.serialNumber}</strong> (${q.model})<br/><span style="font-size:11px;">${q.customerName}</span></td>
          <td style="text-align:right;font-weight:700;">${Number(q.totals?.grand || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} ฿</td>
          <td><span class="badge ${q.status === "APPROVED_BY_MANAGER" ? "b-green" : "b-amber"}">${q.status}</span></td>
          <td>${acctBadges.join(" ")}</td>
          <td style="display:flex;gap:4px;flex-wrap:wrap;">
            <button class="btn" style="padding:3px 7px;font-size:11px;" onclick="HTH_WORKFLOW.loadQuotationByNo('${q.qtNumber}')">✏️ Edit / Acct</button>
            <button class="btn btn-navy" style="padding:3px 7px;font-size:11px;" onclick="HTH_JOB.dispatchFromQuotation('${q.qtNumber}')">🚐 Dispatch</button>
          </td>
        </tr>
      `;
    }).join("");
  },

  printQuotationA4() {
    const qtNo = document.getElementById("qtNumber").value;
    const qtRound = document.getElementById("qtRound").value;
    const qtDate = document.getElementById("qtDate").value;
    const refDoc = document.getElementById("qtRefDoc").value || "-";
    const sn = document.getElementById("qtSn").value || "-";
    const model = document.getElementById("qtModel").value || "-";
    const dealer = document.getElementById("qtDealer").value || "-";
    const tier = document.getElementById("qtDealerTier").value || "-";
    const cust = document.getElementById("qtCustomer").value || "-";
    const contact = document.getElementById("qtContact").value || "-";
    const billing = document.getElementById("qtBilling").value || "-";
    const reportNote = document.getElementById("qtReportNote").value || "-";
    const mgr = document.getElementById("qtManagerName").value || "(รออนุมัติ / Pending Approval)";
    const totals = this.recalcQtTotals();
    const fmt = n => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const rowsHtml = this.qtItems.map((it, idx) => {
      const c = this.calcLineNet(it);
      const discLabel = it.discVal > 0 ? (it.discType === "%" ? `${it.discVal}%` : `${fmt(it.discVal)} ฿`) : "-";
      return `
        <tr>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;">${it.code}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;">${it.desc}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${it.qty} ${it.unit}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:right;">${fmt(it.unitPrice)}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:right;">${discLabel}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:right;font-weight:bold;">${fmt(c.net)}</td>
        </tr>
      `;
    }).join("");

    const area = document.getElementById("a4PrintArea");
    area.style.display = "block";
    area.innerHTML = `
      <div style="border:2px solid #1B365D;padding:18px;font-family:Tahoma,sans-serif;color:#0f172a;">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1B365D;padding-bottom:8px;margin-bottom:10px;">
          <div>
            <h2 style="margin:0;color:#1B365D;font-size:15.5px;">บริษัท โฮชิซากิ (ประเทศไทย) จำกัด / HOSHIZAKI (THAILAND) LIMITED</h2>
            <div style="font-size:11.5px;color:#475569;">ใบเสนอราคาบริการและอะไหล่ / SERVICE &amp; SPARE PARTS QUOTATION (${qtRound})</div>
          </div>
          <div style="text-align:right;font-size:11px;">
            <div><strong>เลขที่ / QT No.:</strong> ${qtNo}</div>
            <div><strong>วันที่ / Date:</strong> ${qtDate}</div>
            <div><strong>อ้างอิง / Ref. Doc:</strong> ${refDoc}</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:10px;">
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;width:22%;"><strong>ลูกค้า / Customer:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;width:28%;">${cust}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;width:22%;"><strong>เครื่อง / S/N &amp; Model:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;width:28%;">${sn} (${model})</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ตัวแทนจำหน่าย / Dealer:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${dealer}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ผู้ติดต่อ / Contact:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${contact}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ที่อยู่ออกบิล / Billing Info:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${billing}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>เกณฑ์ราคา / Pricing Tier:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${tier}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>รายละเอียดรายงาน / Scope:</strong></td><td colspan="3" style="border:1px solid #cbd5e1;padding:5px;">${reportNote}</td></tr>
        </table>
        <table style="width:100%;border-collapse:collapse;font-size:10.5px;margin-bottom:10px;">
          <thead>
            <tr style="background:#1B365D;color:#fff;">
              <th style="border:1px solid #cbd5e1;padding:5px;width:6%;">#</th>
              <th style="border:1px solid #cbd5e1;padding:5px;width:15%;">รหัสสินค้า<br/>Part / Code</th>
              <th style="border:1px solid #cbd5e1;padding:5px;">รายการอะไหล่และงานบริการ<br/>Description</th>
              <th style="border:1px solid #cbd5e1;padding:5px;width:11%;">จำนวน<br/>Qty</th>
              <th style="border:1px solid #cbd5e1;padding:5px;width:12%;text-align:right;">ราคา/หน่วย<br/>Unit Price</th>
              <th style="border:1px solid #cbd5e1;padding:5px;width:10%;text-align:right;">ส่วนลด<br/>Discount</th>
              <th style="border:1px solid #cbd5e1;padding:5px;width:14%;text-align:right;">จำนวนเงิน (฿)<br/>Net Amount</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div style="display:flex;justify-content:flex-end;margin-bottom:14px;">
          <table style="width:320px;border-collapse:collapse;font-size:11px;">
            <tr><td style="padding:4px;border:1px solid #cbd5e1;background:#f8fafc;">รวมเป็นเงินก่อนส่วนลด / Gross Subtotal:</td><td style="padding:4px;border:1px solid #cbd5e1;text-align:right;">${fmt(totals.grossSum)} ฿</td></tr>
            <tr><td style="padding:4px;border:1px solid #cbd5e1;background:#f8fafc;">หักส่วนลดรวม / Total Discount:</td><td style="padding:4px;border:1px solid #cbd5e1;text-align:right;color:#dc2626;">-${fmt(totals.discSum)} ฿</td></tr>
            <tr><td style="padding:4px;border:1px solid #cbd5e1;background:#f8fafc;">ยอดก่อนภาษีมูลค่าเพิ่ม / Net Before VAT:</td><td style="padding:4px;border:1px solid #cbd5e1;text-align:right;">${fmt(totals.netSum)} ฿</td></tr>
            <tr><td style="padding:4px;border:1px solid #cbd5e1;background:#f8fafc;">ภาษีมูลค่าเพิ่ม 7% / VAT 7%:</td><td style="padding:4px;border:1px solid #cbd5e1;text-align:right;">${fmt(totals.vat)} ฿</td></tr>
            <tr style="background:#eff6ff;font-weight:bold;"><td style="padding:5px;border:1px solid #1B365D;">ยอดสุทธิรวมทั้งสิ้น / Grand Total (THB):</td><td style="padding:5px;border:1px solid #1B365D;text-align:right;color:#1B365D;">${fmt(totals.grand)} ฿</td></tr>
          </table>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;text-align:center;font-size:10.5px;margin-top:20px;">
          <div><div style="height:40px;border-bottom:1px solid #94a3b8;"></div>ผู้เสนอราคา / Proposed By<br/>(Service Admin)</div>
          <div><div style="height:40px;border-bottom:1px solid #94a3b8;padding-top:16px;font-weight:bold;color:#15803d;">${mgr}</div>ผู้อนุมัติ / Approved By<br/>(Service Manager)</div>
          <div><div style="height:40px;border-bottom:1px solid #94a3b8;"></div>ผู้อนุมัติสั่งซื้อ / Accepted By<br/>(Customer / Authorized Dealer)</div>
        </div>
      </div>
    `;
    window.print();
    setTimeout(() => { area.style.display = "none"; }, 500);
  }
};
