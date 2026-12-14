/**
 * HOSHIZAKI (THAILAND) — V2 Unified 4-Department Hub & Views Controller
 */
window.HTH_APP = {
  activeRole: localStorage.getItem("HTH_V2_ROLE") || "ADMIN",
  activeView: "hub",

  toast(msg) {
    const el = document.getElementById("toastBox");
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(window._v2Toast);
    window._v2Toast = setTimeout(() => { el.style.display = "none"; }, 3400);
  },

  openModal(id) { document.getElementById(id).classList.add("open"); },
  closeModal(id) { document.getElementById(id).classList.remove("open"); },

  toggleSidebar() {
    document.getElementById("sidebar").classList.toggle("open");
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
      hub: "หน้าหลักรวม 4 แผนก (Unified 4-Department Operations Hub)",
      wizard: "ฟอร์มปฏิบัติงานช่าง 4 ขั้นตอน (Service / PM / Inspection Report)",
      service: "แผนกบริการ Service : ค้นหา S/N 360° (14 คอลัมน์) & ผู้ช่วยวิเคราะห์ Error Code",
      sales: "แผนกขาย Sales : ติดตามต่อประกัน 60 วัน, ทะเบียนดีลเลอร์ 243 บริษัท & PO ต่างประเทศ",
      warehouse: "คลังสินค้า & จัดซื้อ GIT : สแกนจับคู่ S/N (1,355) & ตรวจสภาพ QC Hold (616)"
    };
    document.getElementById("pageHeading").textContent = titles[viewName] || titles.hub;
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
      box.innerHTML = `⚠️ เชื่อมต่อไม่สำเร็จ: ${err.message || err} (ตรวจสอบสิทธิ์ Deploy = Anyone และตั้งค่า SPREADSHEET_ID ใน Script Properties)`;
    }
  },

  async runServiceSnSearch(preset) {
    const input = document.getElementById("svcSnInput");
    const sn = (preset || input.value).trim().toUpperCase();
    if (!sn) return;
    input.value = sn;

    const box = document.getElementById("svcSnResult");
    box.innerHTML = `<div style="color:var(--muted);">⏳ กำลังค้นหา S/N: <strong>${sn}</strong>...</div>`;
    const records = await window.HTH_API.searchSerial(sn);
    if (!records.length) {
      box.innerHTML = `<div style="background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;padding:8px 10px;border-radius:8px;">⚠️ ไม่พบหมายเลขเครื่อง S/N: <strong>${sn}</strong></div>`;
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
            <button class="btn btn-navy" onclick="HTH_APP.openWizardWithSn('${r.serialNumber}','SERVICE')">🛠️ เปิด Service Report</button>
            <button class="btn btn-green" onclick="HTH_APP.openWizardWithSn('${r.serialNumber}','PM')">✨ เปิด PM Report</button>
            <button class="btn btn-primary" onclick="HTH_APP.openWizardWithSn('${r.serialNumber}','INSPECTION')">📋 เปิด Inspection Report</button>
          </div>
        </div>
      `;
    }).join("");
  },

  openWizardWithSn(sn, mode) {
    this.switchView("wizard");
    window.HTH_WIZARD.setReportMode(mode);
    window.HTH_WIZARD.goStep(1);
    window.HTH_WIZARD.lookupSerialForWizard(sn);
  },

  renderSalesAndWarehouseTables() {
    // Dealers (243)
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

    // Foreign PO Tracking (165 lots)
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

    // 3-Tier Catalog (582 models - Strict No-Price)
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

    // Pending S/N (1,355) & QC Hold (616)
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
  window.HTH_APP.applyRoleUi();
  document.getElementById("envModeSelect").value = window.HTH_V2_CONFIG.ENV_MODE;
  document.getElementById("sandboxUrlInput").value = window.HTH_V2_CONFIG.GAS_URLS.SANDBOX;
  document.getElementById("liveUrlInput").value = window.HTH_V2_CONFIG.GAS_URLS.LIVE;

  await window.HTH_API.loadLocalDatasets();
  window.HTH_WIZARD.init();
  window.HTH_WIZARD.searchPartsForWizard();
  window.HTH_APP.renderSalesAndWarehouseTables();
  window.HTH_APP.runServiceSnSearch("R01962A");

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
});
