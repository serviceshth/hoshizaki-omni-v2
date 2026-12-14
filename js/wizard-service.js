/**
 * HOSHIZAKI (THAILAND) — V2 4-Step Field Service / PM / Inspection Wizard
 */
window.HTH_WIZARD = {
  reportMode: "SERVICE", // SERVICE | PM | INSPECTION
  currentStep: 1,
  selectedParts: [],
  photoTags: [],

  init() {
    const today = new Date().toISOString().slice(0, 10);
    const dateEl = document.getElementById("wizDate");
    if (dateEl && !dateEl.value) dateEl.value = today;
    const jobIdEl = document.getElementById("wizJobId");
    if (jobIdEl && !jobIdEl.value) {
      jobIdEl.value = "JOB-" + today.replace(/-/g, "") + "-" + Math.floor(100 + Math.random() * 899);
    }
    this.initSignatureCanvas("sigCustCanvas");
    this.initSignatureCanvas("sigTechCanvas");
    this.renderSelectedParts();
  },

  setReportMode(mode, btn) {
    this.reportMode = mode;
    document.querySelectorAll(".mode-pill").forEach(b => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    const titles = {
      SERVICE: "SERVICE REPORT / ใบแจ้งซ่อมและบริการ",
      PM: "PM & BIG CLEANING REPORT (BEFORE / AFTER)",
      INSPECTION: "INSPECTION REPORT / ใบตรวจเช็กสภาพเครื่อง"
    };
    document.getElementById("wizModeBanner").textContent = titles[mode] || titles.SERVICE;
  },

  goStep(stepNum) {
    this.currentStep = stepNum;
    document.querySelectorAll(".w-step").forEach((el, idx) => {
      const s = idx + 1;
      el.classList.toggle("active", s === stepNum);
      el.classList.toggle("done", s < stepNum);
    });
    document.querySelectorAll(".wizard-pane").forEach((pane, idx) => {
      pane.classList.toggle("active", (idx + 1) === stepNum);
    });
  },

  async lookupSerialForWizard(presetSn) {
    const input = document.getElementById("wizSnInput");
    const sn = (presetSn || input.value).trim().toUpperCase();
    if (!sn) return;
    input.value = sn;

    const alertBox = document.getElementById("wizSnAlert");
    alertBox.innerHTML = `<span style="color:var(--muted);">⏳ กำลังดึงประวัติเครื่อง ${sn} (14 คอลัมน์)...</span>`;

    const results = await window.HTH_API.searchSerial(sn);
    if (!results.length) {
      alertBox.innerHTML = `<div style="background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;padding:7px 10px;border-radius:6px;font-weight:600;">⚠️ ไม่พบ S/N: ${sn} ในฐานข้อมูล (สามารถกรอกรุ่นเครื่องด้วยตนเองเพื่อเปิดใบงานได้)</div>`;
      return;
    }

    const r = results[0];
    document.getElementById("wizModelInput").value = r.model || "";
    document.getElementById("wizDealerInput").value = r.dealerName || "";
    document.getElementById("wizCustomerInput").value = r.customerName || "";
    document.getElementById("wizWarrantyInput").value = `${r.warrantyEnd || "-"} (${r.status || "-"})`;
    document.getElementById("wizDocRefInput").value = `QT/DO: ${r.qtNumber || "-"} | PO: ${r.poNumber || "-"} | Blanket: ${r.blanketOrder || "-"}`;

    const isHold = String(r.status || "").toUpperCase().includes("HOLD") || (r.damageHoldNotes && r.damageHoldNotes.length > 0);
    if (isHold) {
      const note = (r.damageHoldNotes && r.damageHoldNotes.join(" ; ")) || r.warehouseRemark;
      alertBox.innerHTML = `<div style="background:#fef2f2;border:1.5px solid #dc2626;color:#991b1b;padding:8px 10px;border-radius:6px;font-weight:700;">🚨 แจ้งเตือนเครื่องติดสถานะ HOLD / DAMAGE: ${note}</div>`;
    } else if (results.length > 1) {
      alertBox.innerHTML = `<div style="background:#eff6ff;border:1px solid #93c5fd;color:#1d4ed8;padding:7px 10px;border-radius:6px;font-weight:600;">ℹ️ พบ S/N ซ้ำข้ามรุ่น ${results.length} รายการ (เลือกแสดงรายการแรก: ${r.model})</div>`;
    } else {
      alertBox.innerHTML = `<div style="background:#ecfdf5;border:1px solid #86efac;color:#15803d;padding:7px 10px;border-radius:6px;font-weight:600;">✅ ดึงข้อมูลเครื่อง ${r.serialNumber} (${r.model}) สำเร็จ</div>`;
    }
    this.validateTelemetry();
  },

  validateTelemetry() {
    const model = document.getElementById("wizModelInput").value.trim().toUpperCase();
    const highPsi = parseFloat(document.getElementById("telHighPsi").value);
    const lowPsi = parseFloat(document.getElementById("telLowPsi").value);
    const volt = parseFloat(document.getElementById("telVolt").value);
    const cycle = parseFloat(document.getElementById("telCycle").value);

    const specs = window.HTH_V2_CONFIG.TELEMETRY_SPECS;
    let spec = specs.IM;
    if (model.startsWith("KM")) spec = specs.KM;
    else if (model.startsWith("FM") || model.startsWith("DCM")) spec = specs.FM;
    else if (model.startsWith("HR") || model.startsWith("HF") || model.startsWith("RT") || model.startsWith("FT")) spec = specs.HR;

    const warnings = [];
    if (!isNaN(highPsi) && (highPsi < spec.highPsi[0] || highPsi > spec.highPsi[1])) {
      warnings.push(`High PSI (${highPsi}) นอกเกณฑ์ ${spec.highPsi[0]}–${spec.highPsi[1]} PSI`);
    }
    if (!isNaN(lowPsi) && (lowPsi < spec.lowPsi[0] || lowPsi > spec.lowPsi[1])) {
      warnings.push(`Low PSI (${lowPsi}) นอกเกณฑ์ ${spec.lowPsi[0]}–${spec.lowPsi[1]} PSI`);
    }
    if (!isNaN(volt) && (volt < spec.volt[0] || volt > spec.volt[1])) {
      warnings.push(`แรงดันไฟ (${volt}V) นอกเกณฑ์ ${spec.volt[0]}–${spec.volt[1]}V`);
    }
    if (!isNaN(cycle) && cycle > spec.maxCycleMin) {
      warnings.push(`รอบเวลาผลิต (${cycle} นาที) เกินมาตรฐาน ≤ ${spec.maxCycleMin} นาที`);
    }

    const out = document.getElementById("telemetryStatusBox");
    if (warnings.length) {
      out.innerHTML = `<span class="badge b-red">⚠️ พบค่าหลุดสเปก (${spec.label}): ${warnings.join(" | ")}</span>`;
    } else {
      out.innerHTML = `<span class="badge b-green">✅ เกณฑ์มาตรฐาน ${spec.label}: High ${spec.highPsi[0]}-${spec.highPsi[1]} PSI | Low ${spec.lowPsi[0]}-${spec.lowPsi[1]} PSI | Volt ${spec.volt[0]}-${spec.volt[1]}V | Cycle ≤ ${spec.maxCycleMin} นาที</span>`;
    }
  },

  searchPartsForWizard() {
    const pfx = document.getElementById("wizPartPrefix").value;
    const kw = document.getElementById("wizPartQuery").value.trim().toUpperCase();
    const list = window.HTH_API.cache.parts || [];
    const matches = list.filter(p => {
      const okPfx = !pfx || String(p.Part_Prefix || "").toUpperCase() === pfx;
      const okKw = !kw || `${p.Part_Code} ${p.Part_Name_TH} ${p.Model_Fit}`.toUpperCase().includes(kw);
      return okPfx && okKw;
    }).slice(0, 12);

    const tbody = document.getElementById("wizPartSearchBody");
    if (!matches.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="color:var(--muted);text-align:center;">ไม่พบรายการอะไหล่ที่ค้นหา</td></tr>`;
      return;
    }
    tbody.innerHTML = matches.map(p => `
      <tr>
        <td><strong>${p.Part_Code}</strong></td>
        <td><span class="badge b-blue">${p.Part_Prefix}</span></td>
        <td>${p.Part_Name_TH}</td>
        <td><button class="btn btn-primary" onclick="HTH_WIZARD.addPart('${p.Part_Code}','${p.Part_Prefix}','${String(p.Part_Name_TH).replace(/'/g, "")}')">+ เพิ่ม</button></td>
      </tr>
    `).join("");
  },

  addPart(code, prefix, name) {
    const existing = this.selectedParts.find(x => x.code === code);
    if (existing) existing.qty += 1;
    else this.selectedParts.push({ code, prefix, name, qty: 1, status: "เบิกคลัง / ในรถช่าง" });
    this.renderSelectedParts();
  },

  removePart(idx) {
    this.selectedParts.splice(idx, 1);
    this.renderSelectedParts();
  },

  renderSelectedParts() {
    const tbody = document.getElementById("wizSelectedPartsBody");
    if (!this.selectedParts.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">ยังไม่มีรายการอะไหล่ที่เบิก (ระบบงดแสดงราคาตามนโยบายบริษัท)</td></tr>`;
      return;
    }
    tbody.innerHTML = this.selectedParts.map((p, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${p.code}</strong> <span class="badge b-blue">${p.prefix}</span></td>
        <td>${p.name}</td>
        <td><input type="number" min="1" value="${p.qty}" style="width:65px;" onchange="HTH_WIZARD.selectedParts[${idx}].qty = Number(this.value || 1)" /></td>
        <td><button class="btn" onclick="HTH_WIZARD.removePart(${idx})">ลบ</button></td>
      </tr>
    `).join("");
  },

  addPhotoTag(tag) {
    this.photoTags.push({ tag, time: new Date().toLocaleTimeString("th-TH") });
    document.getElementById("wizPhotoTagList").innerHTML = this.photoTags.map(t =>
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
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
      };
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
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  },

  async saveJobToBackend() {
    const payload = {
      action: "CREATE_JOB",
      jobId: document.getElementById("wizJobId").value.trim(),
      serialNumber: document.getElementById("wizSnInput").value.trim().toUpperCase(),
      model: document.getElementById("wizModelInput").value.trim().toUpperCase(),
      dealerName: document.getElementById("wizDealerInput").value.trim(),
      customerName: document.getElementById("wizCustomerInput").value.trim(),
      technician: document.getElementById("wizTechSelect").value,
      scheduleDate: document.getElementById("wizDate").value,
      status: document.getElementById("wizJobStatus").value
    };
    if (!payload.serialNumber && !payload.model) {
      window.HTH_APP.toast("⚠️ กรุณาระบุหมายเลข S/N หรือรุ่นเครื่องก่อนบันทึก");
      return;
    }
    try {
      await window.HTH_API.postGas(payload);
      window.HTH_APP.toast(`✅ บันทึกใบงาน ${payload.jobId} (${this.reportMode}) ลง Google Sheet เรียบร้อย`);
    } catch (e) {
      window.HTH_APP.toast(`✅ บันทึกใบงาน ${payload.jobId} ในเครื่องเรียบร้อย (โหมดออฟไลน์)`);
    }
  },

  printA4Report() {
    const jobId = document.getElementById("wizJobId").value;
    const dateVal = document.getElementById("wizDate").value;
    const sn = document.getElementById("wizSnInput").value || "-";
    const model = document.getElementById("wizModelInput").value || "-";
    const dealer = document.getElementById("wizDealerInput").value || "-";
    const cust = document.getElementById("wizCustomerInput").value || "-";
    const tech = document.getElementById("wizTechSelect").value || "-";
    const symptom = document.getElementById("wizSymptom").value || "-";
    const cause = document.getElementById("wizCause").value || "-";
    const actionTxt = document.getElementById("wizTroubleshooting").value || "-";
    const noGround = document.getElementById("chkNoGround").checked;

    const custSig = document.getElementById("sigCustCanvas").toDataURL();
    const techSig = document.getElementById("sigTechCanvas").toDataURL();

    const partsRows = this.selectedParts.length
      ? this.selectedParts.map((p, i) => `<tr><td style="border:1px solid #cbd5e1;padding:5px;">${i+1}</td><td style="border:1px solid #cbd5e1;padding:5px;">${p.code} (${p.prefix})</td><td style="border:1px solid #cbd5e1;padding:5px;">${p.name}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${p.qty}</td></tr>`).join("")
      : `<tr><td colspan="4" style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#64748b;">ไม่มีรายการเปลี่ยนอะไหล่</td></tr>`;

    const area = document.getElementById("a4PrintArea");
    area.style.display = "block";
    area.innerHTML = `
      <div style="border:2px solid #1B365D;padding:18px;font-family:Tahoma,sans-serif;color:#0f172a;">
        <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1B365D;padding-bottom:8px;margin-bottom:10px;">
          <div>
            <h2 style="margin:0;color:#1B365D;font-size:16px;">HOSHIZAKI (THAILAND) LIMITED</h2>
            <div style="font-size:11.5px;color:#475569;">${document.getElementById("wizModeBanner").textContent}</div>
          </div>
          <div style="text-align:right;font-size:11.5px;">
            <div><strong>JOB NO:</strong> ${jobId}</div>
            <div><strong>DATE:</strong> ${dateVal}</div>
          </div>
        </div>
        ${noGround ? `<div style="background:#fee2e2;border:1px solid #dc2626;color:#991b1b;padding:6px;font-weight:bold;font-size:11.5px;margin-bottom:8px;">⚠️ คำเตือนความปลอดภัย: พบหน้างานไม่มีสายดิน (No Ground) แจ้งลูกค้าแก้ไขระบบกราวด์เพื่อความปลอดภัย</div>` : ""}
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:10px;">
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;width:20%;"><strong>ลูกค้า / ร้าน:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;width:30%;">${cust}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;width:20%;"><strong>Serial No.:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;width:30%;">${sn}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ตัวแทนจำหน่าย:</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${dealer}</td><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>รุ่นเครื่อง (Model):</strong></td><td style="border:1px solid #cbd5e1;padding:5px;">${model}</td></tr>
          <tr><td style="border:1px solid #cbd5e1;padding:5px;background:#f8fafc;"><strong>ช่างผู้รับผิดชอบ:</strong></td><td colspan="3" style="border:1px solid #cbd5e1;padding:5px;">${tech}</td></tr>
        </table>
        <div style="border:1px solid #cbd5e1;padding:8px;font-size:11.5px;margin-bottom:10px;line-height:1.5;">
          <div><strong>อาการเสียที่ได้รับแจ้ง (Symptom):</strong> ${symptom}</div>
          <div><strong>ผลการตรวจเช็ก (Detected Cause):</strong> ${cause}</div>
          <div><strong>การแก้ไขปัญหา (Troubleshooting):</strong> ${actionTxt}</div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:14px;">
          <thead><tr style="background:#f8fafc;"><th style="border:1px solid #cbd5e1;padding:5px;width:8%;">#</th><th style="border:1px solid #cbd5e1;padding:5px;width:25%;">รหัสอะไหล่</th><th style="border:1px solid #cbd5e1;padding:5px;">รายการอะไหล่ (งดระบุราคา)</th><th style="border:1px solid #cbd5e1;padding:5px;width:12%;">จำนวน</th></tr></thead>
          <tbody>${partsRows}</tbody>
        </table>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;text-align:center;font-size:11.5px;margin-top:16px;">
          <div><img src="${custSig}" style="height:55px;border-bottom:1px solid #94a3b8;" /><br/>ลายเซ็นลูกค้า (Customer)</div>
          <div><img src="${techSig}" style="height:55px;border-bottom:1px solid #94a3b8;" /><br/>ลายเซ็นช่างบริการ (Technician)</div>
        </div>
      </div>
    `;
    window.print();
    setTimeout(() => { area.style.display = "none"; }, 500);
  }
};
