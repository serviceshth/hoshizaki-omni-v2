/**
 * HOSHIZAKI (THAILAND) — V2.4 Central Technician Dispatch & Daily Readiness Board
 * - Receives Paid / Credit-Approved quotations from Service Admin
 * - Dispatcher assigns Technician, Date/Time, Location, Contact & Parts Delivery Status
 * - Technicians confirm queue acknowledgment & parts receipt on Central Board
 * - Daily Readiness Alert Banner checks all scheduled jobs and spare parts readiness
 */
window.HTH_DISPATCH = {
  init() {
    this.resetDispatchForm();
    this.renderDispatchBoard();
  },

  resetDispatchForm() {
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById("dspId").value = "DSP-" + today.replace(/-/g, "") + "-" + Math.floor(10 + Math.random() * 89);
    document.getElementById("dspRefQt").value = "";
    document.getElementById("dspPaymentBasis").value = "PAID (ชำระเงินแล้ว)";
    document.getElementById("dspSn").value = "";
    document.getElementById("dspModel").value = "";
    document.getElementById("dspCustomer").value = "";
    document.getElementById("dspLocation").value = "";
    document.getElementById("dspMapUrl").value = "";
    document.getElementById("dspContactPerson").value = "";
    document.getElementById("dspContactPhone").value = "";
    document.getElementById("dspTechSelect").value = "";
    document.getElementById("dspDate").value = today;
    document.getElementById("dspTime").value = "10:00 - 12:00";
    document.getElementById("dspPartsCount").value = "0";
    document.getElementById("dspPartsSummary").value = "";
    document.getElementById("dspPartsDeliveryStatus").value = "PENDING_WAREHOUSE (รอคลังจัดส่ง / Pending Warehouse Dispatch)";
    document.getElementById("dspNote").value = "";
  },

  createQueueFromQuotationByNo(qtNo) {
    const qt = window.HTH_API.store.quotations.find(x => x.qtNumber === qtNo);
    if (qt) this.createQueueFromQuotation(qt);
  },

  createQueueFromQuotation(qt) {
    const today = new Date().toISOString().slice(0, 10);
    const dspId = "DSP-" + today.replace(/-/g, "") + "-" + Math.floor(10 + Math.random() * 89);
    const payBasis = qt.paymentConfirmed
      ? `PAID (ชำระแล้ว • Tax INV: ${qt.taxInvoiceNo})`
      : `CREDIT (${qt.paymentTerm} • Billing: ${qt.billingNoteNo})`;

    const partsSummary = (qt.items || []).map(it => `${it.code} (${it.qty})`).join(", ") || "ตรวจสอบหน้างาน";
    const newItem = {
      dispatchId: dspId,
      refQtNo: qt.qtNumber,
      paymentBasis: payBasis,
      serialNumber: qt.serialNumber || "-",
      model: qt.model || "-",
      customerName: qt.customerName || "-",
      locationText: qt.siteName || qt.billingInfo || "-",
      mapUrl: qt.mapUrl && qt.mapUrl !== "-" ? qt.mapUrl : "",
      contactPerson: (qt.contactInfo || "-").split("|")[0].trim(),
      contactPhone: ((qt.contactInfo || "").split("|")[1] || "").trim() || "-",
      technician: "",
      scheduleDate: today,
      scheduleTime: "10:00 - 12:00",
      partsCount: (qt.items || []).length,
      partsListSummary: partsSummary,
      partsDeliveryStatus: "PENDING_WAREHOUSE (รอคลังจัดส่ง / Pending Warehouse Dispatch)",
      queueStatus: "PENDING_DISPATCH",
      techConfirmedQueue: false,
      techConfirmedParts: false,
      dispatcherNote: `ส่งคิวจาก ${qt.qtNumber} (${payBasis}) — รอผู้จ่ายคิวลงตารางช่าง`
    };

    window.HTH_API.store.dispatchQueue.unshift(newItem);
    window.HTH_API.saveStore();
    window.HTH_APP.switchView("dispatch");
    this.loadDispatchToForm(dspId);
    this.renderDispatchBoard();
    window.HTH_APP.toast(`🔔 ส่งคิวขอคอนเฟิร์มคิวช่าง (${dspId}) เข้าบอร์ดกลางเรียบร้อย!`);
  },

  loadDispatchToForm(dspId) {
    const d = window.HTH_API.store.dispatchQueue.find(x => x.dispatchId === dspId);
    if (!d) return;
    document.getElementById("dspId").value = d.dispatchId;
    document.getElementById("dspRefQt").value = d.refQtNo || "";
    document.getElementById("dspPaymentBasis").value = d.paymentBasis || "";
    document.getElementById("dspSn").value = d.serialNumber !== "-" ? d.serialNumber : "";
    document.getElementById("dspModel").value = d.model !== "-" ? d.model : "";
    document.getElementById("dspCustomer").value = d.customerName !== "-" ? d.customerName : "";
    document.getElementById("dspLocation").value = d.locationText !== "-" ? d.locationText : "";
    document.getElementById("dspMapUrl").value = d.mapUrl || "";
    document.getElementById("dspContactPerson").value = d.contactPerson !== "-" ? d.contactPerson : "";
    document.getElementById("dspContactPhone").value = d.contactPhone !== "-" ? d.contactPhone : "";
    document.getElementById("dspTechSelect").value = d.technician || "";
    document.getElementById("dspDate").value = d.scheduleDate || new Date().toISOString().slice(0, 10);
    document.getElementById("dspTime").value = d.scheduleTime || "10:00 - 12:00";
    document.getElementById("dspPartsCount").value = String(d.partsCount || 0);
    document.getElementById("dspPartsSummary").value = d.partsListSummary || "";
    document.getElementById("dspPartsDeliveryStatus").value = d.partsDeliveryStatus || "PENDING_WAREHOUSE (รอคลังจัดส่ง / Pending Warehouse Dispatch)";
    document.getElementById("dspNote").value = d.dispatcherNote || "";
    window.HTH_APP.toast(`📂 โหลดคิวงาน ${dspId} เข้าแบบฟอร์มแก้ไขแล้ว`);
  },

  saveAndNotifyDispatch() {
    const dspId = document.getElementById("dspId").value.trim();
    const tech = document.getElementById("dspTechSelect").value;
    const schedDate = document.getElementById("dspDate").value;
    const schedTime = document.getElementById("dspTime").value;

    const existing = window.HTH_API.store.dispatchQueue.find(x => x.dispatchId === dspId);
    const queueStatus = !tech
      ? "PENDING_DISPATCH"
      : (existing && existing.techConfirmedQueue ? "CONFIRMED_READY" : "SCHEDULED_AWAITING_TECH");

    const record = {
      dispatchId: dspId,
      refQtNo: document.getElementById("dspRefQt").value.trim() || "-",
      paymentBasis: document.getElementById("dspPaymentBasis").value.trim() || "-",
      serialNumber: document.getElementById("dspSn").value.trim().toUpperCase() || "-",
      model: document.getElementById("dspModel").value.trim().toUpperCase() || "-",
      customerName: document.getElementById("dspCustomer").value.trim() || "-",
      locationText: document.getElementById("dspLocation").value.trim() || "-",
      mapUrl: document.getElementById("dspMapUrl").value.trim() || "",
      contactPerson: document.getElementById("dspContactPerson").value.trim() || "-",
      contactPhone: document.getElementById("dspContactPhone").value.trim() || "-",
      technician: tech,
      scheduleDate: schedDate,
      scheduleTime: schedTime,
      partsCount: Number(document.getElementById("dspPartsCount").value || 0),
      partsListSummary: document.getElementById("dspPartsSummary").value.trim() || "-",
      partsDeliveryStatus: document.getElementById("dspPartsDeliveryStatus").value,
      queueStatus: queueStatus,
      techConfirmedQueue: existing ? Boolean(existing.techConfirmedQueue) : false,
      techConfirmedParts: existing ? Boolean(existing.techConfirmedParts) : false,
      dispatcherNote: document.getElementById("dspNote").value.trim() || "-"
    };

    const idx = window.HTH_API.store.dispatchQueue.findIndex(x => x.dispatchId === dspId);
    if (idx >= 0) window.HTH_API.store.dispatchQueue[idx] = record;
    else window.HTH_API.store.dispatchQueue.unshift(record);
    window.HTH_API.saveStore();
    this.renderDispatchBoard();

    // Generate notification message for Technician & Customer
    const alertMsg = [
      `📅 [HOSHIZAKI DISPATCH & READINESS ALERT / แจ้งคิวงานช่าง — ${record.dispatchId}]`,
      `• ช่างผู้รับผิดชอบ / Technician: ${record.technician || "รอระบุช่าง"}`,
      `• วัน-เวลานัดหมาย / Schedule: ${record.scheduleDate} (${record.scheduleTime})`,
      `• เครื่อง / Machine: ${record.model} | S/N: ${record.serialNumber}`,
      `• ลูกค้า & สถานที่ / Location: ${record.customerName} — ${record.locationText}`,
      record.mapUrl ? `• Google Maps: ${record.mapUrl}` : "",
      `• ผู้ติดต่อหน้างาน / Contact: ${record.contactPerson} (${record.contactPhone})`,
      `• ความพร้อมอะไหล่ / Parts (${record.partsCount} รายการ): ${record.partsDeliveryStatus} [${record.partsListSummary}]`,
      `👉 กรุณากดคอนเฟิร์มรับทราบคิวงานและยืนยันการรับอะไหล่ในบอร์ดกลางครับ`
    ].filter(Boolean).join("\n");

    if (navigator.clipboard) navigator.clipboard.writeText(alertMsg).catch(() => {});
    window.HTH_APP.toast(`✅ บันทึกคิวงาน ${dspId} และคัดลอกข้อความแจ้งเตือนช่าง/ลูกค้าเรียบร้อย!`);
  },

  confirmTechQueue(dspId) {
    const d = window.HTH_API.store.dispatchQueue.find(x => x.dispatchId === dspId);
    if (!d) return;
    d.techConfirmedQueue = true;
    if (d.techConfirmedParts || d.partsCount === 0) d.queueStatus = "CONFIRMED_READY";
    window.HTH_API.saveStore();
    this.renderDispatchBoard();
    window.HTH_APP.toast(`🙋‍♂️ ช่าง (${d.technician}) คอนเฟิร์มรับทราบคิวงาน ${dspId} เรียบร้อย!`);
  },

  confirmTechParts(dspId) {
    const d = window.HTH_API.store.dispatchQueue.find(x => x.dispatchId === dspId);
    if (!d) return;
    d.techConfirmedParts = true;
    d.partsDeliveryStatus = `CONFIRMED_BY_TECH (ช่างยืนยันได้รับอะไหล่ครบ ${d.partsCount} รายการแล้ว)`;
    if (d.techConfirmedQueue) d.queueStatus = "CONFIRMED_READY";
    window.HTH_API.saveStore();
    this.renderDispatchBoard();
    window.HTH_APP.toast(`📦 ช่างยืนยันได้รับอะไหล่ครบ ${d.partsCount} รายการสำหรับงาน ${dspId} เรียบร้อย!`);
  },

  openJobReportFromDispatch(dspId) {
    const d = window.HTH_API.store.dispatchQueue.find(x => x.dispatchId === dspId);
    if (!d) return;
    window.HTH_APP.switchView("jobreport");
    window.HTH_JOB.resetJobReportForm();
    document.getElementById("jrRefTicketQt").value = `${d.dispatchId} / ${d.refQtNo}`;
    document.getElementById("jrSnInput").value = d.serialNumber !== "-" ? d.serialNumber : "";
    document.getElementById("jrModel").value = d.model !== "-" ? d.model : "";
    document.getElementById("jrCustomer").value = d.customerName !== "-" ? d.customerName : "";
    document.getElementById("jrContactName").value = d.contactPerson !== "-" ? d.contactPerson : "";
    document.getElementById("jrPhone").value = d.contactPhone !== "-" ? d.contactPhone : "";
    if (d.technician) document.getElementById("jrTechSelect").value = d.technician;
    if (d.serialNumber && d.serialNumber !== "-") window.HTH_JOB.lookupSerial(d.serialNumber);
    window.HTH_APP.toast(`📋 ดึงข้อมูลจากคิวงาน ${dspId} เข้าสู่หน้า Job Report เรียบร้อย!`);
  },

  sendDailyReadinessDigest() {
    const list = window.HTH_API.store.dispatchQueue;
    const pendingAssign = list.filter(x => x.queueStatus === "PENDING_DISPATCH");
    const awaitingTech = list.filter(x => !x.techConfirmedQueue && x.queueStatus !== "PENDING_DISPATCH");
    const awaitingParts = list.filter(x => x.partsCount > 0 && !x.techConfirmedParts);

    const lines = [
      `🔔 [DAILY TECH READINESS & PARTS CHECK / แจ้งเตือนความพร้อมคิวช่างประจำวัน]`,
      `• คิวรอผู้จ่ายคิวลงตาราง (Pending Dispatch): ${pendingAssign.length} งาน`,
      `• คิวรอช่างกดคอนเฟิร์มรับทราบ (Awaiting Tech Confirm): ${awaitingTech.length} งาน`,
      `• งานรอช่างยืนยันรับอะไหล่ (Pending Parts Confirm): ${awaitingParts.length} งาน`,
      `----------------------------------------`,
      ...list.map(d => `• [${d.dispatchId}] ${d.scheduleDate || "รอระบุวัน"} ${d.scheduleTime || ""} | ${d.model} (S/N: ${d.serialNumber}) | ช่าง: ${d.technician || "ยังไม่ระบุ"} | อะไหล่: ${d.partsCount} รายการ (${d.techConfirmedParts ? "รับแล้ว" : "รอยืนยัน"}) | สถานะคิว: ${d.techConfirmedQueue ? "✅ คอนเฟิร์มแล้ว" : "⏳ รอช่างรับทราบ"}`)
    ];
    const msg = lines.join("\n");
    if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
    window.HTH_APP.toast(`📢 คัดลอกสรุปแจ้งเตือนความพร้อมคิวช่างประจำวัน (${list.length} คิว) เข้าส่วนกลาง/LINE/Telegram แล้ว!`);
  },

  renderDispatchBoard() {
    const list = window.HTH_API.store.dispatchQueue;
    const filterTech = document.getElementById("dspFilterTech")?.value || "";
    const filtered = list.filter(d => !filterTech || d.technician === filterTech);

    // Update Daily Readiness Alert Banner
    const banner = document.getElementById("dspDailyAlertBanner");
    if (banner) {
      const pendingCount = list.filter(x => x.queueStatus === "PENDING_DISPATCH").length;
      const unconfirmedCount = list.filter(x => !x.techConfirmedQueue || (x.partsCount > 0 && !x.techConfirmedParts)).length;
      banner.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${pendingCount > 0 ? `<span class="badge b-red blink-alert">🚨 รอลงตารางคิว: ${pendingCount} งาน</span>` : ""}
          ${unconfirmedCount > 0 ? `<span class="badge b-amber blink-alert">⏳ รอช่างคอนเฟิร์มคิว/อะไหล่: ${unconfirmedCount} งาน</span>` : `<span class="badge b-green">✅ ช่างคอนเฟิร์มพร้อมเข้างานครบทุกคิว</span>`}
          <span style="font-size:12px;color:#334155;">ระบบแจ้งเตือนความพร้อมคิวช่างประจำวัน (ตรวจสอบการจัดส่งอะไหล่และยืนยันรับทราบคิว)</span>
        </div>
        <button class="btn btn-navy" onclick="HTH_DISPATCH.sendDailyReadinessDigest()">📢 ส่งแจ้งเตือนความพร้อมเข้าส่วนกลาง / LINE / TG</button>
      `;
    }

    // Render Visual Cards Grid
    const cardsBox = document.getElementById("dspBoardCards");
    if (cardsBox) {
      if (!filtered.length) {
        cardsBox.innerHTML = `<div style="color:var(--muted);padding:12px;">ยังไม่มีรายการคิวงานช่างในตัวกรองนี้</div>`;
      } else {
        cardsBox.innerHTML = filtered.map(d => {
          const cardCls = d.queueStatus === "PENDING_DISPATCH" ? "pending" : (d.queueStatus === "CONFIRMED_READY" ? "confirmed" : "awaiting");
          const statusBadge = d.queueStatus === "PENDING_DISPATCH"
            ? `<span class="badge b-red blink-alert">🔔 รอผู้จ่ายคิวลงตาราง</span>`
            : (d.queueStatus === "CONFIRMED_READY"
              ? `<span class="badge b-green">✅ ช่างคอนเฟิร์มพร้อมเข้างาน</span>`
              : `<span class="badge b-amber blink-alert">⏳ รอช่างกดรับทราบคิว</span>`);

          return `
            <div class="dispatch-card ${cardCls}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <div>
                  <strong style="font-size:13.5px;color:var(--navy);">${d.dispatchId}</strong>
                  <span class="badge b-blue" style="margin-left:4px;">Ref: ${d.refQtNo}</span>
                </div>
                ${statusBadge}
              </div>

              <div style="font-size:12px;line-height:1.45;">
                <div><strong>❄️ เครื่อง / Machine:</strong> <span style="color:var(--primary);font-weight:700;">${d.model}</span> | <strong>S/N:</strong> ${d.serialNumber}</div>
                <div><strong>🏢 ลูกค้า / Customer:</strong> ${d.customerName}</div>
                <div><strong>📍 สถานที่ / Location:</strong> ${d.locationText} ${d.mapUrl ? `<a href="${d.mapUrl}" target="_blank" style="color:var(--primary);font-weight:700;">[เปิดแผนที่ Google Map ↗]</a>` : ""}</div>
                <div><strong>📞 ผู้ติดต่อหน้างาน / Contact:</strong> ${d.contactPerson} — <a href="tel:${d.contactPhone}" style="color:#15803d;font-weight:700;">${d.contactPhone}</a></div>
                <div><strong>🗓️ วัน-เวลานัดหมาย / Appointment:</strong> <span style="font-weight:700;color:var(--navy);">${d.scheduleDate || "รอระบุวันที่"} (${d.scheduleTime || "-"})</span> | <strong>ช่าง:</strong> ${d.technician || "<span style='color:#dc2626;'>ยังไม่ระบุช่าง</span>"}</div>
                <div><strong>📦 สถานะอะไหล่ (${d.partsCount} รายการ):</strong> ${d.partsDeliveryStatus} <span style="color:var(--muted);">[${d.partsListSummary}]</span></div>
              </div>

              <div style="display:flex;gap:5px;flex-wrap:wrap;padding-top:6px;border-top:1px dashed #cbd5e1;">
                <button class="btn" style="padding:4px 8px;font-size:11.5px;" onclick="HTH_DISPATCH.loadDispatchToForm('${d.dispatchId}')">✏️ จัดคิว / แก้ไข</button>
                <button class="btn ${d.techConfirmedQueue ? "btn-green" : "btn-amber"}" style="padding:4px 8px;font-size:11.5px;" onclick="HTH_DISPATCH.confirmTechQueue('${d.dispatchId}')">
                  ${d.techConfirmedQueue ? "✅ ช่างรับทราบคิวแล้ว" : "🙋‍♂️ ช่างคอนเฟิร์มรับทราบคิว"}
                </button>
                <button class="btn ${d.techConfirmedParts ? "btn-green" : "btn-primary"}" style="padding:4px 8px;font-size:11.5px;" onclick="HTH_DISPATCH.confirmTechParts('${d.dispatchId}')">
                  ${d.techConfirmedParts ? "✅ ได้รับอะไหล่ครบแล้ว" : `📦 คอนเฟิร์มรับอะไหล่ (${d.partsCount})`}
                </button>
                <button class="btn btn-navy" style="padding:4px 8px;font-size:11.5px;" onclick="HTH_DISPATCH.openJobReportFromDispatch('${d.dispatchId}')">📋 เปิด Job Report</button>
              </div>
            </div>
          `;
        }).join("");
      }
    }
  }
};
