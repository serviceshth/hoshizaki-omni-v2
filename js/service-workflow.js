/**
 * HOSHIZAKI (THAILAND) — V2.4 Official Quotation Layout, Blinking Manager Approval & Tech Queue Link
 */
window.HTH_WORKFLOW = {
  qtItems: [],

  init() {
    const today = new Date().toISOString().slice(0, 10);
    if (!document.getElementById("tkId").value) {
      document.getElementById("tkId").value = "TK-" + today.replace(/-/g, "") + "-" + Math.floor(100 + Math.random() * 899);
    }

    if (window.HTH_OFFICIAL_ASSETS) {
      if (!localStorage.getItem("HTH_SAVED_SIG_ISSUER")) localStorage.setItem("HTH_SAVED_SIG_ISSUER", window.HTH_OFFICIAL_ASSETS.SIG_WANWIPHA);
      if (!localStorage.getItem("HTH_SAVED_SIG_CHECKER")) localStorage.setItem("HTH_SAVED_SIG_CHECKER", window.HTH_OFFICIAL_ASSETS.SIG_THANAKRIT);
      if (!localStorage.getItem("HTH_SAVED_SIG_MANAGER")) localStorage.setItem("HTH_SAVED_SIG_MANAGER", window.HTH_OFFICIAL_ASSETS.SIG_THANAKRIT);
    }

    // Initialize 3 official signature canvases (Issue By, Checked By, Approved By Manager)
    this.initSignatureCanvas("qtIssueCanvas");
    this.initSignatureCanvas("qtCheckCanvas");
    this.initSignatureCanvas("qtMgrCanvas");

    // Load the first official sample quotation (HTH-BKK-2608121) or reset clean
    if (window.HTH_API.store.quotations.length > 0) {
      this.loadQuotationByNo(window.HTH_API.store.quotations[0].qtNumber);
    } else {
      this.resetQuotationForm("QT-1");
    }

    this.renderTicketsTable();
    this.renderQuotationsTable();
  },

  // ============================================================================
  // STEP 1: INBOUND INTAKE, FULL 360° S/N HISTORY (NEWEST -> OLDEST) & HANDOVER
  // ============================================================================
  _intakeSnTimer: null,
  _lastIntake360: null,
  _intakeHistoryFilter: "ALL",

  onInputSerialIntake() {
    clearTimeout(this._intakeSnTimer);
    const val = (document.getElementById("tkSnInput")?.value || "").trim();
    if (!val) {
      const panel = document.getElementById("tkSnHistoryPanel");
      if (panel) panel.innerHTML = "";
      return;
    }
    if (val.length >= 4) {
      this._intakeSnTimer = setTimeout(() => {
        this.lookupSerialForIntake();
      }, 420);
    }
  },

  setIntakeHistoryFilter(cat) {
    this._intakeHistoryFilter = cat || "ALL";
    if (this._lastIntake360) {
      this.renderIntakeSnHistoryPanel(this._lastIntake360);
    }
  },

  fillLatestContactFromHistory() {
    const data = this._lastIntake360;
    if (!data || !data.timeline || !data.timeline.length) return;
    // Timeline is already sorted Newest -> Oldest; pick first non-empty field for each contact/billing attribute
    const pickFirst = (key) => {
      const found = data.timeline.find(ev => ev[key] && ev[key] !== "-" && ev[key] !== "undefined");
      return found ? found[key] : "";
    };
    const cName = pickFirst("contactName");
    const phone = pickFirst("phone");
    const email = pickFirst("email");
    const mapUrl = pickFirst("mapUrl");
    const billing = pickFirst("billingInfo");
    const company = pickFirst("customerName");
    const dealer = pickFirst("dealerName");
    const model = pickFirst("model");

    if (model) document.getElementById("tkModel").value = model;
    if (dealer) document.getElementById("tkDealer").value = dealer;
    if (company) document.getElementById("tkCompany").value = company;
    if (cName) document.getElementById("tkContactName").value = cName;
    if (phone) document.getElementById("tkPhone").value = phone;
    if (email) document.getElementById("tkEmail").value = email;
    if (mapUrl) document.getElementById("tkMapUrl").value = mapUrl;
    if (billing) document.getElementById("tkBillingInfo").value = billing;
    window.HTH_APP.toast("📥 ดึงข้อมูลผู้ติดต่อ พิกัด และที่อยู่ออกใบกำกับภาษีล่าสุดลงฟอร์มเรียบร้อย!");
  },

  renderIntakeSnHistoryPanel(data) {
    const panel = document.getElementById("tkSnHistoryPanel");
    if (!panel) return;
    const { query, machines, timeline } = data;

    if (!machines.length && !timeline.length) {
      panel.innerHTML = `
        <div style="background:#fffbeb;border:1.5px solid #f59e0b;border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:12px;">
          <div style="font-weight:700;color:#b45309;">ℹ️ ยังไม่พบข้อมูล S/N: <strong>${query}</strong> ในฐานข้อมูลเครื่องจักรหรือประวัติย้อนหลัง</div>
          <div style="color:#475569;margin-top:3px;">สามารถกรอกรุ่นเครื่องและข้อมูลลูกค้าด้วยตนเองเพื่อเปิดเคสรับเรื่องใหม่ได้ทันที (หรือตรวจสอบว่าซิงก์ฐานข้อมูล 28,111 เครื่องใน Google Sheet แล้ว)</div>
        </div>
      `;
      return;
    }

    const activeCat = this._intakeHistoryFilter || "ALL";
    const filteredEvents = timeline.filter(ev => activeCat === "ALL" || ev.category === activeCat);

    const catCounts = {
      ALL: timeline.length,
      PURCHASE: timeline.filter(e => e.category === "PURCHASE").length,
      QUOTATION: timeline.filter(e => e.category === "QUOTATION").length,
      REPAIR: timeline.filter(e => e.category === "REPAIR").length,
      INSP_PM: timeline.filter(e => e.category === "INSP_PM").length,
      TICKET: timeline.filter(e => e.category === "TICKET").length
    };

    const machineCardsHtml = machines.map((m, idx) => {
      const isHold = String(m.status || "").toUpperCase().includes("HOLD") || (m.damageHoldNotes && m.damageHoldNotes.length > 0);
      const wEnd = String(m.warrantyEnd || "-");
      const todayIso = new Date().toISOString().slice(0, 10);
      const isOutOfWarranty = wEnd !== "-" && wEnd < todayIso && !wEnd.includes("/");
      const wBadge = isHold
        ? `<span class="badge b-red blink-alert">🚨 HOLD / DAMAGE ALERT</span>`
        : (isOutOfWarranty
          ? `<span class="badge b-amber">หมดประกัน (${wEnd})</span>`
          : `<span class="badge b-green">รับประกันถึง: ${wEnd} (${m.status || "Active"})</span>`);

      return `
        <div style="background:#ffffff;border:1.5px solid ${isHold ? "#dc2626" : "#93c5fd"};border-radius:8px;padding:9px 11px;margin-bottom:8px;">
          ${machines.length > 1 ? `<div class="badge b-purple" style="margin-bottom:4px;">พบเครื่อง S/N ซ้ำข้ามรุ่น (${idx + 1}/${machines.length})</div>` : ""}
          ${isHold ? `<div style="background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;padding:5px 8px;border-radius:6px;font-weight:700;font-size:11.5px;margin-bottom:6px;">🚨 แจ้งเตือนเครื่องติดสถานะ HOLD / QC: ${(m.damageHoldNotes && m.damageHoldNotes.join(" ; ")) || m.warehouseRemark}</div>` : ""}
          <div class="sn-grid">
            <div class="sn-cell"><div class="sn-k">Serial Number</div><div class="sn-v" style="color:var(--primary);">${m.serialNumber}</div></div>
            <div class="sn-cell"><div class="sn-k">รุ่นเครื่อง (Model)</div><div class="sn-v">${m.model}</div></div>
            <div class="sn-cell"><div class="sn-k">ตัวแทนจำหน่าย (Dealer)</div><div class="sn-v">${m.dealerName}</div></div>
            <div class="sn-cell"><div class="sn-k">ลูกค้า / หน้างาน (Customer)</div><div class="sn-v">${m.customerName}</div></div>
            <div class="sn-cell"><div class="sn-k">วันติดตั้ง / สิ้นสุดประกัน</div><div class="sn-v">${m.installDate || "-"} → ${wBadge}</div></div>
            <div class="sn-cell"><div class="sn-k">เอกสารซื้อขาย (QT/DO • PO)</div><div class="sn-v">${m.qtNumber || "-"} • PO: ${m.poNumber || "-"}</div></div>
            <div class="sn-cell"><div class="sn-k">Blanket / Factory PO</div><div class="sn-v">${m.blanketOrder || "-"} / ${m.factoryPo || "-"}</div></div>
            <div class="sn-cell"><div class="sn-k">พนักงานขาย (Sales PIC)</div><div class="sn-v">${m.salesperson || "-"}</div></div>
          </div>
        </div>
      `;
    }).join("");

    const filterBtn = (key, label) => {
      const active = activeCat === key;
      return `<button class="btn ${active ? "btn-primary" : ""}" style="padding:3px 8px;font-size:11px;" onclick="HTH_WORKFLOW.setIntakeHistoryFilter('${key}')">${label} (${catCounts[key] || 0})</button>`;
    };

    const timelineRowsHtml = filteredEvents.length
      ? filteredEvents.map((ev, i) => `
          <div style="background:#fff;border:1px solid #e2e8f0;border-left:4px solid var(--primary);border-radius:7px;padding:8px 10px;margin-bottom:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;margin-bottom:3px;">
              <div>
                <span class="badge ${ev.badgeClass || "b-blue"}">${ev.badgeText}</span>
                <strong style="color:var(--navy);margin-left:5px;">${ev.docNo}</strong>
              </div>
              <span style="font-size:11px;font-weight:700;color:#475569;">🗓️ ${ev.date} ${i === 0 && activeCat === "ALL" ? '<span class="badge b-amber" style="margin-left:4px;">ล่าสุด / Latest</span>' : ""}</span>
            </div>
            <div style="font-size:12px;font-weight:700;color:#0f172a;">${ev.title}</div>
            <div style="font-size:11.5px;color:#475569;margin-top:2px;line-height:1.45;">${ev.detail}</div>
          </div>
        `).join("")
      : `<div style="color:var(--muted);font-size:11.5px;padding:8px;">ไม่มีรายการในหมวดหมู่ตัวกรองนี้</div>`;

    panel.innerHTML = `
      <div style="background:#f0f9ff;border:1.5px solid #38bdf8;border-radius:9px;padding:10px 12px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <strong style="color:var(--navy);font-size:12.5px;">🔎 ผลตรวจสอบประวัติ 360° ของ S/N: <span style="color:var(--primary);">${query}</span> (พบทั้งหมด ${timeline.length} รายการ • เรียงจากใหม่ไปเก่า)</strong>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="btn btn-green" style="padding:3px 9px;font-size:11px;" onclick="HTH_WORKFLOW.fillLatestContactFromHistory()">📥 ดึงผู้ติดต่อ &amp; ที่อยู่บิลล่าสุดลงฟอร์ม</button>
            <button class="btn" style="padding:3px 8px;font-size:11px;" onclick="document.getElementById('tkSnHistoryPanel').innerHTML=''">✕ ปิดแถบประวัติ</button>
          </div>
        </div>

        ${machineCardsHtml}

        <div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0 8px;">
          ${filterBtn("ALL", "ทั้งหมด")}
          ${filterBtn("PURCHASE", "🛒 การซื้อ/ส่งมอบ")}
          ${filterBtn("QUOTATION", "💰 ใบเสนอราคา/สั่งอะไหล่")}
          ${filterBtn("REPAIR", "🛠️ งานซ่อม/Job")}
          ${filterBtn("INSP_PM", "📑 ตรวจเช็ก/PM")}
          ${filterBtn("TICKET", "📞 รับเรื่อง/คิวช่าง")}
        </div>

        <div style="max-height:300px;overflow-y:auto;padding-right:2px;">
          ${timelineRowsHtml}
        </div>
      </div>
    `;
  },

  async lookupSerialForIntake(preset) {
    const input = document.getElementById("tkSnInput");
    const sn = (preset || input.value).trim().toUpperCase();
    if (!sn) return;
    input.value = sn;

    const panel = document.getElementById("tkSnHistoryPanel");
    if (panel) {
      panel.innerHTML = `<div style="padding:8px 10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:7px;margin-bottom:8px;font-size:12px;color:var(--primary);">⏳ กำลังดึงประวัติการซื้อ ใบเสนอราคา ออเดอร์อะไหล่ งานซ่อม และ PM ทั้งหมดของ S/N: <strong>${sn}</strong> (เรียงจากใหม่ไปเก่า)...</div>`;
    }

    const fullData = await window.HTH_API.searchSerialFull360(sn);
    this._lastIntake360 = fullData;
    this._intakeHistoryFilter = "ALL";

    if (fullData.machines.length > 0) {
      const r = fullData.machines[0];
      document.getElementById("tkModel").value = r.model !== "-" ? r.model : "";
      document.getElementById("tkDealer").value = r.dealerName !== "-" ? r.dealerName : "";
      document.getElementById("tkCompany").value = r.customerName !== "-" ? r.customerName : "";
    } else if (fullData.timeline.length > 0) {
      const latest = fullData.timeline[0];
      if (latest.model) document.getElementById("tkModel").value = latest.model;
      if (latest.dealerName) document.getElementById("tkDealer").value = latest.dealerName;
      if (latest.customerName) document.getElementById("tkCompany").value = latest.customerName;
    }

    this.renderIntakeSnHistoryPanel(fullData);

    if (fullData.machines.length || fullData.timeline.length) {
      window.HTH_APP.toast(`✅ พบประวัติ S/N: ${sn} ทั้งหมด ${fullData.timeline.length} รายการ (เรียงจากใหม่ไปเก่า)`);
    } else {
      window.HTH_APP.toast(`ℹ️ ไม่พบ S/N: ${sn} ในฐานข้อมูล / Serial not found (กรอกข้อมูลด้วยตนเองได้)`);
    }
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
    document.getElementById("qtSiteName").value = tk.companyName !== "-" ? tk.companyName : "";
    document.getElementById("qtCustomer").value = tk.companyName !== "-" ? tk.companyName : tk.contactName;
    document.getElementById("qtDealer").value = tk.dealerName !== "-" ? tk.dealerName : "";
    document.getElementById("qtContact").value = `${tk.contactName} | ${tk.phone} | ${tk.email}`;
    document.getElementById("qtBilling").value = tk.billingInfo !== "-" ? tk.billingInfo : "";
    document.getElementById("qtMapUrl").value = tk.mapUrl && tk.mapUrl !== "-" ? tk.mapUrl : "";

    if (tk.serviceType.includes("ตรวจเช็ก") || tk.serviceType.includes("Service Fee")) {
      this.addQtLine("SVC-CHECK-01", "SERVICE FEE FOR ON-SITE MACHINE INSPECTION / ค่าบริการเข้าตรวจเช็กเครื่องหน้างาน", 1, "JOB", 1800, "THB", 0);
    } else if (tk.serviceType.includes("PM")) {
      this.addQtLine("SVC-PM-01", "PREVENTIVE MAINTENANCE & BIG CLEANING / ค่าบริการบำรุงรักษาและล้างทำความสะอาดใหญ่", 1, "JOB", 2800, "THB", 0);
    }
    window.HTH_APP.toast(`💰 ดึงข้อมูลจาก ${tk.ticketId} สร้างใบเสนอราคารอบที่ 1 (QT-1) แล้ว`);
  },

  // ============================================================================
  // STEP 2: OFFICIAL QUOTATION BUILDER (QT-1 & LINKED QT-2) + SIGNATURES
  // ============================================================================
  initSignatureCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    let drawing = false;
    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: (cx - rect.left) * (canvas.width / rect.width), y: (cy - rect.top) * (canvas.height / rect.height) };
    };
    const start = (e) => { drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const move = (e) => { if (!drawing) return; e.preventDefault(); const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const end = () => { drawing = false; };
    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", move, { passive: false });
    canvas.addEventListener("touchend", end);
  },

  clearSignature(canvasId) {
    const c = document.getElementById(canvasId);
    if (c) c.getContext("2d").clearRect(0, 0, c.width, c.height);
  },

  saveSignaturePreset(roleKey, canvasId) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    localStorage.setItem("HTH_SAVED_SIG_" + roleKey, c.toDataURL());
    window.HTH_APP.toast(`💾 จำลายเซ็น (${roleKey}) เรียบร้อย / Signature Remembered!`);
  },

  loadSignaturePreset(roleKey, canvasId) {
    const dataUrl = localStorage.getItem("HTH_SAVED_SIG_" + roleKey);
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height);
    img.src = dataUrl;
  },

  drawDataUrlToCanvas(canvasId, dataUrl) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    if (!dataUrl || !dataUrl.startsWith("data:image")) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height);
    img.src = dataUrl;
  },

  resetQuotationForm(roundType) {
    const today = new Date().toISOString().slice(0, 10);
    const pfx = roundType === "QT-2" ? "HTH-QT2-" : "HTH-BKK-";
    document.getElementById("qtRound").value = roundType || "QT-1";
    document.getElementById("qtNumber").value = pfx + today.slice(2).replace(/-/g, "") + "-" + Math.floor(10 + Math.random() * 89);
    document.getElementById("qtDate").value = today;
    document.getElementById("qtRefDoc").value = "";
    document.getElementById("qtCustomerCode").value = "AR00000000";
    document.getElementById("qtBuyerTaxId").value = "";
    document.getElementById("qtSn").value = "";
    document.getElementById("qtModel").value = "";
    document.getElementById("qtSiteName").value = "";
    document.getElementById("qtDealer").value = "";
    document.getElementById("qtDealerTier").value = "Standard Dealer / End-User (ราคามาตรฐาน)";
    document.getElementById("qtPaymentTerm").value = "NO CREDIT";
    document.getElementById("qtCustomer").value = "";
    document.getElementById("qtContact").value = "";
    document.getElementById("qtBilling").value = "";
    document.getElementById("qtMapUrl").value = "";
    document.getElementById("qtReportNote").value = "VALIDITY : QUOTATION IS VALID FOR 30 DAYS";
    document.getElementById("qtStatus").value = "PENDING_MANAGER_APPROVAL";
    if (window.HTH_APP && typeof window.HTH_APP.refreshAllStaffDropdowns === "function") {
      window.HTH_APP.refreshAllStaffDropdowns();
    }
    const issuers = window.HTH_V2_CONFIG.getIssuersList();
    const checkers = window.HTH_V2_CONFIG.getCheckersList();
    const approvers = window.HTH_V2_CONFIG.getApproversList();
    document.getElementById("qtIssueByName").value = issuers[0] || "MS.WANWIPHA NAKAMROD";
    document.getElementById("qtCheckedByName").value = checkers[0] || "MR.THANAKRIT CHANMOKONPANIT";
    document.getElementById("qtManagerName").value = approvers[0] || "MR.THANAKRIT CHANMOKONPANIT";
    document.getElementById("qtWhtPercent").value = "0";
    document.getElementById("qtBillingNoteReq").checked = false;
    document.getElementById("qtBillingNoteNo").value = "";
    document.getElementById("qtPaymentConfirmed").checked = false;
    document.getElementById("qtCreditApproved").checked = false;
    document.getElementById("qtTaxInvoiceNo").value = "";
    this.loadSignaturePreset("ISSUER", "qtIssueCanvas");
    this.loadSignaturePreset("CHECKER", "qtCheckCanvas");
    this.clearSignature("qtMgrCanvas");
    this.qtItems = [];
    this.renderQtLines();
    this.updateQtApprovalBanner();
    this.updateQtAuditStrip(null);
  },

  openQuotationFromJobReport(job) {
    window.HTH_APP.switchView("quotation");
    this.resetQuotationForm("QT-2");
    document.getElementById("qtRefDoc").value = job.jobId;
    document.getElementById("qtSn").value = job.serialNumber || "";
    document.getElementById("qtModel").value = job.model || "";
    document.getElementById("qtSiteName").value = job.customerName || "";
    document.getElementById("qtDealer").value = job.dealerName || "";
    document.getElementById("qtCustomer").value = job.customerName || "";
    document.getElementById("qtContact").value = `${job.contactName || "-"} | ${job.phone || "-"}`;
    document.getElementById("qtBilling").value = job.billingInfo || "";
    document.getElementById("qtReportNote").value =
      `REF. JOB REPORT: ${job.jobId} (${job.jobDate}) | SYMPTOM: ${job.symptom} | CAUSE: ${job.detectedCause} | SCOPE: ${job.followUpScope || "SPARE PARTS REPLACEMENT"}\nVALIDITY : QUOTATION IS VALID FOR 30 DAYS`;

    if (Array.isArray(job.parts) && job.parts.length > 0) {
      job.parts.forEach(p => {
        this.addQtLine(p.code, p.name, p.qty || 1, "PCS", 0, "%", 0);
      });
    } else {
      this.addQtLine("PART-001", "SPARE PARTS REPLACEMENT / รายการอะไหล่ที่ต้องเปลี่ยน", 1, "PCS", 0, "%", 0);
    }
    window.HTH_APP.toast(`🔗 เชื่อมข้อมูลจาก Job Report (${job.jobId}) มาสร้างใบเสนอราคารอบที่ 2 (QT-2) เรียบร้อย!`);
  },

  searchPartsForQt() {
    const kw = document.getElementById("qtPartSearchInput").value.trim();
    const box = document.getElementById("qtPartQuickResults");
    if (!kw) {
      box.innerHTML = "";
      return;
    }
    const allMatches = window.HTH_API.smartSearchParts(kw, "");
    const matches = allMatches.slice(0, 12);
    if (!matches.length) {
      box.innerHTML = `<span style="font-size:11px;color:var(--muted);">ไม่พบรหัสอะไหล่ที่ตรงกับ "${kw}" (ลองพิมพ์ย่อ 3-4 ตัวอักษร เช่น comp, cont, pump, val หรือกด "+ เพิ่มรายการ")</span>`;
      return;
    }
    box.innerHTML = `<div style="font-size:10.5px;color:var(--primary);font-weight:700;margin-bottom:3px;">🔍 พบ ${allMatches.length} รายการ (แสดง ${matches.length} รายการแรก — คลิกเพื่อเพิ่มลงใบเสนอราคา):</div>` +
      matches.map(p => `
        <button class="btn" style="padding:3px 8px;font-size:11px;margin:2px;" onclick="HTH_WORKFLOW.addQtLine('${p.Part_Code}','${String(p.Part_Name_TH).replace(/'/g, "")}',1,'PCS',0,'%',0)">
          + [${p.Part_Code}] <span style="color:#0F6CBD;">(${p.Part_Prefix})</span> ${p.Part_Name_TH}
        </button>
      `).join("");
  },

  addQtLine(code, desc, qty, unit, unitPrice, discType, discVal) {
    this.qtItems.push({
      code: code || "",
      desc: desc || "",
      qty: Number(qty || 1),
      unit: unit || "PCS",
      unitPrice: Number(unitPrice || 0),
      discType: discType || "%",
      discVal: Number(discVal || 0)
    });
    this.renderQtLines();
  },

  addPresetWorkLine(presetType) {
    if (presetType === "HOTWORK") {
      this.addQtLine("SVC-HOTWORK", "REFRIGERATION & HOTWORK SERVICE / งานระบบทำความเย็นและงานเชื่อมท่อทองแดง", 1, "JOB", 3500, "%", 0);
    } else if (presetType === "BIGCLEAN") {
      this.addQtLine("SVC-BIGCLEAN", "FULL SYSTEM BIG CLEANING & SANITIZATION / งานล้างทำความสะอาดใหญ่ทั้งระบบ", 1, "JOB", 2500, "%", 0);
    } else if (presetType === "CHECKFEE") {
      this.addQtLine("SERVICE CHARGE", "ON-SITE MACHINE INSPECTION SERVICE FEE / ค่าบริการเข้าตรวจเช็กเครื่องหน้างาน", 1, "JOB", 1800, "%", 0);
    } else {
      this.addQtLine("", "", 1, "PCS", 0, "%", 0);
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
    const net = Math.max(0, gross - discAmt);
    const unitAfterDisc = item.qty > 0 ? net / item.qty : 0;
    return { gross, discAmt, net, unitAfterDisc };
  },

  renderQtLines() {
    const tbody = document.getElementById("qtLinesBody");
    if (!tbody) return;
    if (!this.qtItems.length) {
      tbody.innerHTML = `<tr><td colspan="9" style="color:var(--muted);text-align:center;">ยังไม่มีรายการ / No line items yet (Search parts or click preset buttons above)</td></tr>`;
      this.recalcQtTotals();
      return;
    }
    tbody.innerHTML = this.qtItems.map((it, idx) => {
      const { net, unitAfterDisc } = this.calcLineNet(it);
      return `
        <tr>
          <td style="text-align:center;font-weight:700;">${idx + 1}</td>
          <td><input type="text" value="${it.code}" placeholder="Part No." style="width:110px;" onchange="HTH_WORKFLOW.updateQtLine(${idx},'code',this.value)" /></td>
          <td><input type="text" value="${it.desc}" placeholder="Description (TH/EN)..." style="min-width:200px;" onchange="HTH_WORKFLOW.updateQtLine(${idx},'desc',this.value)" /></td>
          <td><input type="number" min="0" step="10" value="${it.unitPrice}" style="width:90px;text-align:right;" oninput="HTH_WORKFLOW.updateQtLine(${idx},'unitPrice',this.value)" /></td>
          <td>
            <div style="display:flex;gap:3px;align-items:center;">
              <input type="number" min="0" step="1" value="${it.discVal}" style="width:60px;text-align:right;" oninput="HTH_WORKFLOW.updateQtLine(${idx},'discVal',this.value)" />
              <select style="width:55px;padding:5px 3px;" onchange="HTH_WORKFLOW.updateQtLine(${idx},'discType',this.value)">
                <option value="%" ${it.discType === "%" ? "selected" : ""}>%</option>
                <option value="THB" ${it.discType === "THB" ? "selected" : ""}>฿</option>
              </select>
            </div>
          </td>
          <td style="text-align:right;color:var(--muted);" id="qtUnitAfter_${idx}">${unitAfterDisc.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td><input type="number" min="1" value="${it.qty}" style="width:56px;" oninput="HTH_WORKFLOW.updateQtLine(${idx},'qty',this.value)" /></td>
          <td style="text-align:right;font-weight:700;" id="qtLineNet_${idx}">${net.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td><button class="btn" style="padding:3px 7px;" onclick="HTH_WORKFLOW.removeQtLine(${idx})">✕</button></td>
        </tr>
      `;
    }).join("");
    this.recalcQtTotals();
  },

  recalcQtTotals() {
    let grossSum = 0, discSum = 0, netSum = 0, serviceChargeSum = 0;
    this.qtItems.forEach((it, idx) => {
      const c = this.calcLineNet(it);
      grossSum += c.gross;
      discSum += c.discAmt;
      netSum += c.net;
      if (String(it.code || "").trim().toUpperCase() === "SERVICE CHARGE") {
        serviceChargeSum += c.net;
      }
      const cell = document.getElementById("qtLineNet_" + idx);
      if (cell) cell.textContent = c.net.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const uCell = document.getElementById("qtUnitAfter_" + idx);
      if (uCell) uCell.textContent = c.unitAfterDisc.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    });
    const vat = Number((netSum * 0.07).toFixed(2));
    const totalWithVat = Number((netSum + vat).toFixed(2));
    const whtPct = Number(document.getElementById("qtWhtPercent")?.value || 3);
    // Exact Hoshizaki Excel rule: =IF(J36>999, J36*0.03, 0)*-1 (WHT 3% applies ONLY to SERVICE CHARGE > 999 THB)
    const whtAmt = (whtPct > 0 && serviceChargeSum > 999) ? Number((serviceChargeSum * (whtPct / 100)).toFixed(2)) : 0;
    const grand = Number((totalWithVat - whtAmt).toFixed(2));

    const fmt = n => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ฿";
    document.getElementById("qtGrossSum").textContent = fmt(grossSum);
    document.getElementById("qtDiscSum").textContent = "-" + fmt(discSum);
    document.getElementById("qtBeforeVat").textContent = fmt(netSum);
    document.getElementById("qtVatAmt").textContent = fmt(vat);
    document.getElementById("qtTotalWithVat").textContent = fmt(totalWithVat);
    document.getElementById("qtWhtAmt").textContent = "-" + fmt(whtAmt);
    document.getElementById("qtGrandTotal").textContent = fmt(grand);
    return { grossSum, discSum, netSum, vat, totalWithVat, whtAmt, grand };
  },

  updateQtAuditStrip(rec) {
    const strip = document.getElementById("qtAuditStatusStrip");
    if (!strip) return;
    const issuer = (rec && rec.issueByName) || document.getElementById("qtIssueByName")?.value || "Ms.Wanwipha Nakamrod";
    const isAdminIssuer = issuer.toLowerCase().includes("wanwipha");
    const verifiedByWan = Boolean(rec && rec.wanwiphaVerified);
    const sentTo = (rec && rec.sentToTarget) || "";
    const sentAt = (rec && rec.sentAt) || "";
    const sentBy = (rec && rec.sentBy) || "";

    let cls = "audit-strip";
    let badges = [];

    if (isAdminIssuer) {
      badges.push(`<span class="badge b-blue">🔵 ออกเอกสารโดย K.Wanwipha Nakamrod (Services Admin)</span>`);
    } else if (verifiedByWan) {
      badges.push(`<span class="badge b-amber">🟠 ออกโดย: ${issuer}</span>`);
      badges.push(`<span class="badge b-green">✅ K.Wanwipha ตรวจสอบความถูกต้องแล้ว</span>`);
    } else {
      cls += " needs-wanwipha";
      badges.push(`<span class="badge b-amber blink-alert">🟠 ออกโดย: ${issuer} — แจ้งเตือน K.Wanwipha ตรวจสอบความถูกต้อง</span>`);
    }

    if (sentTo) {
      cls = "audit-strip sent-done";
      badges.push(`<span class="badge b-green">📤 ออกใบเสนอราคาและส่งให้ [${sentTo}] เรียบร้อยแล้ว (โดย ${sentBy || issuer} • ${sentAt})</span>`);
    } else {
      badges.push(`<span class="badge b-gray">⏳ ยังไม่ได้บันทึกการส่งให้ลูกค้า/ดีลเลอร์</span>`);
    }

    strip.className = cls;
    strip.innerHTML = `
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${badges.join(" ")}</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        ${(!isAdminIssuer && !verifiedByWan) ? `<button class="btn btn-amber" style="padding:3px 8px;font-size:11px;" onclick="HTH_WORKFLOW.verifyQuotationByWanwipha()">✅ K.Wanwipha ยืนยันตรวจทานแล้ว</button>` : ""}
        <button class="btn btn-primary" style="padding:3px 8px;font-size:11px;" onclick="HTH_WORKFLOW.markQuotationSentToCustomer()">📤 บันทึกส่งให้ลูกค้า/ดีลเลอร์แล้ว</button>
      </div>
    `;
  },

  createCheckFeeQuotationPreset() {
    this.resetQuotationForm("QT-1");
    const issuers = window.HTH_V2_CONFIG.getIssuersList();
    // Default to technician issuer if active role is SERVICE, otherwise keep selectable
    const techDefault = issuers.find(n => n.toLowerCase().includes("jeerapan")) || issuers[0];
    if (window.HTH_APP && window.HTH_APP.activeRole === "SERVICE" && techDefault) {
      document.getElementById("qtIssueByName").value = techDefault;
    }
    document.getElementById("qtReportNote").value =
      "SCOPE : ON-SITE MACHINE INSPECTION / CHECK MACHINE SERVICE FEE ONLY
VALIDITY : QUOTATION IS VALID FOR 30 DAYS";
    this.addQtLine("SERVICE CHARGE", "SERVICE FEE FOR CHECK MACHINE / ค่าบริการเข้าตรวจเช็กเครื่องหน้างาน", 1, "JOB", 1800, "%", 0);
    this.updateQtAuditStrip(null);
    window.HTH_APP.toast("⚡ สร้างแบบฟอร์มใบเสนอราคาค่าตรวจเช็ก (Service Fee for Check Machine) — เลือกชื่อผู้ออกเอกสารและกรอกข้อมูลลูกค้าได้เลย!");
  },

  async verifyQuotationByWanwipha() {
    const qtNo = document.getElementById("qtNumber").value.trim();
    const rec = window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo) || await this.saveQuotation();
    rec.wanwiphaVerified = true;
    rec.wanwiphaVerifiedAt = new Date().toLocaleString("th-TH");
    window.HTH_API.saveStore();
    this.renderQuotationsTable();
    this.updateQtAuditStrip(rec);
    await window.HTH_API.notifyAndArchiveServiceDoc("QUOTATION_VERIFIED", rec, `K.Wanwipha Nakamrod ตรวจสอบความถูกต้องใบเสนอราคา ${rec.qtNumber} เรียบร้อยแล้ว`);
    window.HTH_APP.toast(`✅ K.Wanwipha ยืนยันตรวจทานใบเสนอราคา ${rec.qtNumber} เรียบร้อย!`);
  },

  async markQuotationSentToCustomer() {
    const qtNo = document.getElementById("qtNumber").value.trim();
    const rec = window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo) || await this.saveQuotation();
    const targetName = (rec.customerName && rec.customerName !== "-") ? rec.customerName : (rec.dealerName || "ลูกค้า / ตัวแทนจำหน่าย");
    const sender = document.getElementById("qtIssueByName").value || "Ms.Wanwipha Nakamrod";
    rec.sentToTarget = targetName;
    rec.sentBy = sender;
    rec.sentAt = new Date().toLocaleString("th-TH");
    window.HTH_API.saveStore();
    this.renderQuotationsTable();
    this.updateQtAuditStrip(rec);
    const res = await window.HTH_API.notifyAndArchiveServiceDoc(
      "QUOTATION_SENT",
      rec,
      `ออกใบเสนอราคา ${rec.qtNumber} และส่งให้ ${targetName} เรียบร้อยแล้ว (โดย ${sender})`
    );
    window.HTH_APP.toast(`📤 บันทึกการส่งให้ ${targetName} + ส่ง PDF เข้าเมล์ wanwipha@hoshizaki.co.th (CC แผนก Service) เรียบร้อย!`);
  },

  async sendQuotationPdfEmailNow() {
    const rec = await this.saveQuotation();
    const mailCfg = window.HTH_V2_CONFIG.getServiceDepartmentEmails();
    await window.HTH_API.notifyAndArchiveServiceDoc(
      "QUOTATION_PDF_EMAIL",
      rec,
      `ส่งสำเนา PDF ใบเสนอราคา ${rec.qtNumber} (ผู้ออก: ${rec.issueByName}) เข้าเมล์ส่วนกลางเพื่อตรวจสอบ`
    );
    window.HTH_APP.toast(`📧 ส่งไฟล์ PDF ใบเสนอราคา ${rec.qtNumber} ไปที่ ${mailCfg.primaryAdminEmail} และ CC ทุกคนในแผนก Service (${mailCfg.ccEmails.length} อีเมล) เรียบร้อย!`);
  },

  updateQtApprovalBanner() {
    const st = document.getElementById("qtStatus").value;
    const banner = document.getElementById("qtBlinkApprovalBanner");
    if (!banner) return;
    if (st === "PENDING_MANAGER_APPROVAL") {
      banner.style.display = "flex";
      banner.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="badge b-red blink-alert">🔔 รออนุมัติ / PENDING MANAGER APPROVAL</span>
          <span style="font-size:12px;font-weight:600;color:#991b1b;">เอกสารนี้กำลังรอ Service Manager ตรวจสอบและลงนามอนุมัติ (หรือส่งลิงก์แจ้งเตือน Manager)</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-amber" onclick="HTH_WORKFLOW.shareQuotationForApproval('MANAGER')">📤 แชร์ขอ Manager Approve</button>
          <button class="btn btn-green" onclick="HTH_WORKFLOW.approveQuotationByManager()">👑 Manager กดอนุมัติทันที</button>
        </div>
      `;
    } else {
      banner.style.display = "flex";
      banner.style.background = "#ecfdf5";
      banner.style.borderColor = "#86efac";
      banner.style.borderLeftColor = "#16a34a";
      banner.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="badge b-green">✅ อนุมัติแล้ว / APPROVED BY MANAGER</span>
          <span style="font-size:12px;font-weight:600;color:#15803d;">ผู้อนุมัติ: <strong>${document.getElementById("qtManagerName").value || "Service Manager"}</strong> — พร้อมส่งลูกค้า/ดีลเลอร์ หรือส่งต่อคิวช่าง</span>
        </div>
        <button class="btn btn-primary" onclick="HTH_WORKFLOW.shareQuotationForApproval('CUSTOMER')">📤 แชร์ใบเสนอราคาให้ลูกค้า / ดีลเลอร์</button>
      `;
    }
  },

  requestManagerApproval() {
    document.getElementById("qtStatus").value = "PENDING_MANAGER_APPROVAL";
    this.saveQuotation();
    this.updateQtApprovalBanner();
    this.shareQuotationForApproval("MANAGER");
  },

  approveQuotationByManager() {
    document.getElementById("qtStatus").value = "APPROVED_BY_MANAGER";
    if (!document.getElementById("qtManagerName").value) {
      document.getElementById("qtManagerName").value = "MR.THANAKRIT CHANMOKONPANIT";
    }
    // Load saved manager signature if canvas is blank
    const mgrCanvas = document.getElementById("qtMgrCanvas");
    if (mgrCanvas && localStorage.getItem("HTH_SAVED_SIG_MANAGER")) {
      this.loadSignaturePreset("MANAGER", "qtMgrCanvas");
    }
    this.saveQuotation();
    this.updateQtApprovalBanner();
    window.HTH_APP.toast("✅ Service Manager อนุมัติและลงนามเรียบร้อยแล้ว / Approved by Service Manager!");
  },

  shareQuotationForApproval(targetType) {
    const qtNo = document.getElementById("qtNumber").value;
    const cust = document.getElementById("qtCustomer").value || "-";
    const sn = document.getElementById("qtSn").value || "-";
    const model = document.getElementById("qtModel").value || "-";
    const grand = document.getElementById("qtGrandTotal").textContent;
    const msg = targetType === "MANAGER"
      ? `🔔 [ขออนุมัติใบเสนอราคา / REQUEST MANAGER APPROVAL]\n• เลขที่ / QT No.: ${qtNo}\n• ลูกค้า / Customer: ${cust}\n• เครื่อง / Machine: ${model} (S/N: ${sn})\n• ยอดสุทธิ / Grand Total: ${grand}\n• กรุณาเปิดระบบ Omni Suite V2 เพื่อตรวจสอบและกด Approve ครับ`
      : `❄️ [HOSHIZAKI (THAILAND) QUOTATION / ใบเสนอราคา — ${qtNo}]\n• เรียน / Dear: ${cust}\n• เครื่อง / Machine: ${model} (S/N: ${sn})\n• ยอดสุทธิ / Grand Total: ${grand}\n• สถานะ: อนุมัติโดย Service Manager เรียบร้อยแล้ว / Approved`;

    if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
    window.HTH_APP.toast(targetType === "MANAGER"
      ? `🔔 เปิดสัญญาณกระพริบแจ้งเตือน Manager Approve สำหรับ ${qtNo} และคัดลอกข้อความส่ง LINE/Telegram แล้ว!`
      : `📤 คัดลอกรายละเอียดใบเสนอราคา ${qtNo} สำหรับส่งให้ลูกค้า/ดีลเลอร์เรียบร้อย!`);
  },

  async saveQuotation() {
    const qtNo = document.getElementById("qtNumber").value.trim();
    const totals = this.recalcQtTotals();
    const record = {
      qtNumber: qtNo,
      qtRound: document.getElementById("qtRound").value,
      qtDate: document.getElementById("qtDate").value,
      refDoc: document.getElementById("qtRefDoc").value.trim() || "-",
      customerCode: document.getElementById("qtCustomerCode").value.trim() || "-",
      buyerTaxId: document.getElementById("qtBuyerTaxId").value.trim() || "-",
      serialNumber: document.getElementById("qtSn").value.trim().toUpperCase() || "-",
      model: document.getElementById("qtModel").value.trim().toUpperCase() || "-",
      siteName: document.getElementById("qtSiteName").value.trim() || "-",
      dealerName: document.getElementById("qtDealer").value.trim() || "-",
      dealerTier: document.getElementById("qtDealerTier").value,
      paymentTerm: document.getElementById("qtPaymentTerm").value,
      customerName: document.getElementById("qtCustomer").value.trim() || "-",
      contactInfo: document.getElementById("qtContact").value.trim() || "-",
      billingInfo: document.getElementById("qtBilling").value.trim() || "-",
      mapUrl: document.getElementById("qtMapUrl").value.trim() || "-",
      reportNote: document.getElementById("qtReportNote").value.trim() || "-",
      status: document.getElementById("qtStatus").value,
      issueByName: document.getElementById("qtIssueByName").value,
      wanwiphaVerified: Boolean((window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo) || {}).wanwiphaVerified),
      sentToTarget: (window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo) || {}).sentToTarget || "",
      sentBy: (window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo) || {}).sentBy || "",
      sentAt: (window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo) || {}).sentAt || "",
      checkedByName: document.getElementById("qtCheckedByName").value,
      managerName: document.getElementById("qtManagerName").value,
      issueSig: document.getElementById("qtIssueCanvas").toDataURL(),
      checkSig: document.getElementById("qtCheckCanvas").toDataURL(),
      mgrSig: document.getElementById("qtMgrCanvas").toDataURL(),
      whtPercent: Number(document.getElementById("qtWhtPercent").value || 0),
      billingNoteReq: document.getElementById("qtBillingNoteReq").checked,
      billingNoteNo: document.getElementById("qtBillingNoteNo").value.trim() || "-",
      paymentConfirmed: document.getElementById("qtPaymentConfirmed").checked,
      creditApproved: document.getElementById("qtCreditApproved").checked,
      taxInvoiceNo: document.getElementById("qtTaxInvoiceNo").value.trim() || "-",
      items: JSON.parse(JSON.stringify(this.qtItems)),
      totals: totals,
      updatedAt: new Date().toLocaleString("th-TH")
    };

    const idx = window.HTH_API.store.quotations.findIndex(x => x.qtNumber === qtNo);
    if (idx >= 0) window.HTH_API.store.quotations[idx] = record;
    else window.HTH_API.store.quotations.unshift(record);
    window.HTH_API.saveStore();
    this.renderQuotationsTable();
    this.updateQtApprovalBanner();

    this.updateQtAuditStrip(record);

    try {
      await window.HTH_API.postGas({ action: "SAVE_QUOTATION", quotation: record });
      await window.HTH_API.notifyAndArchiveServiceDoc(
        "QUOTATION_SAVED",
        record,
        `บันทึกใบเสนอราคา ${qtNo} โดย ${record.issueByName} (${record.status})`
      );
    } catch (e) {}

    const isWan = String(record.issueByName || "").toLowerCase().includes("wanwipha");
    const alertSuffix = isWan
      ? "พร้อมส่งสำเนา PDF เข้าเมล์ wanwipha@hoshizaki.co.th (CC แผนก Service)"
      : `แจ้งเตือน K.Wanwipha ตรวจสอบความถูกต้อง + ส่งสำเนา PDF เข้าเมล์แผนก Service`;
    window.HTH_APP.toast(`✅ บันทึกใบเสนอราคา ${qtNo} เรียบร้อย (${alertSuffix})!`);
    return record;
  },

  async sendQuotationToTechnicianQueue() {
    const qt = await this.saveQuotation();
    const isPaidOrCredit = qt.paymentConfirmed || qt.creditApproved || qt.paymentTerm.includes("CREDIT");
    if (!isPaidOrCredit) {
      window.HTH_APP.toast("⚠️ กรุณาติ๊กยืนยัน 'ชำระเงินแล้ว (Paid)' หรือ 'ลูกค้าเครดิต (Credit Approved)' ก่อนส่งคิวช่าง");
      return;
    }
    window.HTH_DISPATCH.createQueueFromQuotation(qt);
  },

  loadQuotationByNo(qtNo) {
    const q = window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo);
    if (!q) return;
    document.getElementById("qtRound").value = q.qtRound || "QT-1";
    document.getElementById("qtNumber").value = q.qtNumber;
    document.getElementById("qtDate").value = q.qtDate || "";
    document.getElementById("qtRefDoc").value = q.refDoc !== "-" ? q.refDoc : "";
    document.getElementById("qtCustomerCode").value = q.customerCode || "AR00000000";
    document.getElementById("qtBuyerTaxId").value = q.buyerTaxId || "";
    document.getElementById("qtSn").value = q.serialNumber !== "-" ? q.serialNumber : "";
    document.getElementById("qtModel").value = q.model !== "-" ? q.model : "";
    document.getElementById("qtSiteName").value = q.siteName !== "-" ? (q.siteName || q.customerName) : "";
    document.getElementById("qtDealer").value = q.dealerName !== "-" ? q.dealerName : "";
    document.getElementById("qtDealerTier").value = q.dealerTier || "Standard Dealer / End-User (ราคามาตรฐาน)";
    document.getElementById("qtPaymentTerm").value = q.paymentTerm || "NO CREDIT";
    document.getElementById("qtCustomer").value = q.customerName !== "-" ? q.customerName : "";
    document.getElementById("qtContact").value = q.contactInfo !== "-" ? q.contactInfo : "";
    document.getElementById("qtBilling").value = q.billingInfo !== "-" ? q.billingInfo : "";
    document.getElementById("qtMapUrl").value = q.mapUrl && q.mapUrl !== "-" ? q.mapUrl : "";
    document.getElementById("qtReportNote").value = q.reportNote !== "-" ? q.reportNote : "";
    document.getElementById("qtStatus").value = q.status || "PENDING_MANAGER_APPROVAL";
    if (window.HTH_APP && typeof window.HTH_APP.refreshAllStaffDropdowns === "function") {
      window.HTH_APP.refreshAllStaffDropdowns();
    }
    const ensureOpt = (selId, val) => {
      const sel = document.getElementById(selId);
      if (!sel || !val) return;
      if (!Array.from(sel.options).some(o => o.value === val)) {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = val;
        sel.appendChild(opt);
      }
      sel.value = val;
    };
    ensureOpt("qtIssueByName", q.issueByName || "MS.WANWIPHA NAKAMROD");
    ensureOpt("qtCheckedByName", q.checkedByName || "MR.THANAKRIT CHANMOKONPANIT");
    ensureOpt("qtManagerName", q.managerName || "MR.THANAKRIT CHANMOKONPANIT");
    document.getElementById("qtWhtPercent").value = String(q.whtPercent || 0);
    document.getElementById("qtBillingNoteReq").checked = Boolean(q.billingNoteReq);
    document.getElementById("qtBillingNoteNo").value = q.billingNoteNo !== "-" ? q.billingNoteNo : "";
    document.getElementById("qtPaymentConfirmed").checked = Boolean(q.paymentConfirmed);
    document.getElementById("qtCreditApproved").checked = Boolean(q.creditApproved);
    document.getElementById("qtTaxInvoiceNo").value = q.taxInvoiceNo !== "-" ? q.taxInvoiceNo : "";

    if (q.issueSig) this.drawDataUrlToCanvas("qtIssueCanvas", q.issueSig);
    else this.loadSignaturePreset("ISSUER", "qtIssueCanvas");
    if (q.checkSig) this.drawDataUrlToCanvas("qtCheckCanvas", q.checkSig);
    else this.loadSignaturePreset("CHECKER", "qtCheckCanvas");
    if (q.mgrSig) this.drawDataUrlToCanvas("qtMgrCanvas", q.mgrSig);
    else if (q.status === "APPROVED_BY_MANAGER") this.loadSignaturePreset("MANAGER", "qtMgrCanvas");
    else this.clearSignature("qtMgrCanvas");

    this.qtItems = JSON.parse(JSON.stringify(q.items || []));
    this.renderQtLines();
    this.updateQtApprovalBanner();
    this.updateQtAuditStrip(null);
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
      if (q.billingNoteReq) acctBadges.push(`<span class="badge b-amber">วางบิล: ${q.billingNoteNo}</span>`);
      if (q.paymentConfirmed) acctBadges.push(`<span class="badge b-green">ชำระแล้ว • Tax INV: ${q.taxInvoiceNo}</span>`);
      if (q.creditApproved || String(q.paymentTerm || "").includes("CREDIT")) acctBadges.push(`<span class="badge b-blue">เครดิต / ${q.paymentTerm}</span>`);
      if (!acctBadges.length) acctBadges.push(`<span class="badge b-gray">รอชำระ / ${q.paymentTerm || "NO CREDIT"}</span>`);

      const isPending = q.status === "PENDING_MANAGER_APPROVAL";
      const isWan = String(q.issueByName || "").toLowerCase().includes("wanwipha");
      const issuerAuditBadge = isWan
        ? `<span class="badge b-blue">ออกโดย: K.Wanwipha</span>`
        : (q.wanwiphaVerified
          ? `<span class="badge b-green">ออกโดย: ${q.issueByName} (K.Wanwipha ตรวจแล้ว)</span>`
          : `<span class="badge b-amber blink-alert">ออกโดย: ${q.issueByName} • รอ K.Wanwipha ตรวจ</span>`);
      const sentAuditBadge = q.sentToTarget
        ? `<span class="badge b-green">📤 ส่งให้ ${q.sentToTarget} แล้ว</span>`
        : ``;
      const statusBadge = (isPending
        ? `<span class="badge b-red blink-alert">🔔 รออนุมัติ / PENDING APPROVE</span>`
        : `<span class="badge b-green">✅ APPROVED</span>`) + `<div style="margin-top:3px;">${issuerAuditBadge} ${sentAuditBadge}</div>`;

      return `
        <tr>
          <td><strong>${q.qtNumber}</strong> <span class="badge ${q.qtRound === "QT-2" ? "b-purple" : "b-blue"}">${q.qtRound}</span><br/><span style="font-size:10.5px;color:var(--muted);">Ref: ${q.refDoc}</span></td>
          <td><strong>${q.serialNumber}</strong> (${q.model})<br/><span style="font-size:11px;">${q.customerName}</span></td>
          <td style="text-align:right;font-weight:700;">${Number(q.totals?.grand || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} ฿</td>
          <td>${statusBadge}</td>
          <td>${acctBadges.join(" ")}</td>
          <td style="display:flex;gap:4px;flex-wrap:wrap;">
            <button class="btn" style="padding:3px 7px;font-size:11px;" onclick="HTH_WORKFLOW.loadQuotationByNo('${q.qtNumber}')">✏️ Edit / Print</button>
            <button class="btn btn-navy" style="padding:3px 7px;font-size:11px;" onclick="HTH_DISPATCH.createQueueFromQuotationByNo('${q.qtNumber}')">🚐 ส่งคิวช่าง</button>
          </td>
        </tr>
      `;
    }).join("");
  },

  // ============================================================================
  // EXACT OFFICIAL HOSHIZAKI QUOTATION A4 PRINT TEMPLATE (HTH-BKK-2608121 STYLE)
  // ============================================================================
  printQuotationA4() {
    const ho = window.HTH_V2_CONFIG.HEAD_OFFICE;
    const qtNo = document.getElementById("qtNumber").value;
    const qtDate = document.getElementById("qtDate").value;
    const custCode = document.getElementById("qtCustomerCode").value || "AR00000000";
    const buyerTaxId = document.getElementById("qtBuyerTaxId").value || "-";
    const cust = document.getElementById("qtCustomer").value || "-";
    const contact = document.getElementById("qtContact").value || "-";
    const billing = document.getElementById("qtBilling").value || "-";
    const payTerm = document.getElementById("qtPaymentTerm").value || "NO CREDIT";
    const sn = document.getElementById("qtSn").value || "-";
    const model = document.getElementById("qtModel").value || "-";
    const siteName = document.getElementById("qtSiteName").value || cust;
    const reportNote = document.getElementById("qtReportNote").value || "";

    const issueBy = document.getElementById("qtIssueByName").value || "MS.WANWIPHA";
    const checkedBy = document.getElementById("qtCheckedByName").value || "MR.THANAKRIT CHANMOKONPANIT";
    const mgrName = document.getElementById("qtManagerName").value || "MR.THANAKRIT CHANMOKONPANIT";
    const isApproved = document.getElementById("qtStatus").value === "APPROVED_BY_MANAGER";

    const issueSigUrl = document.getElementById("qtIssueCanvas").toDataURL();
    const checkSigUrl = document.getElementById("qtCheckCanvas").toDataURL();
    const mgrSigUrl = document.getElementById("qtMgrCanvas").toDataURL();

    const totals = this.recalcQtTotals();
    const fmt = n => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Build 8-column official rows + filler rows to keep exact official A4 proportion
    const itemRows = this.qtItems.map((it, idx) => {
      const c = this.calcLineNet(it);
      const discStr = it.discVal > 0 ? (it.discType === "%" ? `${it.discVal}%` : fmt(it.discVal)) : "";
      return `
        <tr>
          <td style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:4px 6px;text-align:center;">${idx + 1}</td>
          <td style="border-right:1px solid #1e293b;padding:4px 6px;">${it.code}</td>
          <td style="border-right:1px solid #1e293b;padding:4px 6px;">${it.desc}</td>
          <td style="border-right:1px solid #1e293b;padding:4px 6px;text-align:right;">${fmt(it.unitPrice)}</td>
          <td style="border-right:1px solid #1e293b;padding:4px 6px;text-align:right;">${discStr}</td>
          <td style="border-right:1px solid #1e293b;padding:4px 6px;text-align:right;">${fmt(c.unitAfterDisc)}</td>
          <td style="border-right:1px solid #1e293b;padding:4px 6px;text-align:right;">${it.qty}</td>
          <td style="border-right:1px solid #1e293b;padding:4px 6px;text-align:right;">${fmt(c.net)}</td>
        </tr>
      `;
    }).join("");

    const emptyCount = Math.max(0, 9 - this.qtItems.length);
    const fillerRows = Array.from({ length: emptyCount }).map(() => `
      <tr>
        <td style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:3px 6px;">&nbsp;</td>
        <td style="border-right:1px solid #1e293b;padding:3px 6px;"></td>
        <td style="border-right:1px solid #1e293b;padding:3px 6px;"></td>
        <td style="border-right:1px solid #1e293b;padding:3px 6px;text-align:right;">-</td>
        <td style="border-right:1px solid #1e293b;padding:3px 6px;"></td>
        <td style="border-right:1px solid #1e293b;padding:3px 6px;"></td>
        <td style="border-right:1px solid #1e293b;padding:3px 6px;"></td>
        <td style="border-right:1px solid #1e293b;padding:3px 6px;text-align:right;">-</td>
      </tr>
    `).join("");

    const remarkLinesHtml = reportNote.split("\n").filter(Boolean).map(line =>
      `<div style="color:#dc2626;font-weight:bold;font-size:10px;">${line}</div>`
    ).join("");

    const penguinSvg = window.HTH_OFFICIAL_ASSETS
      ? `<img src="${window.HTH_OFFICIAL_ASSETS.LOGO_URI}" style="width:78px;height:78px;" />`
      : ``;

    const area = document.getElementById("a4PrintArea");
    area.style.display = "block";
    area.innerHTML = `
      <div style="padding:14px 18px;font-family:'Times New Roman',Tahoma,serif;color:#0f172a;background:#fff;max-width:820px;margin:0 auto;">
        <!-- Official Header -->
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:4px;">
          <div style="flex-shrink:0;">${penguinSvg}</div>
          <div style="flex:1;text-align:center;">
            <div style="font-size:17px;font-weight:bold;color:#1B365D;font-family:Tahoma,sans-serif;">${ho.companyEn}</div>
            <div style="font-size:9.5px;line-height:1.45;color:#1e293b;margin-top:2px;">
              ${ho.addressLine1}<br/>
              ${ho.addressLine2}<br/>
              ${ho.telFax}<br/>
              ${ho.taxId}
            </div>
          </div>
          <div style="width:78px;"></div>
        </div>

        <div style="text-align:center;font-size:14.5px;font-weight:bold;letter-spacing:0.6px;margin:4px 0 8px;">QUOTATION</div>

        <!-- Customer & Offer Block -->
        <div style="display:flex;justify-content:space-between;font-size:10.5px;line-height:1.45;margin-bottom:6px;">
          <div style="width:64%;">
            <div><span style="display:inline-block;width:95px;"></span><strong style="color:#0F6CBD;">${custCode}</strong></div>
            <div><span style="display:inline-block;width:95px;font-family:Tahoma,sans-serif;">ชื่อลูกค้า</span><strong style="color:#0F6CBD;">${cust}</strong></div>
            <div><span style="display:inline-block;width:95px;">Buyer Name :</span><strong style="color:#0F6CBD;">${buyerTaxId}</strong></div>
            <div><span style="display:inline-block;width:95px;">Contact Person :</span><strong style="color:#0F6CBD;">${contact}</strong></div>
            <div><span style="display:inline-block;width:95px;font-family:Tahoma,sans-serif;">ที่อยู่</span><strong style="color:#0F6CBD;">${billing}</strong></div>
            <div><span style="display:inline-block;width:95px;">Telephone No.</span><strong style="color:#0F6CBD;">${contact}</strong></div>
          </div>
          <div style="width:34%;">
            <div style="display:flex;justify-content:space-between;"><span>วันที่ / Date</span><strong>${qtDate}</strong></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:10px;"><span>Offer No.</span><strong>${qtNo}</strong></div>
            <div style="font-family:Tahoma,sans-serif;font-size:10px;">เงื่อนไขในการชำระเงิน</div>
            <div style="display:flex;justify-content:space-between;"><span>Payment term</span><strong style="color:#0F6CBD;">${payTerm}</strong></div>
          </div>
        </div>

        <!-- Red Model / Serial / Site Line -->
        <div style="color:#dc2626;font-weight:bold;font-size:10.5px;margin-bottom:4px;">
          MODEL : ${model} &nbsp;&nbsp; S/N : ${sn} &nbsp;/&nbsp; ${siteName}
        </div>

        <!-- Official 8-Column Quotation Table -->
        <table style="width:100%;border-collapse:collapse;font-size:10px;">
          <thead>
            <tr style="background:#f1f5f9;border-top:1.5px solid #1e293b;border-bottom:1.5px solid #1e293b;">
              <th style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:6px 4px;width:6%;">ITEM</th>
              <th style="border-right:1px solid #1e293b;padding:6px 4px;width:13%;">Part No.</th>
              <th style="border-right:1px solid #1e293b;padding:6px 4px;">DESCRIPTION</th>
              <th style="border-right:1px solid #1e293b;padding:6px 4px;width:11%;">UNIT PRICE<br/>(BAHT)</th>
              <th style="border-right:1px solid #1e293b;padding:6px 4px;width:9%;">DISCOUNT</th>
              <th style="border-right:1px solid #1e293b;padding:6px 4px;width:11%;">UNIT PRICE<br/>AFTER<br/>DISCOUNT</th>
              <th style="border-right:1px solid #1e293b;padding:6px 4px;width:9%;">QUANTITY<br/>(PCS)</th>
              <th style="border-right:1px solid #1e293b;padding:6px 4px;width:12%;">AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows}
            ${fillerRows}
            <tr>
              <td style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:4px;"></td>
              <td style="border-right:1px solid #1e293b;padding:4px;"></td>
              <td style="border-right:1px solid #1e293b;padding:4px 6px;">${remarkLinesHtml}</td>
              <td style="border-right:1px solid #1e293b;padding:4px;text-align:right;">-</td>
              <td style="border-right:1px solid #1e293b;padding:4px;"></td>
              <td style="border-right:1px solid #1e293b;padding:4px;"></td>
              <td style="border-right:1px solid #1e293b;padding:4px;"></td>
              <td style="border-right:1px solid #1e293b;padding:4px;text-align:right;">-</td>
            </tr>
            <!-- Totals Footer Rows -->
            <tr style="border-top:1.5px solid #1e293b;">
              <td colspan="4" rowspan="4" style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:6px;"></td>
              <td colspan="3" style="border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;padding:4px 6px;text-align:center;font-weight:bold;">SUB TOTAL</td>
              <td style="border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;padding:4px 6px;text-align:right;">${fmt(totals.netSum)}</td>
            </tr>
            <tr>
              <td colspan="3" style="border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;padding:4px 6px;text-align:center;">VAT 7%</td>
              <td style="border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;padding:4px 6px;text-align:right;">${fmt(totals.vat)}</td>
            </tr>
            <tr>
              <td colspan="3" style="border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;padding:4px 6px;text-align:center;font-weight:bold;">TOTAL</td>
              <td style="border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;padding:4px 6px;text-align:right;font-weight:bold;">${fmt(totals.totalWithVat)}</td>
            </tr>
            <tr>
              <td colspan="3" style="border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;padding:4px 6px;text-align:center;">WHT ${document.getElementById("qtWhtPercent")?.value || 0}%</td>
              <td style="border-right:1px solid #1e293b;border-bottom:1px solid #1e293b;padding:4px 6px;text-align:right;">${fmt(totals.whtAmt)}</td>
            </tr>
            <tr style="border-top:1px solid #1e293b;border-bottom:1.5px solid #1e293b;">
              <td style="border-left:1px solid #1e293b;padding:4px 6px;font-weight:bold;">THB</td>
              <td colspan="3" style="border-right:1px solid #1e293b;padding:4px 6px;"></td>
              <td colspan="3" style="border-right:1px solid #1e293b;padding:4px 6px;text-align:center;font-weight:bold;">GRAND TOTAL</td>
              <td style="border-right:1px solid #1e293b;padding:4px 6px;text-align:right;font-weight:bold;">${fmt(totals.grand)}</td>
            </tr>
          </tbody>
        </table>

        <!-- Bank & Ex-Warehouse Remark -->
        <div style="font-size:10px;margin:5px 0 12px;line-height:1.45;">
          <div><strong>Remark :</strong> &nbsp;&nbsp; ${ho.bankRemark}</div>
          <div style="padding-left:52px;">${ho.exWarehouseRemark}</div>
        </div>

        <!-- 3-Column Approval Sign-Off Box -->
        <table style="width:100%;border-collapse:collapse;font-size:10px;text-align:center;margin-bottom:10px;">
          <tr>
            <td style="border:1px solid #1e293b;padding:4px;width:25%;">Issue By</td>
            <td style="border:1px solid #1e293b;padding:4px;width:25%;">Checked By</td>
            <td style="border:1px solid #1e293b;padding:4px;width:50%;">Approved By</td>
          </tr>
          <tr>
            <td style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:4px;height:48px;">
              <img src="${issueSigUrl}" style="max-height:42px;max-width:120px;" />
            </td>
            <td style="border-right:1px solid #1e293b;padding:4px;height:48px;">
              <img src="${checkSigUrl}" style="max-height:42px;max-width:120px;" />
            </td>
            <td style="border-right:1px solid #1e293b;padding:4px;height:48px;">
              ${isApproved ? `<img src="${mgrSigUrl}" style="max-height:42px;max-width:140px;" />` : `<span style="color:#dc2626;font-weight:bold;">[รออนุมัติ / PENDING APPROVAL]</span>`}
            </td>
          </tr>
          <tr>
            <td style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:2px;">${issueBy}</td>
            <td style="border-right:1px solid #1e293b;padding:2px;">${checkedBy}</td>
            <td style="border-right:1px solid #1e293b;padding:2px;">${mgrName}</td>
          </tr>
          <tr style="border-bottom:1px solid #1e293b;">
            <td style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:3px;">${qtDate}</td>
            <td style="border-right:1px solid #1e293b;padding:3px;">${qtDate}</td>
            <td style="border-right:1px solid #1e293b;padding:3px;font-family:Tahoma,sans-serif;">ผู้มีอำนาจอนุมัติ / Authorized Signature</td>
          </tr>
        </table>

        <!-- Bottom-Right Customer Confirmation Box -->
        <div style="display:flex;justify-content:flex-end;">
          <table style="width:50%;border-collapse:collapse;font-size:10px;text-align:center;">
            <tr><td style="border:1px solid #1e293b;padding:4px;">Confirmed Purchase</td></tr>
            <tr>
              <td style="border-left:1px solid #1e293b;border-right:1px solid #1e293b;padding:22px 6px 4px;">
                ...........................................................................<br/>
                <span style="font-family:Tahoma,sans-serif;">ชื่อผู้สั่งซื้อ / Purchased Signature</span>
              </td>
            </tr>
            <tr><td style="border:1px solid #1e293b;padding:4px;text-align:left;padding-left:28%;">Date : .......................................</td></tr>
          </table>
        </div>
      </div>
    `;
    window.print();
    setTimeout(() => { area.style.display = "none"; }, 500);
  }
,

  async exportCurrentQtToExcel() {
    const rec = await this.saveQuotation();
    if (window.HTH_OFFICIAL_ASSETS) {
      window.HTH_OFFICIAL_ASSETS.exportQuotationExcel(rec);
    }
  }
};
