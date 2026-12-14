/**
 * HOSHIZAKI (THAILAND) — V2.2 Classic Single-Page Job Report & Linked Inspection/PM Reports
 * - Single-sheet classic layout for field technicians
 * - Customer & Technician signatures + Dual-Copy A4 PDF (Original Admin Copy + Customer Copy)
 * - Share summary to LINE, Email, Telegram
 * - 1-Click Link to Quotation Round 2 (QT-2)
 * - 1-Click Generate Inspection Report or PM Report from Job Report
 */
window.HTH_JOB = {
  selectedParts: [],
  photoTags: [],
  activeInspPmType: "INSPECTION", // INSPECTION | PM

  init() {
    this.resetJobReportForm();
    this.searchPartsForJob();
    this.initSignatureCanvas("jrCustCanvas");
    this.initSignatureCanvas("jrTechCanvas");
    this.renderJobReportsHistory();
    this.renderInspPmHistory();
  },

  resetJobReportForm() {
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById("jrId").value = "JOB-" + today.replace(/-/g, "") + "-" + Math.floor(100 + Math.random() * 899);
    document.getElementById("jrDate").value = today;
    document.getElementById("jrRefTicketQt").value = "";
    document.getElementById("jrSnInput").value = "";
    document.getElementById("jrModel").value = "";
    document.getElementById("jrWarranty").value = "";
    document.getElementById("jrDealer").value = "";
    document.getElementById("jrCustomer").value = "";
    document.getElementById("jrContactName").value = "";
    document.getElementById("jrPhone").value = "";
    document.getElementById("jrBillingInfo").value = "";
    document.getElementById("jrSymptom").value = "";
    document.getElementById("jrCause").value = "";
    document.getElementById("jrAction").value = "";
    document.getElementById("jrHighPsi").value = "";
    document.getElementById("jrLowPsi").value = "";
    document.getElementById("jrAmp").value = "";
    document.getElementById("jrVolt").value = "";
    document.getElementById("jrCycle").value = "";
    document.getElementById("jrFollowUpScope").value = "";
    document.getElementById("jrResultStatus").value = "COMPLETED_FIRST_VISIT";
    ["jrG1", "jrG2", "jrG3", "jrG4", "jrNoGround"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.checked = false;
    });
    this.selectedParts = [];
    this.photoTags = [];
    this.renderSelectedParts();
    document.getElementById("jrPhotoList").innerHTML = "";
    document.getElementById("jrSnAlert").innerHTML = "";
  },

  loadFromTicketById(tkId) {
    const tk = window.HTH_API.store.tickets.find(x => x.ticketId === tkId);
    if (tk) this.loadFromTicket(tk);
  },

  loadFromTicket(tk) {
    window.HTH_APP.switchView("jobreport");
    this.resetJobReportForm();
    document.getElementById("jrRefTicketQt").value = tk.ticketId;
    document.getElementById("jrSnInput").value = tk.serialNumber !== "-" ? tk.serialNumber : "";
    document.getElementById("jrModel").value = tk.model !== "-" ? tk.model : "";
    document.getElementById("jrDealer").value = tk.dealerName !== "-" ? tk.dealerName : "";
    document.getElementById("jrCustomer").value = tk.companyName !== "-" ? tk.companyName : tk.contactName;
    document.getElementById("jrContactName").value = tk.contactName !== "-" ? tk.contactName : "";
    document.getElementById("jrPhone").value = tk.phone !== "-" ? tk.phone : "";
    document.getElementById("jrBillingInfo").value = tk.billingInfo !== "-" ? tk.billingInfo : "";
    document.getElementById("jrSymptom").value = tk.symptom !== "-" ? tk.symptom : "";
    if (tk.serialNumber && tk.serialNumber !== "-") this.lookupSerial(tk.serialNumber);
    window.HTH_APP.toast(`📋 ดึงข้อมูลจากเคส ${tk.ticketId} เข้าสู่หน้า Job Report เรียบร้อย`);
  },

  dispatchFromQuotation(qtNo) {
    const q = window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo);
    if (!q) return;
    window.HTH_APP.switchView("jobreport");
    this.resetJobReportForm();
    document.getElementById("jrRefTicketQt").value = `${q.qtNumber} (Ref: ${q.refDoc})`;
    document.getElementById("jrSnInput").value = q.serialNumber !== "-" ? q.serialNumber : "";
    document.getElementById("jrModel").value = q.model !== "-" ? q.model : "";
    document.getElementById("jrDealer").value = q.dealerName !== "-" ? q.dealerName : "";
    document.getElementById("jrCustomer").value = q.customerName !== "-" ? q.customerName : "";
    document.getElementById("jrBillingInfo").value = q.billingInfo !== "-" ? q.billingInfo : "";
    document.getElementById("jrSymptom").value = q.reportNote !== "-" ? q.reportNote : "";
    if (Array.isArray(q.items)) {
      this.selectedParts = q.items.map(it => ({
        code: it.code || "PART",
        prefix: "QT",
        name: it.desc,
        qty: it.qty || 1
      }));
      this.renderSelectedParts();
    }
    window.HTH_APP.toast(`🚐 เปิดใบงาน Job Report จากใบเสนอราคา ${qtNo} เรียบร้อย`);
  },

  async lookupSerial(preset) {
    const input = document.getElementById("jrSnInput");
    const sn = (preset || input.value).trim().toUpperCase();
    if (!sn) return;
    input.value = sn;

    const alertBox = document.getElementById("jrSnAlert");
    alertBox.innerHTML = `<span style="color:var(--muted);">⏳ กำลังค้นหา S/N: ${sn}...</span>`;
    const results = await window.HTH_API.searchSerial(sn);
    if (!results.length) {
      alertBox.innerHTML = `<div style="background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;padding:6px 9px;border-radius:6px;font-weight:600;">⚠️ ไม่พบ S/N: ${sn} ในฐานข้อมูล (กรอกข้อมูลเครื่องด้วยตนเองได้)</div>`;
      return;
    }
    const r = results[0];
    document.getElementById("jrModel").value = r.model || "";
    document.getElementById("jrDealer").value = r.dealerName || "";
    document.getElementById("jrCustomer").value = r.customerName || "";
    document.getElementById("jrWarranty").value = `${r.warrantyEnd || "-"} (${r.status || "-"})`;

    const isHold = String(r.status || "").toUpperCase().includes("HOLD") || (r.damageHoldNotes && r.damageHoldNotes.length > 0);
    if (isHold) {
      const note = (r.damageHoldNotes && r.damageHoldNotes.join(" ; ")) || r.warehouseRemark;
      alertBox.innerHTML = `<div style="background:#fef2f2;border:1.5px solid #dc2626;color:#991b1b;padding:7px 9px;border-radius:6px;font-weight:700;">🚨 แจ้งเตือนเครื่องติดสถานะ HOLD / DAMAGE: ${note}</div>`;
    } else {
      alertBox.innerHTML = `<div style="background:#ecfdf5;border:1px solid #86efac;color:#15803d;padding:6px 9px;border-radius:6px;font-weight:600;">✅ ดึงข้อมูลเครื่อง ${r.serialNumber} (${r.model}) | ดีลเลอร์: ${r.dealerName}</div>`;
    }
    this.validateTelemetry();
  },

  validateTelemetry() {
    const model = document.getElementById("jrModel").value.trim().toUpperCase();
    const highPsi = parseFloat(document.getElementById("jrHighPsi").value);
    const lowPsi = parseFloat(document.getElementById("jrLowPsi").value);
    const volt = parseFloat(document.getElementById("jrVolt").value);
    const cycle = parseFloat(document.getElementById("jrCycle").value);

    const specs = window.HTH_V2_CONFIG.TELEMETRY_SPECS;
    let spec = specs.IM;
    if (model.startsWith("KM")) spec = specs.KM;
    else if (model.startsWith("FM") || model.startsWith("DCM")) spec = specs.FM;
    else if (model.startsWith("HR") || model.startsWith("HF") || model.startsWith("RT") || model.startsWith("FT")) spec = specs.HR;

    const warnings = [];
    if (!isNaN(highPsi) && (highPsi < spec.highPsi[0] || highPsi > spec.highPsi[1])) warnings.push(`High PSI (${highPsi}) นอกเกณฑ์ ${spec.highPsi[0]}–${spec.highPsi[1]}`);
    if (!isNaN(lowPsi) && (lowPsi < spec.lowPsi[0] || lowPsi > spec.lowPsi[1])) warnings.push(`Low PSI (${lowPsi}) นอกเกณฑ์ ${spec.lowPsi[0]}–${spec.lowPsi[1]}`);
    if (!isNaN(volt) && (volt < spec.volt[0] || volt > spec.volt[1])) warnings.push(`Volt (${volt}V) นอกเกณฑ์ ${spec.volt[0]}–${spec.volt[1]}V`);
    if (!isNaN(cycle) && cycle > spec.maxCycleMin) warnings.push(`Cycle (${cycle} นาที) เกิน ≤ ${spec.maxCycleMin} นาที`);

    const box = document.getElementById("jrTelemetryStatus");
    box.innerHTML = warnings.length
      ? `<span class="badge b-red">⚠️ พบค่าหลุดสเปก (${spec.label}): ${warnings.join(" | ")}</span>`
      : `<span class="badge b-green">✅ สเปกมาตรฐาน ${spec.label}: High ${spec.highPsi[0]}-${spec.highPsi[1]} PSI | Low ${spec.lowPsi[0]}-${spec.lowPsi[1]} PSI | Volt ${spec.volt[0]}-${spec.volt[1]}V | Cycle ≤ ${spec.maxCycleMin} นาที</span>`;
  },

  searchPartsForJob() {
    const pfx = document.getElementById("jrPartPrefix").value;
    const kw = document.getElementById("jrPartQuery").value.trim().toUpperCase();
    const list = window.HTH_API.cache.parts || [];
    const matches = list.filter(p => {
      const okPfx = !pfx || String(p.Part_Prefix || "").toUpperCase() === pfx;
      const okKw = !kw || `${p.Part_Code} ${p.Part_Name_TH}`.toUpperCase().includes(kw);
      return okPfx && okKw;
    }).slice(0, 10);

    const tbody = document.getElementById("jrPartSearchBody");
    if (!tbody) return;
    tbody.innerHTML = matches.length
      ? matches.map(p => `
          <tr>
            <td><strong>${p.Part_Code}</strong></td>
            <td><span class="badge b-blue">${p.Part_Prefix}</span></td>
            <td>${p.Part_Name_TH}</td>
            <td><button class="btn btn-primary" style="padding:3px 8px;font-size:11px;" onclick="HTH_JOB.addPart('${p.Part_Code}','${p.Part_Prefix}','${String(p.Part_Name_TH).replace(/'/g, "")}')">+ เลือก</button></td>
          </tr>
        `).join("")
      : `<tr><td colspan="4" style="color:var(--muted);text-align:center;">ไม่พบรายการอะไหล่</td></tr>`;
  },

  addPart(code, prefix, name) {
    const ex = this.selectedParts.find(x => x.code === code);
    if (ex) ex.qty += 1;
    else this.selectedParts.push({ code, prefix, name, qty: 1 });
    this.renderSelectedParts();
  },

  removePart(idx) {
    this.selectedParts.splice(idx, 1);
    this.renderSelectedParts();
  },

  renderSelectedParts() {
    const tbody = document.getElementById("jrSelectedPartsBody");
    if (!tbody) return;
    if (!this.selectedParts.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">ยังไม่มีรายการอะไหล่ (งดระบุราคาในใบ Job Report ตามนโยบายบริษัท)</td></tr>`;
      return;
    }
    tbody.innerHTML = this.selectedParts.map((p, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${p.code}</strong></td>
        <td>${p.name}</td>
        <td><input type="number" min="1" value="${p.qty}" style="width:60px;" onchange="HTH_JOB.selectedParts[${idx}].qty = Number(this.value || 1)" /></td>
        <td><button class="btn" style="padding:2px 6px;" onclick="HTH_JOB.removePart(${idx})">ลบ</button></td>
      </tr>
    `).join("");
  },

  addPhotoTag(tag) {
    this.photoTags.push({ tag, time: new Date().toLocaleTimeString("th-TH") });
    document.getElementById("jrPhotoList").innerHTML = this.photoTags.map(t =>
      `<span class="badge b-blue" style="margin:2px;">📷 ${t.tag} (${t.time})</span>`
    ).join("");
  },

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

  collectJobData() {
    return {
      jobId: document.getElementById("jrId").value.trim(),
      jobDate: document.getElementById("jrDate").value,
      refTicketQt: document.getElementById("jrRefTicketQt").value.trim() || "-",
      serialNumber: document.getElementById("jrSnInput").value.trim().toUpperCase() || "-",
      model: document.getElementById("jrModel").value.trim().toUpperCase() || "-",
      warranty: document.getElementById("jrWarranty").value.trim() || "-",
      dealerName: document.getElementById("jrDealer").value.trim() || "-",
      customerName: document.getElementById("jrCustomer").value.trim() || "-",
      contactName: document.getElementById("jrContactName").value.trim() || "-",
      phone: document.getElementById("jrPhone").value.trim() || "-",
      billingInfo: document.getElementById("jrBillingInfo").value.trim() || "-",
      technician: document.getElementById("jrTechSelect").value,
      symptom: document.getElementById("jrSymptom").value.trim() || "-",
      detectedCause: document.getElementById("jrCause").value.trim() || "-",
      actionTaken: document.getElementById("jrAction").value.trim() || "-",
      telemetry: {
        highPsi: document.getElementById("jrHighPsi").value || "-",
        lowPsi: document.getElementById("jrLowPsi").value || "-",
        amp: document.getElementById("jrAmp").value || "-",
        volt: document.getElementById("jrVolt").value || "-",
        cycle: document.getElementById("jrCycle").value || "-"
      },
      grounding: {
        g1: document.getElementById("jrG1").checked,
        g2: document.getElementById("jrG2").checked,
        g3: document.getElementById("jrG3").checked,
        g4: document.getElementById("jrG4").checked,
        noGround: document.getElementById("jrNoGround").checked
      },
      parts: JSON.parse(JSON.stringify(this.selectedParts)),
      photoTags: JSON.parse(JSON.stringify(this.photoTags)),
      resultStatus: document.getElementById("jrResultStatus").value,
      followUpScope: document.getElementById("jrFollowUpScope").value.trim() || "-",
      custSig: document.getElementById("jrCustCanvas").toDataURL(),
      techSig: document.getElementById("jrTechCanvas").toDataURL()
    };
  },

  async saveJobReport(nextAction) {
    const job = this.collectJobData();
    const idx = window.HTH_API.store.jobReports.findIndex(x => x.jobId === job.jobId);
    if (idx >= 0) window.HTH_API.store.jobReports[idx] = job;
    else window.HTH_API.store.jobReports.unshift(job);
    window.HTH_API.saveStore();
    this.renderJobReportsHistory();

    try {
      await window.HTH_API.postGas({
        action: "CREATE_JOB",
        jobId: job.jobId,
        serialNumber: job.serialNumber,
        model: job.model,
        dealerName: job.dealerName,
        customerName: job.customerName,
        technician: job.technician,
        scheduleDate: job.jobDate,
        status: job.resultStatus
      });
    } catch (e) {}

    if (nextAction === "LINK_QT2") {
      window.HTH_WORKFLOW.openQuotationFromJobReport(job);
    } else if (nextAction === "TO_INSPECTION") {
      this.openInspPmFromJob(job, "INSPECTION");
    } else if (nextAction === "TO_PM") {
      this.openInspPmFromJob(job, "PM");
    } else {
      window.HTH_APP.toast(`✅ บันทึก Job Report (${job.jobId}) ส่งเข้าส่วนกลาง Service Admin เรียบร้อย!`);
    }
  },

  loadJobReportById(jobId) {
    const j = window.HTH_API.store.jobReports.find(x => x.jobId === jobId);
    if (!j) return;
    window.HTH_APP.switchView("jobreport");
    document.getElementById("jrId").value = j.jobId;
    document.getElementById("jrDate").value = j.jobDate;
    document.getElementById("jrRefTicketQt").value = j.refTicketQt !== "-" ? j.refTicketQt : "";
    document.getElementById("jrSnInput").value = j.serialNumber !== "-" ? j.serialNumber : "";
    document.getElementById("jrModel").value = j.model !== "-" ? j.model : "";
    document.getElementById("jrWarranty").value = j.warranty !== "-" ? j.warranty : "";
    document.getElementById("jrDealer").value = j.dealerName !== "-" ? j.dealerName : "";
    document.getElementById("jrCustomer").value = j.customerName !== "-" ? j.customerName : "";
    document.getElementById("jrContactName").value = j.contactName !== "-" ? j.contactName : "";
    document.getElementById("jrPhone").value = j.phone !== "-" ? j.phone : "";
    document.getElementById("jrBillingInfo").value = j.billingInfo !== "-" ? j.billingInfo : "";
    document.getElementById("jrTechSelect").value = j.technician;
    document.getElementById("jrSymptom").value = j.symptom !== "-" ? j.symptom : "";
    document.getElementById("jrCause").value = j.detectedCause !== "-" ? j.detectedCause : "";
    document.getElementById("jrAction").value = j.actionTaken !== "-" ? j.actionTaken : "";
    document.getElementById("jrHighPsi").value = j.telemetry?.highPsi !== "-" ? j.telemetry.highPsi : "";
    document.getElementById("jrLowPsi").value = j.telemetry?.lowPsi !== "-" ? j.telemetry.lowPsi : "";
    document.getElementById("jrAmp").value = j.telemetry?.amp !== "-" ? j.telemetry.amp : "";
    document.getElementById("jrVolt").value = j.telemetry?.volt !== "-" ? j.telemetry.volt : "";
    document.getElementById("jrCycle").value = j.telemetry?.cycle !== "-" ? j.telemetry.cycle : "";
    document.getElementById("jrResultStatus").value = j.resultStatus;
    document.getElementById("jrFollowUpScope").value = j.followUpScope !== "-" ? j.followUpScope : "";
    this.selectedParts = JSON.parse(JSON.stringify(j.parts || []));
    this.renderSelectedParts();
    window.HTH_APP.toast(`📂 โหลด Job Report ${jobId} เรียบร้อย`);
  },

  renderJobReportsHistory() {
    const tbody = document.getElementById("jrHistoryBody");
    if (!tbody) return;
    const list = window.HTH_API.store.jobReports;
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="color:var(--muted);text-align:center;">ยังไม่มีประวัติ Job Report ที่บันทึก</td></tr>`;
      return;
    }
    tbody.innerHTML = list.slice(0, 25).map(j => `
      <tr>
        <td><strong>${j.jobId}</strong><br/><span style="font-size:10.5px;color:var(--muted);">${j.jobDate}</span></td>
        <td><strong>${j.serialNumber}</strong> (${j.model})<br/><span style="font-size:11px;">${j.customerName}</span></td>
        <td>${j.technician}</td>
        <td><span class="badge ${j.resultStatus === "NEED_QT2" ? "b-purple" : "b-green"}">${j.resultStatus === "NEED_QT2" ? "ต้องเสนอราคารอบ 2 (QT-2)" : "ซ่อมจบหน้างาน"}</span></td>
        <td style="display:flex;gap:4px;flex-wrap:wrap;">
          <button class="btn" style="padding:3px 7px;font-size:11px;" onclick="HTH_JOB.loadJobReportById('${j.jobId}')">เปิดดู</button>
          <button class="btn btn-purple" style="padding:3px 7px;font-size:11px;" onclick="HTH_WORKFLOW.openQuotationFromJobReport(HTH_API.store.jobReports.find(x=>x.jobId==='${j.jobId}'))">➡️ ออก QT-2</button>
          <button class="btn btn-primary" style="padding:3px 7px;font-size:11px;" onclick="HTH_JOB.openInspPmFromJob(HTH_API.store.jobReports.find(x=>x.jobId==='${j.jobId}'),'INSPECTION')">📋 Insp</button>
          <button class="btn btn-green" style="padding:3px 7px;font-size:11px;" onclick="HTH_JOB.openInspPmFromJob(HTH_API.store.jobReports.find(x=>x.jobId==='${j.jobId}'),'PM')">✨ PM</button>
        </td>
      </tr>
    `).join("");
  },

  buildJobSheetHtml(job, copyBadgeText, copyColor) {
    const partsRows = job.parts.length
      ? job.parts.map((p, i) => `<tr><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${i+1}</td><td style="border:1px solid #cbd5e1;padding:4px;">${p.code}</td><td style="border:1px solid #cbd5e1;padding:4px;">${p.name}</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${p.qty}</td></tr>`).join("")
      : `<tr><td colspan="4" style="border:1px solid #cbd5e1;padding:5px;text-align:center;color:#64748b;">ไม่มีรายการเปลี่ยนอะไหล่ (งดระบุราคา)</td></tr>`;

    return `
      <div style="border:2px solid #1B365D;padding:15px;font-family:Tahoma,sans-serif;color:#0f172a;background:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1B365D;padding-bottom:7px;margin-bottom:8px;">
          <div>
            <h2 style="margin:0;color:#1B365D;font-size:15.5px;">HOSHIZAKI (THAILAND) LIMITED</h2>
            <div style="font-size:11px;color:#475569;">ใบรายงานการบริการและซ่อมบำรุง / FIELD SERVICE JOB REPORT</div>
          </div>
          <div style="text-align:right;font-size:11px;">
            <span style="display:inline-block;padding:2px 8px;border-radius:4px;background:${copyColor};color:#fff;font-weight:bold;margin-bottom:3px;">${copyBadgeText}</span><br/>
            <strong>JOB NO:</strong> ${job.jobId} | <strong>DATE:</strong> ${job.jobDate}
          </div>
        </div>
        ${job.grounding.noGround ? `<div style="background:#fee2e2;border:1px solid #dc2626;color:#991b1b;padding:5px 8px;font-weight:bold;font-size:11px;margin-bottom:7px;">⚠️ คำเตือนความปลอดภัย: พบหน้างานไม่มีสายดิน (No Ground) แจ้งลูกค้าดำเนินการติดตั้งสายดินเพื่อความปลอดภัย</div>` : ""}
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:8px;">
          <tr><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;width:18%;"><strong>ลูกค้า / ร้าน:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;width:32%;">${job.customerName}</td><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;width:18%;"><strong>Serial No.:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;width:32%;">${job.serialNumber}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>ตัวแทนจำหน่าย:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.dealerName}</td><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>รุ่นเครื่อง (Model):</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.model}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>ผู้ติดต่อ / โทร:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.contactName} (${job.phone})</td><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>ช่างผู้รับผิดชอบ:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.technician}</td></tr>
        </table>
        <div style="border:1px solid #cbd5e1;padding:7px;font-size:11px;margin-bottom:8px;line-height:1.45;">
          <div><strong>1. อาการเสียที่ได้รับแจ้ง (Symptom):</strong> ${job.symptom}</div>
          <div><strong>2. ผลการตรวจเช็ก (Detected Cause):</strong> ${job.detectedCause}</div>
          <div><strong>3. การแก้ไขปัญหา (Action Taken):</strong> ${job.actionTaken}</div>
          <div style="margin-top:4px;padding-top:4px;border-top:1px dashed #cbd5e1;">
            <strong>ค่าตรวจวัด (Telemetry):</strong> High ${job.telemetry.highPsi} PSI | Low ${job.telemetry.lowPsi} PSI | Amp ${job.telemetry.amp}A | Volt ${job.telemetry.volt}V | Cycle ${job.telemetry.cycle} นาที
            &nbsp;|&nbsp; <strong>สายดิน 4 จุด:</strong> ${[job.grounding.g1?"L-N":"",job.grounding.g2?"N-G":"",job.grounding.g3?"Ground":"",job.grounding.g4?"Breaker":""].filter(Boolean).join(", ") || "ตรวจสอบแล้ว"}
          </div>
          ${job.followUpScope !== "-" ? `<div style="margin-top:4px;color:#6d28d9;"><strong>งานเพิ่มเติม / เสนอราคารอบ 2 (QT-2 Scope):</strong> ${job.followUpScope}</div>` : ""}
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:10px;">
          <thead><tr style="background:#f8fafc;"><th style="border:1px solid #cbd5e1;padding:4px;width:8%;">#</th><th style="border:1px solid #cbd5e1;padding:4px;width:24%;">รหัสอะไหล่</th><th style="border:1px solid #cbd5e1;padding:4px;">รายการอะไหล่ (งดระบุราคา)</th><th style="border:1px solid #cbd5e1;padding:4px;width:12%;">จำนวน</th></tr></thead>
          <tbody>${partsRows}</tbody>
        </table>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;text-align:center;font-size:11px;margin-top:10px;">
          <div><img src="${job.custSig}" style="height:48px;border-bottom:1px solid #94a3b8;" /><br/>ลายเซ็นลูกค้า (Customer Signature)</div>
          <div><img src="${job.techSig}" style="height:48px;border-bottom:1px solid #94a3b8;" /><br/>ลายเซ็นช่างบริการ (Technician Signature)</div>
        </div>
      </div>
    `;
  },

  printDualCopyJobReport() {
    const job = this.collectJobData();
    const area = document.getElementById("a4PrintArea");
    area.style.display = "block";
    area.innerHTML = `
      <div class="page-break-after">
        ${this.buildJobSheetHtml(job, "ต้นฉบับ (ORIGINAL — สำหรับบริษัท / Service Admin)", "#1B365D")}
      </div>
      <div>
        ${this.buildJobSheetHtml(job, "สำเนา (CUSTOMER COPY — สำหรับลูกค้าเก็บไว้)", "#0F6CBD")}
      </div>
    `;
    window.print();
    setTimeout(() => { area.style.display = "none"; }, 500);
  },

  shareJobSummary(channel) {
    const job = this.collectJobData();
    const partsTxt = job.parts.length ? job.parts.map(p => `${p.code} x${p.qty}`).join(", ") : "ไม่มี";
    const summary = [
      `❄️ HOSHIZAKI JOB REPORT (${job.jobId})`,
      `• วันที่: ${job.jobDate} | ช่าง: ${job.technician}`,
      `• S/N: ${job.serialNumber} | รุ่น: ${job.model}`,
      `• ลูกค้า: ${job.customerName} (ดีลเลอร์: ${job.dealerName})`,
      `• อาการ/ผลตรวจ: ${job.symptom} -> ${job.detectedCause}`,
      `• การแก้ไข: ${job.actionTaken}`,
      `• อะไหล่ (งดราคา): ${partsTxt}`,
      `• สถานะ: ${job.resultStatus === "NEED_QT2" ? "ส่งต่อ Service Admin ออกใบเสนอราคารอบ 2 (QT-2)" : "ดำเนินการเสร็จสมบูรณ์"}`
    ].join("\n");

    if (navigator.clipboard) navigator.clipboard.writeText(summary).catch(() => {});

    if (channel === "EMAIL") {
      const subj = encodeURIComponent(`[HOSHIZAKI Job Report] ${job.jobId} — S/N ${job.serialNumber} (${job.model})`);
      const body = encodeURIComponent(summary);
      window.open(`mailto:?subject=${subj}&body=${body}`, "_blank");
    } else if (channel === "LINE") {
      window.open(`https://line.me/R/msg/text/?${encodeURIComponent(summary)}`, "_blank");
    } else if (channel === "TELEGRAM") {
      window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(summary)}`, "_blank");
    }
    window.HTH_APP.toast(`📤 เตรียมแชร์ Job Report (${job.jobId}) ผ่าน ${channel} และคัดลอกข้อความแล้ว!`);
  },

  // ============================================================================
  // STEP 4: LINKED INSPECTION REPORT & PM REPORT (PULLED FROM JOB REPORT)
  // ============================================================================
  openInspPmFromJob(job, reportType) {
    window.HTH_APP.switchView("insp_pm");
    this.setInspPmType(reportType);
    const today = new Date().toISOString().slice(0, 10);
    const pfx = reportType === "PM" ? "PM-" : "INSP-";
    document.getElementById("ipDocId").value = pfx + today.replace(/-/g, "") + "-" + Math.floor(100 + Math.random() * 899);
    document.getElementById("ipDate").value = today;
    document.getElementById("ipRefJobId").value = job.jobId;
    document.getElementById("ipSn").value = job.serialNumber;
    document.getElementById("ipModel").value = job.model;
    document.getElementById("ipDealer").value = job.dealerName;
    document.getElementById("ipCustomer").value = job.customerName;
    document.getElementById("ipTech").value = job.technician;
    document.getElementById("ipFindings").value =
      `ดึงข้อมูลจาก Job Report: ${job.jobId} | อาการ: ${job.symptom} | สาเหตุ: ${job.detectedCause} | การแก้ไข: ${job.actionTaken} | Telemetry: High ${job.telemetry?.highPsi || "-"} / Low ${job.telemetry?.lowPsi || "-"} PSI, ${job.telemetry?.amp || "-"}A, ${job.telemetry?.volt || "-"}V`;
    window.HTH_APP.toast(`✅ ดึงข้อมูลจาก ${job.jobId} มาสร้าง ${reportType === "PM" ? "PM Report" : "Inspection Report"} เรียบร้อย!`);
  },

  pullSelectedJobIntoInspPm() {
    const selId = document.getElementById("ipJobSelector").value;
    const job = window.HTH_API.store.jobReports.find(x => x.jobId === selId);
    if (!job) {
      window.HTH_APP.toast("⚠️ กรุณาเลือกเลขที่ Job Report ที่ต้องการดึงข้อมูล");
      return;
    }
    this.openInspPmFromJob(job, this.activeInspPmType);
  },

  setInspPmType(type) {
    this.activeInspPmType = type;
    document.getElementById("ipTypeInspBtn").classList.toggle("active", type === "INSPECTION");
    document.getElementById("ipTypePmBtn").classList.toggle("active", type === "PM");
    document.getElementById("ipInspectionSection").style.display = type === "INSPECTION" ? "block" : "none";
    document.getElementById("ipPmSection").style.display = type === "PM" ? "block" : "none";
  },

  saveInspPmReport() {
    const docId = document.getElementById("ipDocId").value.trim();
    const rec = {
      docId: docId,
      reportType: this.activeInspPmType,
      docDate: document.getElementById("ipDate").value,
      refJobId: document.getElementById("ipRefJobId").value.trim() || "-",
      serialNumber: document.getElementById("ipSn").value.trim().toUpperCase() || "-",
      model: document.getElementById("ipModel").value.trim().toUpperCase() || "-",
      dealerName: document.getElementById("ipDealer").value.trim() || "-",
      customerName: document.getElementById("ipCustomer").value.trim() || "-",
      technician: document.getElementById("ipTech").value.trim() || "-",
      findings: document.getElementById("ipFindings").value.trim() || "-",
      inspCondition: document.getElementById("ipInspCondition").value,
      pmChecklist: {
        condenser: document.getElementById("pmC1").checked,
        evaporator: document.getElementById("pmC2").checked,
        waterTank: document.getElementById("pmC3").checked,
        drainLine: document.getElementById("pmC4").checked,
        sanitize: document.getElementById("pmC5").checked,
        nextPmDate: document.getElementById("pmNextDate").value || "-"
      }
    };
    const idx = window.HTH_API.store.inspPmReports.findIndex(x => x.docId === docId);
    if (idx >= 0) window.HTH_API.store.inspPmReports[idx] = rec;
    else window.HTH_API.store.inspPmReports.unshift(rec);
    window.HTH_API.saveStore();
    this.renderInspPmHistory();
    window.HTH_APP.toast(`✅ บันทึก ${rec.reportType === "PM" ? "PM Report" : "Inspection Report"} (${docId}) เรียบร้อย!`);
  },

  renderInspPmHistory() {
    const sel = document.getElementById("ipJobSelector");
    if (sel) {
      const jobs = window.HTH_API.store.jobReports;
      sel.innerHTML = jobs.length
        ? jobs.map(j => `<option value="${j.jobId}">${j.jobId} — S/N: ${j.serialNumber} (${j.model}) | ${j.customerName}</option>`).join("")
        : `<option value="">-- ยังไม่มี Job Report (เปิดใบงานในเมนู 3 ก่อน) --</option>`;
    }

    const tbody = document.getElementById("ipHistoryBody");
    if (!tbody) return;
    const list = window.HTH_API.store.inspPmReports;
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">ยังไม่มีประวัติ Inspection / PM Report</td></tr>`;
      return;
    }
    tbody.innerHTML = list.slice(0, 20).map(r => `
      <tr>
        <td><strong>${r.docId}</strong> <span class="badge ${r.reportType === "PM" ? "b-green" : "b-blue"}">${r.reportType}</span></td>
        <td>อ้างอิง: <strong>${r.refJobId}</strong></td>
        <td><strong>${r.serialNumber}</strong> (${r.model})</td>
        <td>${r.customerName}</td>
        <td>${r.docDate}</td>
      </tr>
    `).join("");
  },

  printInspPmA4() {
    const docId = document.getElementById("ipDocId").value;
    const isPm = this.activeInspPmType === "PM";
    const title = isPm ? "PREVENTIVE MAINTENANCE & BIG CLEANING REPORT (PM REPORT)" : "MACHINE INSPECTION REPORT (ใบตรวจเช็กสภาพเครื่อง)";
    const area = document.getElementById("a4PrintArea");
    area.style.display = "block";
    area.innerHTML = `
      <div style="border:2px solid #1B365D;padding:18px;font-family:Tahoma,sans-serif;color:#0f172a;">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1B365D;padding-bottom:8px;margin-bottom:10px;">
          <div>
            <h2 style="margin:0;color:#1B365D;font-size:15.5px;">HOSHIZAKI (THAILAND) LIMITED</h2>
            <div style="font-size:11.5px;color:#475569;">${title}</div>
          </div>
          <div style="text-align:right;font-size:11.5px;">
            <div><strong>DOC NO:</strong> ${docId}</div>
            <div><strong>REF JOB:</strong> ${document.getElementById("ipRefJobId").value || "-"}</div>
            <div><strong>DATE:</strong> ${document.getElementById("ipDate").value}</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:10px;">
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;width:20%;"><strong>ลูกค้า / ร้าน:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;width:30%;">${document.getElementById("ipCustomer").value}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;width:20%;"><strong>Serial No.:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;width:30%;">${document.getElementById("ipSn").value} (${document.getElementById("ipModel").value})</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ตัวแทนจำหน่าย:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${document.getElementById("ipDealer").value}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ช่างผู้ตรวจ:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${document.getElementById("ipTech").value}</td></tr>
        </table>
        <div style="border:1px solid #cbd5e1;padding:8px;font-size:11.5px;margin-bottom:10px;line-height:1.5;">
          <div><strong>สรุปผลการตรวจเช็กจากหน้างาน (Linked Findings):</strong> ${document.getElementById("ipFindings").value}</div>
          ${isPm
            ? `<div style="margin-top:6px;"><strong>รายการ PM Before / After:</strong> ล้างคอยล์ร้อน (${document.getElementById("pmC1").checked?"✓":"-"}), ล้างแผงทำน้ำแข็ง (${document.getElementById("pmC2").checked?"✓":"-"}), ล้างถังเก็บน้ำแข็ง (${document.getElementById("pmC3").checked?"✓":"-"}), ล้างท่อน้ำทิ้ง (${document.getElementById("pmC4").checked?"✓":"-"}), ฆ่าเชื้อ Sanitize (${document.getElementById("pmC5").checked?"✓":"-"}) | นัด PM ครั้งถัดไป: ${document.getElementById("pmNextDate").value || "-"}</div>`
            : `<div style="margin-top:6px;"><strong>ผลประเมินสภาพเครื่อง (Inspection Verdict):</strong> ${document.getElementById("ipInspCondition").value}</div>`
          }
        </div>
      </div>
    `;
    window.print();
    setTimeout(() => { area.style.display = "none"; }, 500);
  }
};
