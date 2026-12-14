/**
 * HOSHIZAKI (THAILAND) — V2.4 Unified 4-Department Hub, Blinking Alerts & 360° Controller
 */
window.HTH_APP = {
  activeRole: localStorage.getItem("HTH_V2_ROLE") || "ADMIN",
  activeView: "hub",

  toast(msg) {
    const el = document.getElementById("toastBox");
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(window._v2Toast);
    window._v2Toast = setTimeout(() => { el.style.display = "none"; }, 3600);
  },

  openModal(id) { document.getElementById(id).classList.add("open"); },
  closeModal(id) { document.getElementById(id).classList.remove("open"); },

  toggleSidebar() {
    document.getElementById("sidebar").classList.toggle("open");
  },

  updateAlertBadges() {
    const pendingQts = (window.HTH_API.store.quotations || []).filter(q => q.status === "PENDING_MANAGER_APPROVAL").length;
    const pendingDsp = (window.HTH_API.store.dispatchQueue || []).filter(d => d.queueStatus === "PENDING_DISPATCH" || !d.techConfirmedQueue).length;

    const qtBadge = document.getElementById("qtBlinkBadge");
    if (qtBadge) {
      if (pendingQts > 0) {
        qtBadge.style.display = "inline-block";
        qtBadge.textContent = `🔔 ${pendingQts}`;
        qtBadge.className = "badge b-red blink-alert";
      } else {
        qtBadge.style.display = "inline-block";
        qtBadge.textContent = "TH/EN";
        qtBadge.className = "badge b-amber";
      }
    }

    const dspBadge = document.getElementById("dspBlinkBadge");
    if (dspBadge) {
      if (pendingDsp > 0) {
        dspBadge.style.display = "inline-block";
        dspBadge.textContent = `🔔 ${pendingDsp}`;
        dspBadge.className = "badge b-red blink-alert";
      } else {
        dspBadge.style.display = "inline-block";
        dspBadge.textContent = "OK";
        dspBadge.className = "badge b-green";
      }
    }

    const topAlertBtn = document.getElementById("topAlertSummaryBtn");
    if (topAlertBtn) {
      const totalAlerts = pendingQts + pendingDsp;
      if (totalAlerts > 0) {
        topAlertBtn.style.display = "inline-flex";
        topAlertBtn.innerHTML = `🔔 รออนุมัติ QT: ${pendingQts} | รอคิวช่าง: ${pendingDsp}`;
      } else {
        topAlertBtn.style.display = "none";
      }
    }
  },

  applyRoleUi() {
    const roleCfg = window.HTH_V2_CONFIG.ROLES[this.activeRole] || window.HTH_V2_CONFIG.ROLES.ADMIN;
    document.getElementById("roleStatusBtn").textContent = roleCfg.label;
    document.querySelectorAll(".sb-btn[data-view]").forEach(btn => {
      const v = btn.getAttribute("data-view");
      btn.classList.toggle("locked", !roleCfg.views.includes(v));
    });

    const env = window.HTH_V2_CONFIG.ENV_MODE;
    const envEl = document.getElementById("envBadge");
    envEl.textContent = env === "LIVE" ? "🟢 LIVE PRODUCTION" : "🟡 V2 SANDBOX MODE";
    envEl.className = "env-badge " + (env === "LIVE" ? "env-live" : "env-sandbox");
  },

  switchView(viewName) {
    const roleCfg = window.HTH_V2_CONFIG.ROLES[this.activeRole] || window.HTH_V2_CONFIG.ROLES.ADMIN;
    if (!roleCfg.views.includes(viewName)) {
      this.openModal("roleModal");
      this.toast("🔒 หน้านี้จำกัดสิทธิ์เฉพาะแผนก กรุณากรอก PIN เพื่อเข้าใช้งาน");
      return;
    }
    this.activeView = viewName;
    document.getElementById("sidebar").classList.remove("open");
    document.querySelectorAll(".sb-btn[data-view]").forEach(b => {
      b.classList.toggle("active", b.getAttribute("data-view") === viewName);
    });
    document.querySelectorAll(".view-panel").forEach(p => p.classList.remove("active"));
    document.getElementById("view-" + viewName).classList.add("active");

    const titles = {
      hub: "หน้าหลักรวม 4 แผนก & ผังขั้นตอนงานบริการ / Unified Operations Hub",
      intake: "1. รับเรื่อง & คัดแยกเคส / Inbound Intake & Dealer Handover (TH/EN)",
      quotation: "2. ใบเสนอราคาทางการ (TH/EN) / Official Quotation, Approval & Billing Link",
      dispatch: "3. บอร์ดคิวงานช่าง & คอนเฟิร์มความพร้อมประจำวัน / Central Tech Dispatch Board",
      jobreport: "4. ใบงานช่างรูปแบบเดิม (TH/EN) / Field Service Job Report (Dual-Copy PDF)",
      insp_pm: "5. ใบตรวจเช็กสภาพเครื่อง & ใบรายงาน PM / Machine Inspection & PM Report",
      service: "🔍 ค้นหา S/N 360° ข้ามทุกแผนก / Cross-Department 360° S/N Lookup",
      sales: "💼 ฝ่ายขายและการตลาด / Sales & Dealers Registry (243 Dealers & 165 POs)",
      warehouse: "📦 แผนกคลังสินค้า & จัดซื้อ GIT / Warehouse & GIT Control"
    };
    document.getElementById("pageHeading").textContent = titles[viewName] || titles.hub;

    if (viewName === "insp_pm") window.HTH_JOB.renderInspPmHistory();
    if (viewName === "quotation") {
      window.HTH_WORKFLOW.renderQuotationsTable();
      window.HTH_WORKFLOW.updateQtApprovalBanner();
    }
    if (viewName === "dispatch") window.HTH_DISPATCH.renderDispatchBoard();
    if (viewName === "jobreport") window.HTH_JOB.renderJobReportsHistory();
  },

  verifyRolePin() {
    const role = document.getElementById("roleSelect").value;
    const pin = document.getElementById("rolePin").value.trim();
    const expected = (window.HTH_V2_CONFIG.ROLES[role] || {}).pin || "9999";
    if (pin !== expected && pin !== "9999") {
      this.toast("❌ รหัส PIN ไม่ถูกต้อง");
      return;
    }
    this.activeRole = role;
    localStorage.setItem("HTH_V2_ROLE", role);
    this.applyRoleUi();
    this.closeModal("roleModal");
    this.toast("✅ สลับสิทธิ์เป็น " + role + " เรียบร้อยแล้ว");
  },

  saveEnvSettings() {
    const mode = document.getElementById("envModeSelect").value;
    const sbUrl = document.getElementById("sandboxUrlInput").value.trim();
    const lvUrl = document.getElementById("liveUrlInput").value.trim();
    window.HTH_V2_CONFIG.ENV_MODE = mode;
    if (sbUrl) window.HTH_V2_CONFIG.GAS_URLS.SANDBOX = sbUrl;
    if (lvUrl) window.HTH_V2_CONFIG.GAS_URLS.LIVE = lvUrl;
    localStorage.setItem("HTH_V2_ENV_MODE", mode);
    localStorage.setItem("HTH_V2_GAS_SANDBOX", window.HTH_V2_CONFIG.GAS_URLS.SANDBOX);
    localStorage.setItem("HTH_V2_GAS_LIVE", window.HTH_V2_CONFIG.GAS_URLS.LIVE);
    const tgTok = document.getElementById("directTgTokenInput")?.value.trim() || "";
    const tgChat = document.getElementById("directTgChatInput")?.value.trim() || "";
    localStorage.setItem("HTH_V2_DIRECT_TG_TOKEN", tgTok);
    localStorage.setItem("HTH_V2_DIRECT_TG_CHAT", tgChat);
    this.applyRoleUi();
    this.closeModal("envModal");
    this.toast("✅ บันทึกการตั้งค่าการเชื่อมต่อ (" + mode + ") เรียบร้อย");
  },

  async testGasConnection() {
    const mode = document.getElementById("envModeSelect").value;
    const url = mode === "LIVE"
      ? document.getElementById("liveUrlInput").value.trim()
      : document.getElementById("sandboxUrlInput").value.trim();
    const box = document.getElementById("envHealthStatus");
    if (!url) {
      box.innerHTML = "❌ กรุณาระบุ Web App URL ก่อนทดสอบ";
      return;
    }
    box.style.background = "#eff6ff";
    box.style.color = "#1d4ed8";
    box.innerHTML = "⏳ กำลังทดสอบเชื่อมต่อ Google Apps Script (" + mode + ")...";
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "HEALTH_CHECK" })
      });
      const data = await res.json();
      if (data && data.status === "OK") {
        box.style.background = "#ecfdf5";
        box.style.borderColor = "#86efac";
        box.style.color = "#15803d";
        box.innerHTML = `✅ เชื่อมต่อสำเร็จ! Sheet: <strong>${data.sheetName || "Connected"}</strong> | Version: <strong>${data.version || "v1212.0"}</strong>`;
        this.toast("✅ เชื่อมต่อ Google Sheet (" + (data.sheetName || mode) + ") สำเร็จ!");
      } else {
        throw new Error(data && data.message ? data.message : "INVALID_RESPONSE");
      }
    } catch (err) {
      box.style.background = "#fef2f2";
      box.style.borderColor = "#fecaca";
      box.style.color = "#b91c1c";
      box.innerHTML = `⚠️ เชื่อมต่อไม่สำเร็จ: ${err.message || err}`;
    }
  },

  async runServiceSnSearch(preset) {
    const input = document.getElementById("svcSnInput");
    const sn = (preset || input.value).trim().toUpperCase();
    if (!sn) return;
    input.value = sn;

    const box = document.getElementById("svcSnResult");
    box.innerHTML = `<div style="color:var(--muted);">⏳ กำลังดึงข้อมูล 360° ข้ามแผนกสำหรับ S/N: <strong>${sn}</strong>...</div>`;
    const records = await window.HTH_API.searchSerial(sn);

    const linkedTks = window.HTH_API.store.tickets.filter(t => t.serialNumber === sn);
    const linkedQts = window.HTH_API.store.quotations.filter(q => q.serialNumber === sn);
    const linkedDsps = window.HTH_API.store.dispatchQueue.filter(d => d.serialNumber === sn);
    const linkedJobs = window.HTH_API.store.jobReports.filter(j => j.serialNumber === sn);
    const linkedIp = window.HTH_API.store.inspPmReports.filter(r => r.serialNumber === sn);

    const linkedHtml = `
      <div class="card" style="background:#f8fafc;margin-top:10px;">
        <div class="card-hdr">
          <span class="card-title">🔗 เอกสารเชื่อมโยงข้ามแผนก (Service • บัญชี • คิวช่าง • Sales &amp; Marketing) สำหรับ S/N: ${sn}</span>
          <span class="badge b-blue">Tickets: ${linkedTks.length} | QT: ${linkedQts.length} | Queue: ${linkedDsps.length} | Job: ${linkedJobs.length} | Insp/PM: ${linkedIp.length}</span>
        </div>
        <div class="grid-3">
          <div>
            <strong>📞 รับเรื่อง &amp; คิวงานช่าง (Intake &amp; Dispatch):</strong>
            <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">
              ${(linkedTks.length || linkedDsps.length)
                ? [
                    ...linkedTks.map(t => `• <strong>${t.ticketId}</strong>: ${t.serviceType}`),
                    ...linkedDsps.map(d => `• <strong>${d.dispatchId}</strong>: ${d.scheduleDate} ${d.scheduleTime} (${d.technician || "รอระบุช่าง"})`)
                  ].join("<br/>")
                : "ยังไม่มีประวัติรับเรื่อง/คิวช่าง"}
            </div>
          </div>
          <div>
            <strong>💰 ใบเสนอราคา &amp; สถานะบัญชี (QT &amp; Accounting):</strong>
            <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">
              ${linkedQts.length ? linkedQts.map(q => `• <strong>${q.qtNumber}</strong> (${q.qtRound}): ${q.status} | วางบิล: ${q.billingNoteNo} | ใบกำกับฯ: ${q.taxInvoiceNo}`).join("<br/>") : "ยังไม่มีใบเสนอราคา"}
            </div>
          </div>
          <div>
            <strong>📋 Job / Inspection / PM Reports:</strong>
            <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">
              ${(linkedJobs.length || linkedIp.length)
                ? [
                    ...linkedJobs.map(j => `• <strong>${j.jobId}</strong> (${j.jobDate}): ${j.detectedCause}`),
                    ...linkedIp.map(r => `• <strong>${r.docId}</strong> (${r.reportType} อ้างอิง ${r.refJobId})`)
                  ].join("<br/>")
                : "ยังไม่มีบันทึกใบงานซ่อม/PM"}
            </div>
          </div>
        </div>
      </div>
    `;

    if (!records.length) {
      box.innerHTML = `<div style="background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;padding:8px 10px;border-radius:8px;">⚠️ ไม่พบหมายเลขเครื่อง S/N: <strong>${sn}</strong> ในฐานข้อมูลหลัก (แสดงเอกสารเชื่อมโยงด้านล่าง)</div>` + linkedHtml;
      return;
    }

    box.innerHTML = records.map((r, i) => {
      const isHold = String(r.status || "").toUpperCase().includes("HOLD") || (r.damageHoldNotes && r.damageHoldNotes.length > 0);
      const holdBanner = isHold
        ? `<div style="background:#fef2f2;border:1px solid #f87171;color:#991b1b;padding:6px 10px;border-radius:6px;margin-bottom:6px;font-weight:700;">🚨 แจ้งเตือนเครื่องติดสถานะ HOLD / DAMAGE: ${(r.damageHoldNotes && r.damageHoldNotes.join(" ; ")) || r.warehouseRemark}</div>`
        : "";
      return `
        <div style="margin-bottom:10px;">
          ${records.length > 1 ? `<div class="badge b-blue" style="margin-bottom:4px;">พบ S/N ซ้ำข้ามรุ่น (${i+1}/${records.length})</div>` : ""}
          ${holdBanner}
          <div class="sn-grid">
            <div class="sn-cell"><div class="sn-k">1. Serial Number</div><div class="sn-v" style="color:var(--primary);">${r.serialNumber}</div></div>
            <div class="sn-cell"><div class="sn-k">2. รุ่นเครื่อง (Model)</div><div class="sn-v">${r.model}</div></div>
            <div class="sn-cell"><div class="sn-k">3. ตัวแทนจำหน่าย</div><div class="sn-v">${r.dealerName}</div></div>
            <div class="sn-cell"><div class="sn-k">4. ลูกค้า / หน้างาน</div><div class="sn-v">${r.customerName}</div></div>
            <div class="sn-cell"><div class="sn-k">5. พนักงานขาย (PIC)</div><div class="sn-v">${r.salesperson}</div></div>
            <div class="sn-cell"><div class="sn-k">6. เอกสาร QT / DO</div><div class="sn-v">${r.qtNumber}</div></div>
            <div class="sn-cell"><div class="sn-k">7. Customer PO</div><div class="sn-v">${r.poNumber}</div></div>
            <div class="sn-cell"><div class="sn-k">8. Blanket / Factory PO</div><div class="sn-v">${r.blanketOrder} / ${r.factoryPo}</div></div>
            <div class="sn-cell"><div class="sn-k">9. วันที่ติดตั้ง</div><div class="sn-v">${r.installDate}</div></div>
            <div class="sn-cell"><div class="sn-k">10. สิ้นสุดรับประกัน</div><div class="sn-v">${r.warrantyEnd}</div></div>
            <div class="sn-cell"><div class="sn-k">11. สถานะปัจจุบัน</div><div class="sn-v">${r.status}</div></div>
            <div class="sn-cell"><div class="sn-k">12. หมายเหตุคลัง</div><div class="sn-v">${r.warehouseRemark}</div></div>
          </div>
          <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="HTH_APP.switchView('intake');document.getElementById('tkSnInput').value='${r.serialNumber}';HTH_WORKFLOW.lookupSerialForIntake('${r.serialNumber}')">📞 เปิดเคสรับเรื่อง</button>
            <button class="btn btn-navy" onclick="HTH_APP.switchView('jobreport');HTH_JOB.resetJobReportForm();HTH_JOB.lookupSerial('${r.serialNumber}')">📋 เปิด Job Report</button>
            <button class="btn btn-amber" onclick="HTH_APP.switchView('quotation');HTH_WORKFLOW.resetQuotationForm('QT-1');document.getElementById('qtSn').value='${r.serialNumber}';document.getElementById('qtModel').value='${r.model}';document.getElementById('qtDealer').value='${r.dealerName}';document.getElementById('qtCustomer').value='${r.customerName}'">💰 สร้างใบเสนอราคา</button>
          </div>
        </div>
      `;
    }).join("") + linkedHtml;
  },

  renderSalesAndWarehouseTables() {
    const dKw = (document.getElementById("salesDealerSearch")?.value || "").trim().toUpperCase();
    const dealers = (window.HTH_API.cache.dealers || []).filter(d =>
      !dKw || `${d.Customer_Code} ${d.Company_Name} ${d.Sales_PIC}`.toUpperCase().includes(dKw)
    );
    const dBody = document.getElementById("salesDealersBody");
    if (dBody) {
      dBody.innerHTML = dealers.slice(0, 40).map(d => `
        <tr>
          <td><strong>${d.Customer_Code}</strong></td>
          <td>${d.Company_Name}</td>
          <td><span class="badge b-gray">${d.Account_Type}</span></td>
          <td><span class="badge b-blue">${d.Sales_PIC || "-"}</span></td>
        </tr>
      `).join("");
    }

    const pKw = (document.getElementById("salesPoSearch")?.value || "").trim().toUpperCase();
    const pos = (window.HTH_API.cache.pos || []).filter(p =>
      !pKw || `${p.PO_Number} ${p.Model_Items} ${p.Delivery_Status}`.toUpperCase().includes(pKw)
    );
    const pBody = document.getElementById("salesPoBody");
    if (pBody) {
      pBody.innerHTML = pos.slice(0, 40).map(p => `
        <tr>
          <td><strong>${p.PO_Number}</strong></td>
          <td>${p.Model_Items}</td>
          <td>${p.Qty}</td>
          <td>${p.ETA_Date || "-"}</td>
          <td><span class="badge b-amber">${p.Delivery_Status}</span></td>
        </tr>
      `).join("");
    }

    const cKw = (document.getElementById("whCatalogSearch")?.value || "").trim().toUpperCase();
    const cats = (window.HTH_API.cache.catalog || []).filter(c =>
      !cKw || `${c.Model} ${c.Category}`.toUpperCase().includes(cKw)
    );
    const cBody = document.getElementById("whCatalogBody");
    if (cBody) {
      cBody.innerHTML = cats.slice(0, 40).map(c => {
        const tier = String(c.Stock_Tier || "");
        const cls = tier.includes("Ready") ? "b-green" : (tier.includes("Incoming") ? "b-amber" : "b-red");
        return `
          <tr>
            <td><strong>${c.Model}</strong></td>
            <td>${c.Category}</td>
            <td>${c.Power_Supply}</td>
            <td><span class="badge ${cls}">${tier}</span></td>
          </tr>
        `;
      }).join("");
    }

    const pendBody = document.getElementById("whPendingBody");
    if (pendBody) {
      pendBody.innerHTML = (window.HTH_API.cache.pendingSn || []).slice(0, 35).map(p => `
        <tr>
          <td><strong>${p.Model}</strong></td>
          <td>${p.Factory_PO}</td>
          <td>${p.Location}</td>
          <td>${p.Allocated_Customer}</td>
          <td><span class="badge b-amber">${p.Allocation_Status}</span></td>
        </tr>
      `).join("");
    }

    const dmgBody = document.getElementById("whHoldBody");
    if (dmgBody) {
      dmgBody.innerHTML = (window.HTH_API.cache.damageHold || []).slice(0, 35).map(d => `
        <tr>
          <td><strong>${d.Model}</strong></td>
          <td><strong>${d.Serial_Number}</strong></td>
          <td style="font-size:11px;">${d.Condition_Remark}</td>
        </tr>
      `).join("");
    }
  }
};

window.addEventListener("load", async () => {
  window.HTH_API.initStore();
  window.HTH_APP.applyRoleUi();
  document.getElementById("envModeSelect").value = window.HTH_V2_CONFIG.ENV_MODE;
  document.getElementById("sandboxUrlInput").value = window.HTH_V2_CONFIG.GAS_URLS.SANDBOX;
  document.getElementById("liveUrlInput").value = window.HTH_V2_CONFIG.GAS_URLS.LIVE;

  await window.HTH_API.loadLocalDatasets();
  window.HTH_WORKFLOW.init();
  window.HTH_DISPATCH.init();
  window.HTH_JOB.init();
  window.HTH_APP.renderSalesAndWarehouseTables();
  if (document.getElementById("directTgTokenInput")) {
    document.getElementById("directTgTokenInput").value = localStorage.getItem("HTH_V2_DIRECT_TG_TOKEN") || "";
    document.getElementById("directTgChatInput").value = localStorage.getItem("HTH_V2_DIRECT_TG_CHAT") || "";
  }
  window.HTH_APP.runServiceSnSearch("R01962A");
  window.HTH_APP.updateAlertBadges();

  if (window.location.hash && window.location.hash.startsWith("#track=")) {
    const trackId = decodeURIComponent(window.location.hash.replace("#track=", "")).trim();
    if (trackId) window.HTH_DISPATCH.openCustomerTrackingModal(trackId);
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
});
