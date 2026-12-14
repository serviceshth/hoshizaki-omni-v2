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
    if (window.innerWidth <= 900) {
      document.getElementById("sidebar").classList.toggle("open");
    } else {
      document.body.classList.toggle("sidebar-collapsed");
    }
  },

  toggleCompactUi() {
    const isCompact = document.body.classList.toggle("compact-ui");
    const btn = document.getElementById("compactModeBtn");
    if (btn) {
      btn.textContent = isCompact ? "🔽 แสดงส่วนหัวเต็ม" : "🔼 ซ่อนส่วนหัว";
      btn.classList.toggle("btn-primary", isCompact);
    }
    this.toast(isCompact ? "🔼 เปิดโหมดพื้นที่แสดงผลสูงสุด (ซ่อนส่วนหัว)" : "🔽 แสดงส่วนหัวเต็มรูปแบบ");
  },

  toggleCollapsibleSection(secId, btnEl) {
    const el = document.getElementById(secId);
    if (!el) return;
    const collapsed = el.classList.toggle("collapsed-body");
    if (btnEl) {
      btnEl.textContent = collapsed ? "🔽 ขยายข้อมูลด้านบน" : "🔼 ย่อข้อมูลด้านบน";
    }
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

  refreshAllStaffDropdowns() {
    const cfg = window.HTH_V2_CONFIG;
    if (!cfg || !cfg.getFieldTechFleet) return;

    const fleet = cfg.getFieldTechFleet();
    const issuers = cfg.getIssuersList();
    const checkers = cfg.getCheckersList();
    const approvers = cfg.getApproversList();

    const fillSelect = (id, items, firstBlankLabel) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const prev = sel.value;
      let html = firstBlankLabel ? `<option value="">${firstBlankLabel}</option>` : "";
      html += items.map(v => `<option value="${v}">${v}</option>`).join("");
      sel.innerHTML = html;
      if (prev && items.includes(prev)) sel.value = prev;
    };

    fillSelect("qtIssueByName", issuers, null);
    fillSelect("qtCheckedByName", checkers, null);
    fillSelect("qtManagerName", approvers, null);

    const techLabels = fleet.map(t => t.techName);
    fillSelect("dspFilterTech", techLabels, "แสดงช่างทุกคน / All Technicians");
    fillSelect("dspTechSelect", techLabels, "-- เลือกช่างผู้รับผิดชอบ --");
    fillSelect("jrTechSelect", techLabels, null);
  },

  renderStaffManagerTable() {
    const tbody = document.getElementById("staffManagerBody");
    if (!tbody) return;
    const list = window.HTH_V2_CONFIG.SERVICE_STAFF || [];
    tbody.innerHTML = list.map((s, idx) => `
      <tr>
        <td style="text-align:center;font-weight:700;">${idx + 1}</td>
        <td><input type="text" value="${s.fullName || ""}" style="min-width:175px;" onchange="HTH_APP.updateStaffField(${idx},'fullName',this.value)" /></td>
        <td><input type="text" value="${s.nickname || ""}" style="width:95px;" onchange="HTH_APP.updateStaffField(${idx},'nickname',this.value)" /></td>
        <td><input type="text" value="${s.position || ""}" style="min-width:155px;" onchange="HTH_APP.updateStaffField(${idx},'position',this.value)" /></td>
        <td><input type="text" value="${s.department || ""}" style="min-width:210px;" onchange="HTH_APP.updateStaffField(${idx},'department',this.value)" /></td>
        <td><input type="text" value="${s.email || ""}" style="min-width:165px;" onchange="HTH_APP.updateStaffField(${idx},'email',this.value)" /></td>
        <td><input type="text" value="${s.phone || ""}" style="width:110px;" onchange="HTH_APP.updateStaffField(${idx},'phone',this.value)" /></td>
        <td><input type="text" value="${s.ext || ""}" style="width:125px;" onchange="HTH_APP.updateStaffField(${idx},'ext',this.value)" /></td>
        <td>
          <select style="width:105px;" onchange="HTH_APP.updateStaffField(${idx},'region',this.value)">
            <option value="BKK" ${(s.region || "BKK") === "BKK" ? "selected" : ""}>BKK (ส่วนกลาง)</option>
            <option value="OUTSOURCE" ${s.region === "OUTSOURCE" ? "selected" : ""}>OUTSOURCE</option>
          </select>
        </td>
        <td style="white-space:nowrap;font-size:11px;">
          <label title="ช่างออกหน้างาน / Field Tech"><input type="checkbox" ${s.isFieldTech ? "checked" : ""} onchange="HTH_APP.updateStaffField(${idx},'isFieldTech',this.checked)" /> ช่าง</label>&nbsp;
          <label title="ผู้จัดทำ QT / Issue By"><input type="checkbox" ${s.isIssuer ? "checked" : ""} onchange="HTH_APP.updateStaffField(${idx},'isIssuer',this.checked)" /> ออกQT</label>&nbsp;
          <label title="ผู้ตรวจสอบ / Checked By"><input type="checkbox" ${s.isChecker ? "checked" : ""} onchange="HTH_APP.updateStaffField(${idx},'isChecker',this.checked)" /> ตรวจ</label>&nbsp;
          <label title="ผู้อนุมัติ / Approved By"><input type="checkbox" ${s.isApprover ? "checked" : ""} onchange="HTH_APP.updateStaffField(${idx},'isApprover',this.checked)" /> อนุมัติ</label>&nbsp;
          <label title="เปิดใช้งาน / Active"><input type="checkbox" ${s.active !== false ? "checked" : ""} onchange="HTH_APP.updateStaffField(${idx},'active',this.checked)" /> Active</label>
        </td>
        <td><button class="btn" style="padding:3px 7px;color:#b91c1c;" onclick="HTH_APP.removeStaffRow(${idx})">ลบ</button></td>
      </tr>
    `).join("");
  },

  updateStaffField(idx, field, val) {
    const list = window.HTH_V2_CONFIG.SERVICE_STAFF;
    if (!list || !list[idx]) return;
    list[idx][field] = val;
  },

  addStaffRow() {
    const list = window.HTH_V2_CONFIG.SERVICE_STAFF;
    const nextNum = list.length + 1;
    list.push({
      staffId: "STF-" + String(nextNum).padStart(2, "0"),
      fullName: "Mr.New Staff",
      nickname: "New",
      position: "Services Staff",
      department: "Service and Japanese Corporate Department / Service unit",
      email: "service@hoshizaki.co.th",
      phone: "09x-xxx-xxxx",
      ext: "-",
      region: "BKK",
      isFieldTech: true,
      isIssuer: false,
      isChecker: false,
      isApprover: false,
      active: true,
      currentLat: 13.8685,
      currentLng: 100.5782,
      currentPlace: "สำนักงานใหญ่ ซ.วิภาวดีรังสิต 64 (พร้อมปฏิบัติงาน)",
      workState: "AVAILABLE",
      etaFinishMin: 0,
      vanStockSummary: "พร้อมเบิกอะไหล่จากส่วนกลาง กทม."
    });
    this.renderStaffManagerTable();
    this.toast("➕ เพิ่มแถวพนักงานใหม่แล้ว กรอกชื่อและกด 'บันทึก & อัปเดตทุกหน้าจอ'");
  },

  removeStaffRow(idx) {
    const list = window.HTH_V2_CONFIG.SERVICE_STAFF;
    if (!list || list.length <= 1) {
      this.toast("⚠️ ต้องมีรายชื่อพนักงานอย่างน้อย 1 คนในระบบ");
      return;
    }
    const removed = list.splice(idx, 1);
    this.renderStaffManagerTable();
    this.toast(`🗑️ ลบรายชื่อ ${removed[0]?.fullName || ""} ออกจากรายการแล้ว (กดบันทึกเพื่อยืนยัน)`);
  },

  resetStaffDirectoryDefault() {
    window.HTH_V2_CONFIG.SERVICE_STAFF = JSON.parse(JSON.stringify(window.HTH_V2_DEFAULT_SERVICE_STAFF || []));
    localStorage.setItem("HTH_V2_SERVICE_STAFF", JSON.stringify(window.HTH_V2_CONFIG.SERVICE_STAFF));
    this.renderStaffManagerTable();
    this.refreshAllStaffDropdowns();
    if (window.HTH_DISPATCH) {
      window.HTH_DISPATCH.renderRadarMap();
      window.HTH_DISPATCH.renderDispatchBoard();
    }
    this.toast("🔄 รีเซ็ตรายชื่อพนักงานแผนกช่างเป็นชุดมาตรฐาน 8 ท่าน + Outsource เรียบร้อย!");
  },

  saveStaffDirectory() {
    const list = window.HTH_V2_CONFIG.SERVICE_STAFF || [];
    localStorage.setItem("HTH_V2_SERVICE_STAFF", JSON.stringify(list));
    this.refreshAllStaffDropdowns();
    if (window.HTH_DISPATCH) {
      window.HTH_DISPATCH.renderRadarMap();
      window.HTH_DISPATCH.renderDispatchBoard();
    }
    window.HTH_API.postGas({ action: "SAVE_STAFF_DIRECTORY", staffList: list }).catch(() => {});
    this.closeModal("staffModal");
    this.toast(`✅ บันทึกข้อมูลพนักงานแผนกช่าง (${list.length} รายการ) และอัปเดตทุกหน้าจอเรียบร้อย!`);
  },

  renderExecutiveKpiAndAudit() {
    const store = window.HTH_API.store;
    const jobs = store.jobReports || [];
    const qts = store.quotations || [];
    const pms = store.inspPmReports || [];
    const dsps = store.dispatchQueue || [];

    const firstVisitDone = jobs.filter(j => j.resultStatus === "COMPLETED_FIRST_VISIT").length;
    const ftfPct = jobs.length ? Math.round((firstVisitDone / jobs.length) * 100) : 100;
    const pendingVerifyOrApprove = qts.filter(q =>
      q.status === "PENDING_MANAGER_APPROVAL" ||
      (!String(q.issueByName || "").toLowerCase().includes("wanwipha") && !q.wanwiphaVerified)
    ).length;

    const nowMs = Date.now();
    const pmDue30 = pms.filter(r => {
      const d = r.pmChecklist && r.pmChecklist.nextPmDate;
      if (!d || d === "-") return false;
      const diffDays = Math.ceil((Date.parse(d) - nowMs) / (24 * 60 * 60 * 1000));
      return diffDays <= 30;
    }).length;

    const activeQueueCount = dsps.filter(d => d.workProgress !== "COMPLETED").length;

    const elFtf = document.getElementById("kpiServiceFtf");
    const elQtPend = document.getElementById("kpiServiceQtPend");
    const elPmDue = document.getElementById("kpiServicePmDue");
    const elActiveQ = document.getElementById("kpiServiceActiveQ");
    if (elFtf) elFtf.textContent = `${ftfPct}% (${firstVisitDone}/${jobs.length})`;
    if (elQtPend) elQtPend.textContent = `${pendingVerifyOrApprove} ฉบับ`;
    if (elPmDue) elPmDue.textContent = `${pmDue30} เครื่อง`;
    if (elActiveQ) elActiveQ.textContent = `${activeQueueCount} คิว`;

    const auditBody = document.getElementById("hubAuditTrailBody");
    if (auditBody) {
      const logs = store.auditLogs || [];
      if (!logs.length) {
        auditBody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">ยังไม่มีประวัติการออกเอกสาร</td></tr>`;
      } else {
        auditBody.innerHTML = logs.slice(0, 20).map(l => `
          <tr>
            <td style="white-space:nowrap;font-size:11px;">${l.timestamp || "-"}</td>
            <td><span class="badge b-blue">${l.docType || "-"}</span></td>
            <td><strong>${l.docId || "-"}</strong></td>
            <td>${l.actor || "-"}</td>
            <td>${l.customer || "-"} — <span style="color:var(--muted);">${l.summary || ""}</span></td>
          </tr>
        `).join("");
      }
    }
  },

  async syncAuditLogsFromSheet() {
    try {
      const res = await window.HTH_API.postGas({ action: "GET_AUDIT_TRAIL" });
      if (res && res.status === "OK" && Array.isArray(res.logs) && res.logs.length > 0) {
        window.HTH_API.store.auditLogs = res.logs;
        window.HTH_API.saveStore();
        this.renderExecutiveKpiAndAudit();
        this.toast(`🔄 ดึงประวัติ Audit Log ล่าสุด (${res.logs.length} รายการ) จาก Google Sheet เรียบร้อย!`);
        return;
      }
    } catch (e) {}
    this.renderExecutiveKpiAndAudit();
    this.toast("ℹ️ แสดงประวัติ Audit Log ล่าสุดจากหน่วยความจำเครื่อง");
  },

  renderVanStockTable() {
    const tbody = document.getElementById("whVanStockBody");
    if (!tbody) return;
    const list = window.HTH_V2_CONFIG.VAN_STOCK || [];
    tbody.innerHTML = list.map((v, idx) => {
      const isLow = Number(v.qty) <= Number(v.minQty || 1);
      return `
        <tr>
          <td><strong>${v.techName}</strong></td>
          <td><strong>${v.partCode}</strong></td>
          <td>${v.partName}</td>
          <td style="text-align:center;">
            <input type="number" min="0" value="${v.qty}" style="width:62px;text-align:center;" onchange="HTH_APP.updateVanStockQty(${idx}, this.value)" />
          </td>
          <td style="text-align:center;">
            ${isLow ? `<span class="badge b-red blink-alert">⚠️ ใกล้หมด (≤${v.minQty})</span>` : `<span class="badge b-green">✅ พร้อมใช้</span>`}
          </td>
          <td>
            <button class="btn ${isLow ? "btn-amber" : ""}" style="padding:3px 8px;font-size:11px;" onclick="HTH_APP.requestVanReplenishment(${idx})">📦 ขอเบิกเติมคลัง</button>
          </td>
        </tr>
      `;
    }).join("");
  },

  updateVanStockQty(idx, val) {
    const list = window.HTH_V2_CONFIG.VAN_STOCK;
    if (!list || !list[idx]) return;
    list[idx].qty = Math.max(0, Number(val || 0));
    localStorage.setItem("HTH_V2_VAN_STOCK", JSON.stringify(list));
    this.renderVanStockTable();
  },

  deductVanStockForJob(techName, usedParts, jobId) {
    const list = window.HTH_V2_CONFIG.VAN_STOCK || [];
    let deductedCount = 0;
    usedParts.forEach(p => {
      const item = list.find(v => v.techName === techName && v.partCode === p.code);
      if (item) {
        item.qty = Math.max(0, Number(item.qty) - Number(p.qty || 1));
        deductedCount++;
      }
    });
    if (deductedCount > 0) {
      localStorage.setItem("HTH_V2_VAN_STOCK", JSON.stringify(list));
      this.renderVanStockTable();
      window.HTH_API.postGas({ action: "SYNC_VAN_STOCK", vanStock: list, refJobId: jobId }).catch(() => {});
    }
  },

  async requestVanReplenishment(idx) {
    const list = window.HTH_V2_CONFIG.VAN_STOCK || [];
    const item = list[idx];
    if (!item) return;
    const msg = `📦 [VAN STOCK REPLENISHMENT / ขอเบิกอะไหล่เติมรถช่าง]\n• ช่างผู้เบิก: ${item.techName}\n• รหัสอะไหล่: ${item.partCode} — ${item.partName}\n• คงเหลือในรถปัจจุบัน: ${item.qty} ชิ้น (จุดสั่งเติม ≤ ${item.minQty})\n• กรุณาแผนกคลังสินค้าจัดเตรียมเบิกเติมรอบถัดไปครับ`;
    await window.HTH_API.sendBotAlert(msg, null);
    window.HTH_API.postGas({ action: "SYNC_VAN_STOCK", vanStock: list, replenishItem: item }).catch(() => {});
    this.toast(`📦 ส่งใบขอเบิกเติมอะไหล่ [${item.partCode}] ของ ${item.techName} เข้าแผนกคลังสินค้าและกลุ่มแจ้งเตือนแล้ว!`);
  },

  renderCompanyProfileUi() {
    const ho = window.HTH_V2_CONFIG.HEAD_OFFICE;
    const sbEl = document.getElementById("sbHeadOfficeShort");
    if (sbEl) sbEl.textContent = "📍 " + (ho.shortBadge || "Soi Vibhavadi Rangsit 64 HQ");
    const qtBannerEl = document.getElementById("qtPageHeadOfficeBanner");
    if (qtBannerEl) {
      qtBannerEl.textContent = `${ho.addressLine1} ${ho.addressLine2} | ${ho.taxId}`;
    }

    // Populate modal fields if present
    const mapFields = {
      hoCompanyEnInput: ho.companyEn,
      hoCompanyThInput: ho.companyTh,
      hoAddr1Input: ho.addressLine1,
      hoAddr2Input: ho.addressLine2,
      hoTelFaxInput: ho.telFax,
      hoTaxIdInput: ho.taxId,
      hoBankRemarkInput: ho.bankRemark,
      hoExWhRemarkInput: ho.exWarehouseRemark
    };
    Object.entries(mapFields).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.value = val || "";
    });
  },

  resetCompanyProfileDefault() {
    const def = window.HTH_V2_DEFAULT_HEAD_OFFICE;
    if (!def) return;
    Object.assign(window.HTH_V2_CONFIG.HEAD_OFFICE, def);
    localStorage.setItem("HTH_V2_COMPANY_PROFILE", JSON.stringify(window.HTH_V2_CONFIG.HEAD_OFFICE));
    this.renderCompanyProfileUi();
    this.toast("🔄 รีเซ็ตที่อยู่สำนักงานใหญ่เป็น Soi Vibhavadi Rangsit 64 เรียบร้อย!");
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

    // Save editable Head Office / Company Profile
    const ho = window.HTH_V2_CONFIG.HEAD_OFFICE;
    const cEn = document.getElementById("hoCompanyEnInput")?.value.trim();
    const cTh = document.getElementById("hoCompanyThInput")?.value.trim();
    const a1 = document.getElementById("hoAddr1Input")?.value.trim();
    const a2 = document.getElementById("hoAddr2Input")?.value.trim();
    const tf = document.getElementById("hoTelFaxInput")?.value.trim();
    const tx = document.getElementById("hoTaxIdInput")?.value.trim();
    const bk = document.getElementById("hoBankRemarkInput")?.value.trim();
    const ex = document.getElementById("hoExWhRemarkInput")?.value.trim();
    if (cEn) ho.companyEn = cEn;
    if (cTh) ho.companyTh = cTh;
    if (a1) ho.addressLine1 = a1;
    if (a2) ho.addressLine2 = a2;
    if (tf) ho.telFax = tf;
    if (tx) ho.taxId = tx;
    if (bk) ho.bankRemark = bk;
    if (ex) ho.exWarehouseRemark = ex;
    ho.shortBadge = a1 ? a1.slice(0, 32) : "Head Office";
    localStorage.setItem("HTH_V2_COMPANY_PROFILE", JSON.stringify(ho));
    this.renderCompanyProfileUi();

    // Sync Company Profile to Google Sheet if connected
    window.HTH_API.postGas({ action: "SAVE_COMPANY_PROFILE", profile: ho }).catch(() => {});

    this.applyRoleUi();
    this.closeModal("envModal");
    this.toast("✅ บันทึกการตั้งค่าการเชื่อมต่อและข้อมูลที่ตั้งบริษัทเรียบร้อย!");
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
  window.HTH_APP.renderCompanyProfileUi();
  window.HTH_APP.refreshAllStaffDropdowns();
  window.HTH_APP.renderStaffManagerTable();
  window.HTH_APP.renderExecutiveKpiAndAudit();
  window.HTH_APP.renderVanStockTable();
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
