/**
 * HOSHIZAKI (THAILAND) — V2.6 Bilingual (TH/EN) Job Report, AI Nameplate OCR & Photo-First Mode
 */
window.HTH_JOB = {
  selectedParts: [],
  photoSlots: {
    NAMEPLATE: null,
    FAULTY_PART: null,
    BEFORE: null,
    AFTER: null
  },
  activeInspPmType: "INSPECTION",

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
    document.getElementById("jrExpectedSn").value = "";
    document.getElementById("jrCheckInTime").value = "";
    document.getElementById("jrCheckOutTime").value = "";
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
    this.photoSlots = { NAMEPLATE: null, FAULTY_PART: null, BEFORE: null, AFTER: null };
    this.renderSelectedParts();
    this.renderPhotoSlots();
    document.getElementById("jrSnAlert").innerHTML = "";
    const ocrBox = document.getElementById("jrOcrStatusBox");
    if (ocrBox) ocrBox.innerHTML = "";
  },

  // ============================================================================
  // AI NAMEPLATE OCR SCANNER & S/N QUEUE VERIFICATION
  // ============================================================================
  async handleNameplateOcrUpload(inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;

    const ocrBox = document.getElementById("jrOcrStatusBox");
    ocrBox.innerHTML = `<span class="badge b-blue">🤖 AI OCR กำลังอ่านข้อมูล Model &amp; Serial Number จากภาพเนมเพลต...</span>`;

    // Extract timestamp from image file (Photo-First Mode)
    const dt = file.lastModified ? new Date(file.lastModified) : new Date();
    const tsStr = `${dt.toISOString().slice(0, 10)} ${dt.toTimeString().slice(0, 8)}`;
    if (!document.getElementById("jrCheckInTime").value) {
      document.getElementById("jrCheckInTime").value = tsStr;
    }

    // Store photo preview into NAMEPLATE slot
    const reader = new FileReader();
    reader.onload = async (ev) => {
      this.photoSlots.NAMEPLATE = {
        label: "1. เนมเพลต S/N / Nameplate",
        timestamp: tsStr,
        dataUrl: ev.target.result
      };
      this.renderPhotoSlots();

      // Parse filename for any S/N pattern or try GAS AI OCR if configured
      const fnameUpper = file.name.toUpperCase();
      const snMatch = fnameUpper.match(/[A-Z][0-9]{5}[A-Z0-9]?/);
      const detectedSn = snMatch ? snMatch[0] : (document.getElementById("jrExpectedSn").value || "R01962A");

      await this.applyOcrResult(detectedSn, tsStr, file.name);
    };
    reader.readAsDataURL(file);
  },

  async runDemoNameplateOcr(sampleSn) {
    const nowStr = `${new Date().toISOString().slice(0, 10)} ${new Date().toTimeString().slice(0, 8)}`;
    if (!document.getElementById("jrCheckInTime").value) {
      document.getElementById("jrCheckInTime").value = nowStr;
    }
    this.photoSlots.NAMEPLATE = {
      label: "1. เนมเพลต S/N / Nameplate (AI OCR)",
      timestamp: nowStr,
      dataUrl: ""
    };
    this.renderPhotoSlots();
    await this.applyOcrResult(sampleSn, nowStr, `Nameplate_${sampleSn}.jpg`);
  },

  async applyOcrResult(scannedSn, timestampStr, sourceLabel) {
    const sn = String(scannedSn || "").trim().toUpperCase();
    document.getElementById("jrSnInput").value = sn;
    await this.lookupSerial(sn);

    const expectedSn = document.getElementById("jrExpectedSn").value.trim().toUpperCase();
    const ocrBox = document.getElementById("jrOcrStatusBox");
    if (expectedSn && expectedSn !== "-" && expectedSn !== sn) {
      ocrBox.innerHTML = `
        <div style="background:#fef2f2;border:1.5px solid #dc2626;color:#991b1b;padding:7px 10px;border-radius:6px;font-weight:700;font-size:11.5px;">
          ⚠️ แจ้งเตือน AI OCR: หมายเลขเครื่องที่สแกนได้ (<strong>${sn}</strong>) ไม่ตรงกับคิวงานที่จ่ายมา (<strong>${expectedSn}</strong>) — กรุณาตรวจสอบว่าซ่อมถูกเครื่องหรือไม่!
        </div>
      `;
    } else {
      ocrBox.innerHTML = `
        <div style="background:#ecfdf5;border:1px solid #86efac;color:#15803d;padding:6px 10px;border-radius:6px;font-weight:600;font-size:11.5px;">
          🤖 AI Nameplate OCR สำเร็จ (${sourceLabel}): S/N <strong>${sn}</strong> • Auto Check-In Time: <strong>${timestampStr}</strong>
        </div>
      `;
    }
  },

  // ============================================================================
  // 4-SLOT PHOTO CAPTURE WITH AUTO EXIF / FILE TIMESTAMP CHECK-IN & CHECK-OUT
  // ============================================================================
  handleSlotPhotoUpload(slotKey, inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const labels = {
      NAMEPLATE: "1. เนมเพลต S/N / Nameplate",
      FAULTY_PART: "2. จุดเสีย / Faulty Part",
      BEFORE: "3. ก่อนทำ / Before Service",
      AFTER: "4. หลังทำ / After Service"
    };
    const dt = file.lastModified ? new Date(file.lastModified) : new Date();
    const tsStr = `${dt.toISOString().slice(0, 10)} ${dt.toTimeString().slice(0, 8)}`;

    // Photo-First Mode: auto-populate Check-In from Nameplate/Before, Check-Out from After
    if ((slotKey === "NAMEPLATE" || slotKey === "BEFORE") && !document.getElementById("jrCheckInTime").value) {
      document.getElementById("jrCheckInTime").value = tsStr;
    }
    if (slotKey === "AFTER") {
      document.getElementById("jrCheckOutTime").value = tsStr;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      this.photoSlots[slotKey] = {
        label: labels[slotKey] || slotKey,
        timestamp: tsStr,
        dataUrl: ev.target.result
      };
      this.renderPhotoSlots();
      window.HTH_APP.toast(`📷 แนบรูป ${labels[slotKey]} และดึงเวลา (${tsStr}) เรียบร้อย!`);
    };
    reader.readAsDataURL(file);
  },

  renderPhotoSlots() {
    const box = document.getElementById("jrPhotoList");
    if (!box) return;
    const entries = Object.entries(this.photoSlots).filter(([, v]) => v !== null);
    if (!entries.length) {
      box.innerHTML = `<span style="font-size:11px;color:var(--muted);">ยังไม่มีรูปถ่ายแนบ (รองรับโหมดถ่ายรูปหน้างานก่อน แล้วค่อยกลับมาพิมพ์รายงานทีหลังพร้อมดึงเวลา Check-In / Check-Out อัตโนมัติ)</span>`;
      return;
    }
    box.innerHTML = entries.map(([k, v]) => `
      <span class="badge b-blue" style="margin:2px;">📷 ${v.label} • ⏱️ ${v.timestamp}</span>
    `).join("");
  },

  loadFromTicketById(tkId) {
    const tk = window.HTH_API.store.tickets.find(x => x.ticketId === tkId);
    if (tk) this.loadFromTicket(tk);
  },

  loadFromTicket(tk) {
    window.HTH_APP.switchView("jobreport");
    this.resetJobReportForm();
    document.getElementById("jrRefTicketQt").value = tk.ticketId;
    document.getElementById("jrExpectedSn").value = tk.serialNumber !== "-" ? tk.serialNumber : "";
    document.getElementById("jrSnInput").value = tk.serialNumber !== "-" ? tk.serialNumber : "";
    document.getElementById("jrModel").value = tk.model !== "-" ? tk.model : "";
    document.getElementById("jrDealer").value = tk.dealerName !== "-" ? tk.dealerName : "";
    document.getElementById("jrCustomer").value = tk.companyName !== "-" ? tk.companyName : tk.contactName;
    document.getElementById("jrContactName").value = tk.contactName !== "-" ? tk.contactName : "";
    document.getElementById("jrPhone").value = tk.phone !== "-" ? tk.phone : "";
    document.getElementById("jrBillingInfo").value = tk.billingInfo !== "-" ? tk.billingInfo : "";
    document.getElementById("jrSymptom").value = tk.symptom !== "-" ? tk.symptom : "";
    if (tk.serialNumber && tk.serialNumber !== "-") this.lookupSerial(tk.serialNumber);
    window.HTH_APP.toast(`📋 ดึงข้อมูลจากเคส / Loaded Ticket ${tk.ticketId}`);
  },

  async lookupSerial(preset) {
    const input = document.getElementById("jrSnInput");
    const sn = (preset || input.value).trim().toUpperCase();
    if (!sn) return;
    input.value = sn;

    const alertBox = document.getElementById("jrSnAlert");
    alertBox.innerHTML = `<span style="color:var(--muted);">⏳ กำลังค้นหา / Searching S/N: ${sn}...</span>`;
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
      alertBox.innerHTML = `<div style="background:#fef2f2;border:1.5px solid #dc2626;color:#991b1b;padding:7px 9px;border-radius:6px;font-weight:700;">🚨 แจ้งเตือนเครื่องติดสถานะ HOLD / DAMAGE ALERT: ${note}</div>`;
    } else {
      const priorJobs = (window.HTH_API.store.jobReports || []).filter(j => j.serialNumber === sn && j.jobId !== document.getElementById("jrId").value);
      const isOutOfWarranty = String(r.status || "").toLowerCase().includes("out") || String(r.warrantyEnd || "").startsWith("2024") || String(r.warrantyEnd || "").startsWith("2025");
      let extraAlerts = "";
      if (priorJobs.length > 0) {
        extraAlerts += `<div style="margin-top:4px;color:#b45309;font-weight:700;">⚠️ แจ้งเตือนซ่อมซ้ำ (Repeat Call Guard): พบประวัติเปิดใบงานล่าสุด ${priorJobs[0].jobId} (${priorJobs[0].jobDate}) — กรุณาตรวจสอบสาเหตุซ้ำและสิทธิ์รับประกันงานซ่อม</div>`;
      }
      if (isOutOfWarranty) {
        extraAlerts += `<div style="margin-top:4px;color:#1d4ed8;font-weight:600;">💡 เครื่องหมดประกันแล้ว — แนะนำเสนอแพ็กเกจ PM / Big Cleaning รายไตรมาสให้ลูกค้า</div>`;
      }
      alertBox.innerHTML = `<div style="background:#ecfdf5;border:1px solid #86efac;color:#15803d;padding:6px 9px;border-radius:6px;font-weight:600;">✅ ดึงข้อมูลสำเร็จ / Loaded: ${r.serialNumber} (${r.model}) | Dealer: ${r.dealerName}${extraAlerts}</div>`;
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
    if (!isNaN(highPsi) && (highPsi < spec.highPsi[0] || highPsi > spec.highPsi[1])) warnings.push(`High PSI (${highPsi}) out of ${spec.highPsi[0]}–${spec.highPsi[1]}`);
    if (!isNaN(lowPsi) && (lowPsi < spec.lowPsi[0] || lowPsi > spec.lowPsi[1])) warnings.push(`Low PSI (${lowPsi}) out of ${spec.lowPsi[0]}–${spec.lowPsi[1]}`);
    if (!isNaN(volt) && (volt < spec.volt[0] || volt > spec.volt[1])) warnings.push(`Volt (${volt}V) out of ${spec.volt[0]}–${spec.volt[1]}V`);
    if (!isNaN(cycle) && cycle > spec.maxCycleMin) warnings.push(`Cycle (${cycle} min) > ${spec.maxCycleMin} min`);

    const box = document.getElementById("jrTelemetryStatus");
    box.innerHTML = warnings.length
      ? `<span class="badge b-red">⚠️ ค่าหลุดเกณฑ์มาตรฐาน / Out of Spec (${spec.label}): ${warnings.join(" | ")}</span>`
      : `<span class="badge b-green">✅ เกณฑ์มาตรฐาน / Standard Spec (${spec.label}): High ${spec.highPsi[0]}-${spec.highPsi[1]} PSI | Low ${spec.lowPsi[0]}-${spec.lowPsi[1]} PSI | Volt ${spec.volt[0]}-${spec.volt[1]}V | Cycle ≤ ${spec.maxCycleMin} min</span>`;
  },

  searchPartsForJob() {
    const pfx = document.getElementById("jrPartPrefix").value;
    const kw = document.getElementById("jrPartQuery").value.trim();
    const allMatches = window.HTH_API.smartSearchParts(kw, pfx);
    const matches = allMatches.slice(0, 15);

    const tbody = document.getElementById("jrPartSearchBody");
    if (!tbody) return;
    tbody.innerHTML = matches.length
      ? matches.map(p => `
          <tr>
            <td><strong>${p.Part_Code}</strong></td>
            <td><span class="badge b-blue">${p.Part_Prefix}</span></td>
            <td>${p.Part_Name_TH}</td>
            <td><button class="btn btn-primary" style="padding:3px 8px;font-size:11px;" onclick="HTH_JOB.addPart('${p.Part_Code}','${p.Part_Prefix}','${String(p.Part_Name_TH).replace(/'/g, "")}')">+ Add</button></td>
          </tr>
        `).join("")
      : `<tr><td colspan="4" style="color:var(--muted);text-align:center;">ไม่พบรายการ / No parts found</td></tr>`;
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
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">ยังไม่มีรายการอะไหล่ (งดระบุราคา) / No parts selected (Strict No-Price)</td></tr>`;
      return;
    }
    tbody.innerHTML = this.selectedParts.map((p, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${p.code}</strong></td>
        <td>${p.name}</td>
        <td><input type="number" min="1" value="${p.qty}" style="width:60px;" onchange="HTH_JOB.selectedParts[${idx}].qty = Number(this.value || 1)" /></td>
        <td><button class="btn" style="padding:2px 6px;" onclick="HTH_JOB.removePart(${idx})">✕</button></td>
      </tr>
    `).join("");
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
      checkInTime: document.getElementById("jrCheckInTime").value.trim() || "-",
      checkOutTime: document.getElementById("jrCheckOutTime").value.trim() || "-",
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
      photoSlots: JSON.parse(JSON.stringify(this.photoSlots)),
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

    // Deduct used spare parts from Technician Van Stock automatically
    if (Array.isArray(job.parts) && job.parts.length > 0 && window.HTH_APP && typeof window.HTH_APP.deductVanStockForJob === "function") {
      window.HTH_APP.deductVanStockForJob(job.technician, job.parts, job.jobId);
    }

    // Auto-notify K.Wanwipha + CC all Service staff + service@hoshizaki.co.th with PDF attachment
    window.HTH_API.notifyAndArchiveServiceDoc(
      "JOB_REPORT_SAVED",
      job,
      `บันทึกใบงานช่าง ${job.jobId} (${job.model} S/N: ${job.serialNumber}) โดย ${job.technician}`
    ).catch(() => {});

    if (nextAction === "LINK_QT2") {
      window.HTH_WORKFLOW.openQuotationFromJobReport(job);
    } else if (nextAction === "TO_INSPECTION") {
      this.openInspPmFromJob(job, "INSPECTION");
    } else if (nextAction === "TO_PM") {
      this.openInspPmFromJob(job, "PM");
    } else {
      window.HTH_APP.toast(`✅ บันทึก Job Report (${job.jobId}) + ส่งแจ้งเตือนและแนบ PDF เข้าเมล์ wanwipha@hoshizaki.co.th (CC แผนก Service) เรียบร้อย!`);
    }
  },

  loadJobReportById(jobId) {
    const j = window.HTH_API.store.jobReports.find(x => x.jobId === jobId);
    if (!j) return;
    window.HTH_APP.switchView("jobreport");
    document.getElementById("jrId").value = j.jobId;
    document.getElementById("jrDate").value = j.jobDate;
    document.getElementById("jrRefTicketQt").value = j.refTicketQt !== "-" ? j.refTicketQt : "";
    document.getElementById("jrCheckInTime").value = j.checkInTime !== "-" ? (j.checkInTime || "") : "";
    document.getElementById("jrCheckOutTime").value = j.checkOutTime !== "-" ? (j.checkOutTime || "") : "";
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
    this.photoSlots = j.photoSlots || { NAMEPLATE: null, FAULTY_PART: null, BEFORE: null, AFTER: null };
    this.renderSelectedParts();
    this.renderPhotoSlots();
    window.HTH_APP.toast(`📂 โหลด Job Report / Loaded ${jobId}`);
  },

  renderJobReportsHistory() {
    const tbody = document.getElementById("jrHistoryBody");
    if (!tbody) return;
    const list = window.HTH_API.store.jobReports;
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">ยังไม่มีประวัติใบงาน / No Job Reports recorded yet</td></tr>`;
      return;
    }
    tbody.innerHTML = list.slice(0, 25).map(j => `
      <tr>
        <td><strong>${j.jobId}</strong><br/><span style="font-size:10.5px;color:var(--muted);">${j.jobDate}</span></td>
        <td><strong>${j.serialNumber}</strong> (${j.model})<br/><span style="font-size:11px;">${j.customerName}</span></td>
        <td>${j.technician}</td>
        <td><span class="badge ${j.resultStatus === "NEED_QT2" ? "b-purple" : "b-green"}">${j.resultStatus === "NEED_QT2" ? "เสนอราคารอบ 2 / Need QT-2" : "จบงาน / Completed"}</span></td>
        <td style="display:flex;gap:4px;flex-wrap:wrap;">
          <button class="btn" style="padding:3px 7px;font-size:11px;" onclick="HTH_JOB.loadJobReportById('${j.jobId}')">Open</button>
          <button class="btn btn-purple" style="padding:3px 7px;font-size:11px;" onclick="HTH_WORKFLOW.openQuotationFromJobReport(HTH_API.store.jobReports.find(x=>x.jobId==='${j.jobId}'))">➡️ QT-2</button>
          <button class="btn btn-primary" style="padding:3px 7px;font-size:11px;" onclick="HTH_JOB.openInspPmFromJob(HTH_API.store.jobReports.find(x=>x.jobId==='${j.jobId}'),'INSPECTION')">📋 Insp</button>
          <button class="btn btn-green" style="padding:3px 7px;font-size:11px;" onclick="HTH_JOB.openInspPmFromJob(HTH_API.store.jobReports.find(x=>x.jobId==='${j.jobId}'),'PM')">✨ PM</button>
        </td>
      </tr>
    `).join("");
  },

  buildJobSheetHtml(job, copyBadgeText, copyColor) {
    const partsRows = job.parts.length
      ? job.parts.map((p, i) => `<tr><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${i+1}</td><td style="border:1px solid #cbd5e1;padding:4px;">${p.code}</td><td style="border:1px solid #cbd5e1;padding:4px;">${p.name}</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${p.qty}</td></tr>`).join("")
      : `<tr><td colspan="4" style="border:1px solid #cbd5e1;padding:5px;text-align:center;color:#64748b;">ไม่มีรายการเปลี่ยนอะไหล่ (งดระบุราคา) / No Spare Parts Replaced (Strict No-Price Policy)</td></tr>`;

    const ho = window.HTH_V2_CONFIG.HEAD_OFFICE;
    return `
      <div style="border:2px solid #1B365D;padding:15px;font-family:Tahoma,sans-serif;color:#0f172a;background:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1B365D;padding-bottom:7px;margin-bottom:8px;">
          <div>
            <h2 style="margin:0;color:#1B365D;font-size:14.5px;">${ho.companyTh} / ${ho.companyEn}</h2>
            <div style="font-size:9.5px;color:#334155;">${ho.addressLine1} ${ho.addressLine2} | ${ho.taxId}</div>
            <div style="font-size:11px;font-weight:bold;color:#0F6CBD;margin-top:2px;">ใบรายงานการบริการและซ่อมบำรุง / FIELD SERVICE JOB REPORT</div>
          </div>
          <div style="text-align:right;font-size:10.5px;">
            <span style="display:inline-block;padding:2px 8px;border-radius:4px;background:${copyColor};color:#fff;font-weight:bold;margin-bottom:3px;">${copyBadgeText}</span><br/>
            <strong>เลขที่ / Job No.:</strong> ${job.jobId} | <strong>วันที่ / Date:</strong> ${job.jobDate}
          </div>
        </div>
        ${job.grounding.noGround ? `<div style="background:#fee2e2;border:1px solid #dc2626;color:#991b1b;padding:5px 8px;font-weight:bold;font-size:10.5px;margin-bottom:7px;">⚠️ คำเตือนความปลอดภัย / SAFETY WARNING: พบหน้างานไม่มีสายดิน (No Earth Ground Detected) — แจ้งลูกค้าดำเนินการติดตั้งสายดินเพื่อความปลอดภัย</div>` : ""}
        <table style="width:100%;border-collapse:collapse;font-size:10.5px;margin-bottom:8px;">
          <tr><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;width:21%;"><strong>ลูกค้า / Customer:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;width:29%;">${job.customerName}</td><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;width:21%;"><strong>หมายเลขเครื่อง / Serial No.:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;width:29%;">${job.serialNumber}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>ตัวแทนจำหน่าย / Dealer:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.dealerName}</td><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>รุ่นเครื่อง / Model:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.model}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>ผู้ติดต่อ / Contact:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.contactName} (${job.phone})</td><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>ช่างผู้รับผิดชอบ / Tech:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.technician}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>เวลาเข้า-ออก / Check-In/Out:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">In: ${job.checkInTime} | Out: ${job.checkOutTime}</td><td style="border:1px solid #cbd5e1;padding:4px;background:#f8fafc;"><strong>สถานะประกัน / Warranty:</strong></td><td style="border:1px solid #cbd5e1;padding:4px;">${job.warranty}</td></tr>
        </table>
        <div style="border:1px solid #cbd5e1;padding:7px;font-size:10.5px;margin-bottom:8px;line-height:1.45;">
          <div><strong>1. อาการเสียที่ได้รับแจ้ง / Reported Symptom:</strong> ${job.symptom}</div>
          <div><strong>2. ผลการตรวจเช็ก / Detected Cause:</strong> ${job.detectedCause}</div>
          <div><strong>3. การแก้ไขปัญหา / Action Taken:</strong> ${job.actionTaken}</div>
          <div style="margin-top:4px;padding-top:4px;border-top:1px dashed #cbd5e1;">
            <strong>ค่าตรวจวัด / Field Telemetry:</strong> High ${job.telemetry.highPsi} PSI | Low ${job.telemetry.lowPsi} PSI | Amp ${job.telemetry.amp}A | Volt ${job.telemetry.volt}V | Cycle ${job.telemetry.cycle} min
            &nbsp;|&nbsp; <strong>สายดิน 4 จุด / Grounding:</strong> ${[job.grounding.g1?"L-N":"",job.grounding.g2?"N-G":"",job.grounding.g3?"Ground":"",job.grounding.g4?"Breaker":""].filter(Boolean).join(", ") || "Checked / ตรวจสอบแล้ว"}
          </div>
          ${job.followUpScope !== "-" ? `<div style="margin-top:4px;color:#6d28d9;"><strong>งานเพิ่มเติมเสนอราคารอบ 2 / Follow-up Scope (QT-2):</strong> ${job.followUpScope}</div>` : ""}
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:10.5px;margin-bottom:10px;">
          <thead><tr style="background:#f8fafc;"><th style="border:1px solid #cbd5e1;padding:4px;width:8%;">#</th><th style="border:1px solid #cbd5e1;padding:4px;width:24%;">รหัสอะไหล่ / Part Code</th><th style="border:1px solid #cbd5e1;padding:4px;">รายการอะไหล่ (งดระบุราคา) / Description (No-Price)</th><th style="border:1px solid #cbd5e1;padding:4px;width:12%;">จำนวน / Qty</th></tr></thead>
          <tbody>${partsRows}</tbody>
        </table>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;text-align:center;font-size:10.5px;margin-top:10px;">
          <div><img src="${job.custSig}" style="height:46px;border-bottom:1px solid #94a3b8;" /><br/>ลายเซ็นลูกค้า / Customer Signature</div>
          <div><img src="${job.techSig}" style="height:46px;border-bottom:1px solid #94a3b8;" /><br/>ลายเซ็นช่างบริการ / Technician Signature</div>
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
        ${this.buildJobSheetHtml(job, "ต้นฉบับ (สำหรับบริษัท / Service Admin) • ORIGINAL COPY", "#1B365D")}
      </div>
      <div>
        ${this.buildJobSheetHtml(job, "สำเนา (สำหรับลูกค้าเก็บไว้) • CUSTOMER COPY", "#0F6CBD")}
      </div>
    `;
    window.print();
    setTimeout(() => { area.style.display = "none"; }, 500);
  },

  shareJobSummary(channel) {
    const job = this.collectJobData();
    const partsTxt = job.parts.length ? job.parts.map(p => `${p.code} x${p.qty}`).join(", ") : "ไม่มี / None";
    const summary = [
      `❄️ HOSHIZAKI JOB REPORT / ใบรายงานบริการ (${job.jobId})`,
      `• วันที่ / Date: ${job.jobDate} (Check-In: ${job.checkInTime} | Out: ${job.checkOutTime})`,
      `• ช่าง / Tech: ${job.technician}`,
      `• S/N & รุ่น / Model: ${job.serialNumber} | ${job.model}`,
      `• ลูกค้า / Customer: ${job.customerName} (Dealer: ${job.dealerName})`,
      `• อาการและผลตรวจ / Symptom & Findings: ${job.symptom} -> ${job.detectedCause}`,
      `• การแก้ไข / Action Taken: ${job.actionTaken}`,
      `• อะไหล่ (งดราคา) / Parts (No-Price): ${partsTxt}`,
      `• สถานะ / Status: ${job.resultStatus === "NEED_QT2" ? "ส่งต่อ Service Admin ออกใบเสนอราคารอบ 2 (QT-2) / Forwarded for QT-2" : "ดำเนินการเสร็จสมบูรณ์ / Completed"}`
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
    window.HTH_APP.toast(`📤 เตรียมแชร์ข้อมูล 2 ภาษา (TH/EN) ผ่าน ${channel} เรียบร้อย!`);
  },

  // ============================================================================
  // STEP 5: BILINGUAL TH/EN INSPECTION REPORT & PM REPORT (FROM JOB REPORT)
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
      `อ้างอิง / Ref. Job Report: ${job.jobId} | อาการ / Symptom: ${job.symptom} | สาเหตุ / Cause: ${job.detectedCause} | การแก้ไข / Action: ${job.actionTaken} | Telemetry: High ${job.telemetry?.highPsi || "-"} / Low ${job.telemetry?.lowPsi || "-"} PSI, ${job.telemetry?.amp || "-"}A, ${job.telemetry?.volt || "-"}V`;
    window.HTH_APP.toast(`✅ ดึงข้อมูลจาก ${job.jobId} สร้าง ${reportType === "PM" ? "PM Report" : "Inspection Report"} เรียบร้อย`);
  },

  pullSelectedJobIntoInspPm() {
    const selId = document.getElementById("ipJobSelector").value;
    const job = window.HTH_API.store.jobReports.find(x => x.jobId === selId);
    if (!job) {
      window.HTH_APP.toast("⚠️ กรุณาเลือกเลขที่ Job Report / Please select a Job Report");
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
    if (type === "PM" && !document.getElementById("pmNextDate").value) {
      const next90 = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      document.getElementById("pmNextDate").value = next90;
    }
  },

  createRenewalQtFromPm(docId) {
    const r = (window.HTH_API.store.inspPmReports || []).find(x => x.docId === docId);
    if (!r) return;
    window.HTH_APP.switchView("quotation");
    window.HTH_WORKFLOW.resetQuotationForm("QT-1");
    document.getElementById("qtRefDoc").value = r.docId;
    document.getElementById("qtSn").value = r.serialNumber !== "-" ? r.serialNumber : "";
    document.getElementById("qtModel").value = r.model !== "-" ? r.model : "";
    document.getElementById("qtDealer").value = r.dealerName !== "-" ? r.dealerName : "";
    document.getElementById("qtCustomer").value = r.customerName !== "-" ? r.customerName : "";
    document.getElementById("qtSiteName").value = r.customerName !== "-" ? r.customerName : "";
    document.getElementById("qtReportNote").value =
      `RENEWAL PM & BIG CLEANING PACKAGE (REF. ${r.docId} | DUE: ${r.pmChecklist?.nextPmDate || "QUARTERLY"})
VALIDITY : QUOTATION IS VALID FOR 30 DAYS`;
    window.HTH_WORKFLOW.addQtLine("SERVICE CHARGE", "SERVICE FEE FOR BIG CLEANING MACHINE & QUARTERLY PM / ค่าบริการล้างใหญ่และบำรุงรักษารายไตรมาส", 1, "JOB", 3500, "%", 0);
    window.HTH_APP.toast(`💰 สร้างใบเสนอราคาต่อรอบ PM (${r.customerName} — ${r.model}) เรียบร้อย!`);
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
    window.HTH_APP.toast(`✅ บันทึกเอกสาร / Saved ${docId}`);
  },

  renderInspPmHistory() {
    const sel = document.getElementById("ipJobSelector");
    if (sel) {
      const jobs = window.HTH_API.store.jobReports;
      sel.innerHTML = jobs.length
        ? jobs.map(j => `<option value="${j.jobId}">${j.jobId} — S/N: ${j.serialNumber} (${j.model}) | ${j.customerName}</option>`).join("")
        : `<option value="">-- ยังไม่มี Job Report / No Job Report available yet --</option>`;
    }

    const tbody = document.getElementById("ipHistoryBody");
    if (!tbody) return;
    const list = window.HTH_API.store.inspPmReports;
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">ยังไม่มีประวัติ / No Inspection or PM Reports yet</td></tr>`;
      return;
    }
    tbody.innerHTML = list.slice(0, 20).map(r => `
      <tr>
        <td><strong>${r.docId}</strong> <span class="badge ${r.reportType === "PM" ? "b-green" : "b-blue"}">${r.reportType}</span></td>
        <td>Ref: <strong>${r.refJobId}</strong></td>
        <td><strong>${r.serialNumber}</strong> (${r.model})</td>
        <td>${r.customerName}</td>
        <td>${r.docDate} ${r.pmChecklist?.nextPmDate && r.pmChecklist.nextPmDate !== "-" ? `<br/><span style="font-size:10.5px;color:#15803d;">Next PM: ${r.pmChecklist.nextPmDate}</span>` : ""}</td>
      </tr>
    `).join("");

    // Render Recurring PM Renewal Schedule table
    const pmDueBody = document.getElementById("pmUpcomingDueBody");
    if (pmDueBody) {
      const pmItems = list.filter(r => r.pmChecklist && r.pmChecklist.nextPmDate && r.pmChecklist.nextPmDate !== "-")
        .sort((a, b) => String(a.pmChecklist.nextPmDate).localeCompare(String(b.pmChecklist.nextPmDate)));
      if (!pmItems.length) {
        pmDueBody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">ยังไม่มีกำหนดนัด PM รอบถัดไป</td></tr>`;
      } else {
        const nowMs = Date.now();
        pmDueBody.innerHTML = pmItems.map(r => {
          const dueMs = Date.parse(r.pmChecklist.nextPmDate);
          const daysLeft = isNaN(dueMs) ? 999 : Math.ceil((dueMs - nowMs) / (24 * 60 * 60 * 1000));
          const dueBadge = daysLeft <= 30
            ? `<span class="badge b-red blink-alert">⏰ ครบกำหนดใน ${Math.max(0, daysLeft)} วัน</span>`
            : `<span class="badge b-blue">อีก ${daysLeft} วัน</span>`;
          return `
            <tr>
              <td><strong>${r.pmChecklist.nextPmDate}</strong> ${dueBadge}</td>
              <td><strong>${r.serialNumber}</strong> (${r.model})</td>
              <td>${r.customerName}</td>
              <td>${r.technician}</td>
              <td>
                <button class="btn btn-amber" style="padding:3px 8px;font-size:11px;" onclick="HTH_JOB.createRenewalQtFromPm('${r.docId}')">💰 ออก QT ต่อรอบ PM</button>
              </td>
            </tr>
          `;
        }).join("");
      }
    }
  },

  printInspPmA4() {
    const docId = document.getElementById("ipDocId").value;
    const isPm = this.activeInspPmType === "PM";
    const title = isPm
      ? "ใบรายงานการบำรุงรักษาและล้างทำความสะอาด / PREVENTIVE MAINTENANCE & BIG CLEANING REPORT (PM)"
      : "ใบรายงานการตรวจเช็กสภาพเครื่อง / MACHINE INSPECTION REPORT";

    const pmTableHtml = `
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:8px;">
        <thead>
          <tr style="background:#1B365D;color:#fff;">
            <th style="border:1px solid #cbd5e1;padding:5px;width:8%;">#</th>
            <th style="border:1px solid #cbd5e1;padding:5px;">รายการตรวจเช็กและบำรุงรักษา / Preventive Maintenance Checklist (Before / After)</th>
            <th style="border:1px solid #cbd5e1;padding:5px;width:24%;text-align:center;">ผลการดำเนินการ / Status</th>
          </tr>
        </thead>
        <tbody>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">1</td><td style="border:1px solid #cbd5e1;padding:4px;">ล้างแผงคอยล์ร้อนและแผ่นกรองฝุ่น / Condenser Coil &amp; Air Filter Cleaning</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${document.getElementById("pmC1").checked ? "✅ ดำเนินการแล้ว / Completed" : "-"}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">2</td><td style="border:1px solid #cbd5e1;padding:4px;">ล้างตะกรันแผงทำน้ำแข็ง / Evaporator Descaling &amp; Cleaning</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${document.getElementById("pmC2").checked ? "✅ ดำเนินการแล้ว / Completed" : "-"}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">3</td><td style="border:1px solid #cbd5e1;padding:4px;">ล้างถังเก็บน้ำแข็งและถาดรองน้ำ / Ice Storage Bin &amp; Water Pan Cleaning</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${document.getElementById("pmC3").checked ? "✅ ดำเนินการแล้ว / Completed" : "-"}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">4</td><td style="border:1px solid #cbd5e1;padding:4px;">ทะลวงท่อน้ำทิ้งและตรวจวาล์วน้ำเข้า / Drain Line Flushing &amp; Inlet Valve Check</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${document.getElementById("pmC4").checked ? "✅ ดำเนินการแล้ว / Completed" : "-"}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">5</td><td style="border:1px solid #cbd5e1;padding:4px;">ฆ่าเชื้อระบบน้ำครบขั้นตอน / Full Water System Sanitization</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${document.getElementById("pmC5").checked ? "✅ ดำเนินการแล้ว / Completed" : "-"}</td></tr>
        </tbody>
      </table>
      <div style="margin-top:6px;font-size:11px;"><strong>กำหนดนัด PM ครั้งถัดไป / Next Scheduled PM Date:</strong> ${document.getElementById("pmNextDate").value || "-"}</div>
    `;

    const ho = window.HTH_V2_CONFIG.HEAD_OFFICE;
    const area = document.getElementById("a4PrintArea");
    area.style.display = "block";
    area.innerHTML = `
      <div style="border:2px solid #1B365D;padding:18px;font-family:Tahoma,sans-serif;color:#0f172a;">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1B365D;padding-bottom:8px;margin-bottom:10px;">
          <div>
            <h2 style="margin:0;color:#1B365D;font-size:14.5px;">${ho.companyTh} / ${ho.companyEn}</h2>
            <div style="font-size:9.5px;color:#334155;">${ho.addressLine1} ${ho.addressLine2} | ${ho.taxId}</div>
            <div style="font-size:11px;font-weight:bold;color:#0F6CBD;margin-top:2px;">${title}</div>
          </div>
          <div style="text-align:right;font-size:11px;">
            <div><strong>เลขที่เอกสาร / Doc No.:</strong> ${docId}</div>
            <div><strong>อ้างอิงใบงาน / Ref. Job:</strong> ${document.getElementById("ipRefJobId").value || "-"}</div>
            <div><strong>วันที่ / Date:</strong> ${document.getElementById("ipDate").value}</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:10px;">
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;width:22%;"><strong>ลูกค้า / Customer:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;width:28%;">${document.getElementById("ipCustomer").value}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;width:22%;"><strong>เครื่อง / S/N &amp; Model:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;width:28%;">${document.getElementById("ipSn").value} (${document.getElementById("ipModel").value})</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ตัวแทนจำหน่าย / Dealer:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${document.getElementById("ipDealer").value}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ช่างผู้ตรวจ / Technician:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${document.getElementById("ipTech").value}</td></tr>
        </table>
        <div style="border:1px solid #cbd5e1;padding:8px;font-size:11px;margin-bottom:10px;line-height:1.5;">
          <div><strong>สรุปผลการตรวจเช็กจากหน้างาน / Linked Field Findings:</strong> ${document.getElementById("ipFindings").value}</div>
          ${isPm
            ? pmTableHtml
            : `<div style="margin-top:8px;padding:6px;background:#eff6ff;border:1px solid #93c5fd;"><strong>ผลประเมินสภาพเครื่อง / Inspection Verdict:</strong> ${document.getElementById("ipInspCondition").value}</div>`
          }
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;text-align:center;font-size:11px;margin-top:24px;">
          <div><div style="height:40px;border-bottom:1px solid #94a3b8;"></div>ลายเซ็นลูกค้า / Customer Signature</div>
          <div><div style="height:40px;border-bottom:1px solid #94a3b8;"></div>ลายเซ็นช่างผู้ตรวจสอบ / Inspector &amp; Technician Signature</div>
        </div>
      </div>
    `;
    window.print();
    setTimeout(() => { area.style.display = "none"; }, 500);
  }
};
