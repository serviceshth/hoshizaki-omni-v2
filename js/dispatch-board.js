/**
 * HOSHIZAKI (THAILAND) — V2.6 Central Technician Radar, Urgent Job Route Matcher & Auto Check-In/Out
 */
window.HTH_DISPATCH = {
  radarRegion: "BKK", // BKK | OUTSOURCE
  urgentPin: null,    // { title, customer, model, sn, locationText, lat, lng, region, contact, phone, symptom }

  init() {
    this.resetDispatchForm();
    this.renderRadarMap();
    this.renderDispatchBoard();
  },

  // Haversine distance in km
  calcDistanceKm(lat1, lng1, lat2, lng2) {
    if (!lat1 || !lng1 || !lat2 || !lng2) return 999;
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
  },

  setRadarRegion(reg) {
    this.radarRegion = reg;
    document.getElementById("radarRegBkkBtn")?.classList.toggle("active", reg === "BKK");
    document.getElementById("radarRegOutsourceBtn")?.classList.toggle("active", reg === "OUTSOURCE");
    this.renderRadarMap();
    if (this.urgentPin) this.analyzeUrgentJobFit();
  },

  getTechLiveStatusList() {
    const fleet = window.HTH_V2_CONFIG.getFieldTechFleet ? window.HTH_V2_CONFIG.getFieldTechFleet() : [];
    const queues = window.HTH_API.store.dispatchQueue || [];

    return fleet.map(tech => {
      const assignedJobs = queues.filter(q => q.technician === tech.techName && q.workProgress !== "COMPLETED");
      const activeJob = assignedJobs.find(q => q.workProgress === "ON_SITE_WORKING")
                     || assignedJobs.find(q => q.workProgress === "EN_ROUTE")
                     || assignedJobs[0]
                     || null;

      let workState = tech.workState;
      let currentLat = tech.currentLat;
      let currentLng = tech.currentLng;
      let currentPlace = tech.currentPlace;
      let destLat = null;
      let destLng = null;
      let destLabel = "";
      let etaFinishMin = tech.etaFinishMin;

      if (activeJob) {
        if (activeJob.workProgress === "ON_SITE_WORKING") {
          workState = "ON_SITE_WORKING";
          currentLat = activeJob.lat || currentLat;
          currentLng = activeJob.lng || currentLng;
          currentPlace = `${activeJob.customerName} (${activeJob.locationText})`;
          etaFinishMin = 25;
        } else if (activeJob.workProgress === "EN_ROUTE") {
          workState = "EN_ROUTE";
          destLat = activeJob.lat || null;
          destLng = activeJob.lng || null;
          destLabel = `${activeJob.customerName} (${activeJob.model})`;
          etaFinishMin = 40;
        } else {
          workState = "SCHEDULED_NEXT";
          destLat = activeJob.lat || null;
          destLng = activeJob.lng || null;
          destLabel = `${activeJob.customerName} (${activeJob.scheduleTime})`;
          etaFinishMin = 15;
        }
      } else {
        workState = "AVAILABLE";
        etaFinishMin = 0;
      }

      return {
        ...tech,
        workState,
        currentLat,
        currentLng,
        currentPlace,
        destLat,
        destLng,
        destLabel,
        etaFinishMin,
        activeJob,
        todayJobCount: assignedJobs.length
      };
    });
  },

  projectToRadarXY(lat, lng, region) {
    // Map lat/lng bounds to SVG viewport (800 x 320)
    const bounds = region === "OUTSOURCE"
      ? { minLat: 12.20, maxLat: 14.50, minLng: 99.60, maxLng: 101.40 }
      : { minLat: 13.65, maxLat: 13.95, minLng: 100.42, maxLng: 100.72 };

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const normX = (clamp(lng, bounds.minLng, bounds.maxLng) - bounds.minLng) / (bounds.maxLng - bounds.minLng);
    const normY = 1 - ((clamp(lat, bounds.minLat, bounds.maxLat) - bounds.minLat) / (bounds.maxLat - bounds.minLat));
    return {
      x: Math.round(75 + normX * 650),
      y: Math.round(45 + normY * 225)
    };
  },

  renderRadarMap() {
    const svgBox = document.getElementById("liveTechRadarSvg");
    const legendBox = document.getElementById("liveTechFleetCards");
    if (!svgBox || !legendBox) return;

    const reg = this.radarRegion;
    const techs = this.getTechLiveStatusList().filter(t => t.region === reg);
    const queues = (window.HTH_API.store.dispatchQueue || []).filter(q => (q.region || "BKK") === reg && q.workProgress !== "COMPLETED");

    const stateMeta = {
      AVAILABLE:       { color: "#16a34a", bg: "#dcfce7", label: "🟢 ว่างพร้อมรับงานด่วน / Available Now" },
      EN_ROUTE:        { color: "#d97706", bg: "#fef3c7", label: "🟡 กำลังเดินทางไปหน้างาน / En Route" },
      ON_SITE_WORKING: { color: "#ea580c", bg: "#ffedd5", label: "🟠 กำลังทำงานหน้างาน / On-Site Working" },
      SCHEDULED_NEXT:  { color: "#0F6CBD", bg: "#dbeafe", label: "🔵 มีคิวรอเข้างาน / Scheduled Next" }
    };

    // Grid & Radar Circles
    let svgElements = `
      <defs>
        <radialGradient id="radarSweep" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#0F6CBD" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#1B365D" stop-opacity="0.03"/>
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="800" height="320" rx="10" fill="#0f172a"/>
      <circle cx="400" cy="160" r="145" fill="url(#radarSweep)" stroke="#1e293b" stroke-width="1.5"/>
      <circle cx="400" cy="160" r="95" fill="none" stroke="#1e293b" stroke-dasharray="4 4"/>
      <circle cx="400" cy="160" r="45" fill="none" stroke="#1e293b" stroke-dasharray="4 4"/>
      <line x1="50" y1="160" x2="750" y2="160" stroke="#1e293b" stroke-width="1"/>
      <line x1="400" y1="15" x2="400" y2="305" stroke="#1e293b" stroke-width="1"/>
      <text x="16" y="24" fill="#93c5fd" font-size="11" font-weight="bold" font-family="Tahoma">
        📡 LIVE FIELD TECH RADAR — ${reg === "OUTSOURCE" ? "PROVINCIAL OUTSOURCE NETWORK (ต่างจังหวัด / Outsource)" : "BANGKOK CENTRAL OPERATIONS (ส่วนกลาง กทม. & ปริมณฑล)"}
      </text>
      <text x="16" y="308" fill="#64748b" font-size="10" font-family="Tahoma">
        🟢 ว่างพร้อมแทรกคิว   🟡 กำลังเดินทาง (เส้นประแสดงเส้นทาง)   🟠 กำลังปฏิบัติงานหน้างาน   🚨 จุดหมายงานด่วนแทรก
      </text>
    `;

    // Plot scheduled job destination pins
    queues.forEach(q => {
      if (!q.lat || !q.lng) return;
      const pt = this.projectToRadarXY(q.lat, q.lng, reg);
      svgElements += `
        <g>
          <rect x="${pt.x - 6}" y="${pt.y - 6}" width="12" height="12" rx="3" fill="${q.isUrgent ? "#dc2626" : "#38bdf8"}" stroke="#ffffff" stroke-width="1.5"/>
          <text x="${pt.x + 10}" y="${pt.y + 4}" fill="#e2e8f0" font-size="10" font-family="Tahoma">
            ${q.isUrgent ? "🚨" : "📍"} ${q.model} (${q.serialNumber})
          </text>
        </g>
      `;
    });

    // Plot Urgent Candidate Pin if active
    if (this.urgentPin && this.urgentPin.region === reg) {
      const up = this.projectToRadarXY(this.urgentPin.lat, this.urgentPin.lng, reg);
      svgElements += `
        <g>
          <circle cx="${up.x}" cy="${up.y}" r="18" fill="#dc2626" fill-opacity="0.28" stroke="#ef4444" stroke-width="2"/>
          <circle cx="${up.x}" cy="${up.y}" r="7" fill="#dc2626" stroke="#ffffff" stroke-width="2"/>
          <text x="${up.x + 12}" y="${up.y - 4}" fill="#fca5a5" font-size="11" font-weight="bold" font-family="Tahoma">
            🚨 งานด่วนใหม่: ${this.urgentPin.customer}
          </text>
          <text x="${up.x + 12}" y="${up.y + 9}" fill="#fde047" font-size="9.5" font-family="Tahoma">
            ${this.urgentPin.model} • ${this.urgentPin.locationText}
          </text>
        </g>
      `;
    }

    // Plot Technician Live GPS & Route Vectors
    techs.forEach(t => {
      const m = stateMeta[t.workState] || stateMeta.AVAILABLE;
      const cur = this.projectToRadarXY(t.currentLat, t.currentLng, reg);

      if (t.destLat && t.destLng) {
        const dst = this.projectToRadarXY(t.destLat, t.destLng, reg);
        svgElements += `
          <line x1="${cur.x}" y1="${cur.y}" x2="${dst.x}" y2="${dst.y}" stroke="${m.color}" stroke-width="2.2" stroke-dasharray="6 4"/>
        `;
      }

      if (this.urgentPin && this.urgentPin.region === reg) {
        const up = this.projectToRadarXY(this.urgentPin.lat, this.urgentPin.lng, reg);
        svgElements += `
          <line x1="${cur.x}" y1="${cur.y}" x2="${up.x}" y2="${up.y}" stroke="#f43f5e" stroke-width="1.2" stroke-dasharray="2 3" opacity="0.75"/>
        `;
      }

      svgElements += `
        <g>
          <circle cx="${cur.x}" cy="${cur.y}" r="13" fill="${m.color}" fill-opacity="0.25" stroke="${m.color}" stroke-width="2"/>
          <circle cx="${cur.x}" cy="${cur.y}" r="6" fill="${m.color}" stroke="#ffffff" stroke-width="1.5"/>
          <text x="${cur.x - 24}" y="${cur.y - 16}" fill="#ffffff" font-size="10.5" font-weight="bold" font-family="Tahoma">
            🚐 ${t.shortName}
          </text>
        </g>
      `;
    });

    svgBox.innerHTML = svgElements;

    // Render Technician Live Status Cards below Radar
    legendBox.innerHTML = techs.map(t => {
      const m = stateMeta[t.workState] || stateMeta.AVAILABLE;
      const navUrl = `https://www.google.com/maps/search/?api=1&query=${t.currentLat},${t.currentLng}`;
      return `
        <div style="background:#fff;border:1.5px solid #cbd5e1;border-left:4px solid ${m.color};border-radius:8px;padding:8px 10px;font-size:11.5px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-bottom:3px;">
            <strong style="color:var(--navy);">${t.techName}</strong>
            <span class="badge" style="background:${m.bg};color:${m.color};">${m.label}</span>
          </div>
          <div style="color:#334155;">📍 <strong>พิกัดปัจจุบัน:</strong> ${t.currentPlace} <a href="${navUrl}" target="_blank" style="color:var(--primary);font-weight:700;">[ดูพิกัด ↗]</a></div>
          <div style="color:var(--muted);">
            🧰 <strong>Van Stock:</strong> ${t.vanStockSummary || "พร้อมเบิกคลัง"}<br/>
            🎯 <strong>จุดหมายถัดไป:</strong> ${t.destLabel || "ไม่มีคิวค้าง (พร้อมรับงานแทรกทันที)"}
            ${t.etaFinishMin > 0 ? ` • ⏱️ คาดว่าเสร็จใน ~<strong>${t.etaFinishMin} นาที</strong>` : ""}
            • งานวันนี้: <strong>${t.todayJobCount} คิว</strong>
          </div>
        </div>
      `;
    }).join("");
  },

  // ============================================================================
  // URGENT JOB INSERTION & SMART ROUTE-FIT ANALYZER
  // ============================================================================
  loadPresetUrgentJob(presetKey) {
    const presets = {
      BKK_LADPRAO: {
        customer: "โรงแรมเซ็นทารา แกรนด์ ลาดพร้าว / Centara Grand Ladprao",
        model: "IM-240ANE",
        sn: "R08812B",
        locationText: "1695 ถ.พหลโยธิน แขวงจตุจักร เขตจตุจักร กทม.",
        lat: 13.8165,
        lng: 100.5612,
        region: "BKK",
        contact: "คุณวิชัย (หัวหน้าช่างอาคาร)",
        phone: "081-555-7890",
        symptom: "ด่วน! เครื่องทำน้ำแข็งห้องจัดเลี้ยงไม่ผลิตน้ำแข็ง มีงานสัมมนาเย็นนี้"
      },
      BKK_SUKHUMVIT: {
        customer: "ร้านซูชิ ฮานะ ทองหล่อ / Sushi Hana Thonglor",
        model: "HFW-147LS4-IC",
        sn: "30747220800008",
        locationText: "ซ.สุขุมวิท 55 (ทองหล่อ 13) เขตวัฒนา กทม.",
        lat: 13.7338,
        lng: 100.5819,
        region: "BKK",
        contact: "คุณเมย์ (ผู้จัดการร้าน)",
        phone: "089-222-3456",
        symptom: "ด่วน! ตู้แช่แข็งปลาดิบอุณหภูมิสูงขึ้น Error E2"
      },
      UPCOUNTRY_OUTSOURCE: {
        customer: "โรงแรมดุสิตธานี หัวหิน / Dusit Thani Hua Hin (Outsource)",
        model: "KM-520MAJ",
        sn: "L01245G",
        locationText: "1349 ถ.เพชรเกษม อ.ชะอำ / หัวหิน จ.เพชรบุรี",
        lat: 12.6685,
        lng: 99.9542,
        region: "OUTSOURCE",
        contact: "คุณสมศักดิ์ (หัวหน้าช่างวิศวกรรม)",
        phone: "032-520-009",
        symptom: "ด่วน! ประสานทีม Outsource ต่างจังหวัดเข้าตรวจเช็กเครื่องทำน้ำแข็งห้องอาหารหลัก"
      }
    };
    const p = presets[presetKey];
    if (!p) return;
    document.getElementById("urgCustomer").value = p.customer;
    document.getElementById("urgModel").value = p.model;
    document.getElementById("urgSn").value = p.sn;
    document.getElementById("urgLocation").value = p.locationText;
    document.getElementById("urgLat").value = p.lat;
    document.getElementById("urgLng").value = p.lng;
    document.getElementById("urgRegion").value = p.region;
    document.getElementById("urgContact").value = p.contact;
    document.getElementById("urgPhone").value = p.phone;
    document.getElementById("urgSymptom").value = p.symptom;
    this.setRadarRegion(p.region);
    this.analyzeUrgentJobFit();
  },

  analyzeUrgentJobFit() {
    const customer = document.getElementById("urgCustomer").value.trim() || "ลูกค้างานด่วน / Urgent Customer";
    const model = document.getElementById("urgModel").value.trim().toUpperCase() || "IM-100CNE";
    const sn = document.getElementById("urgSn").value.trim().toUpperCase() || "-";
    const locationText = document.getElementById("urgLocation").value.trim() || "พิกัดหน้างานด่วน";
    const lat = parseFloat(document.getElementById("urgLat").value) || 13.7800;
    const lng = parseFloat(document.getElementById("urgLng").value) || 100.5500;
    const region = document.getElementById("urgRegion").value || "BKK";
    const contact = document.getElementById("urgContact").value.trim() || "-";
    const phone = document.getElementById("urgPhone").value.trim() || "-";
    const symptom = document.getElementById("urgSymptom").value.trim() || "แจ้งซ่อมด่วน / Urgent Repair";

    this.urgentPin = { customer, model, sn, locationText, lat, lng, region, contact, phone, symptom };
    this.radarRegion = region;
    this.renderRadarMap();

    const techs = this.getTechLiveStatusList().filter(t => t.region === region);
    const ranked = techs.map(t => {
      const distCur = this.calcDistanceKm(t.currentLat, t.currentLng, lat, lng);
      const distDest = (t.destLat && t.destLng) ? this.calcDistanceKm(t.destLat, t.destLng, lat, lng) : distCur;
      const bestDist = Math.min(distCur, distDest);

      // Compute Route-Fit Score (higher = better fit for urgent insertion)
      let score = 100 - (bestDist * 2.2) - (t.etaFinishMin * 0.4);
      if (t.workState === "AVAILABLE") score += 18;
      else if (t.workState === "EN_ROUTE" && distDest <= 5.0) score += 10;
      score = Math.max(12, Math.min(99, Math.round(score)));

      return { ...t, distCur, distDest, bestDist, score };
    }).sort((a, b) => b.score - a.score);

    const outBox = document.getElementById("urgTechRecommendations");
    if (!outBox) return;

    outBox.innerHTML = ranked.map((t, idx) => {
      const isBest = idx === 0;
      const routePreviewUrl = `https://www.google.com/maps/dir/?api=1&origin=${t.currentLat},${t.currentLng}&destination=${lat},${lng}`;
      return `
        <div style="background:${isBest ? "#ecfdf5" : "#fff"};border:1.5px solid ${isBest ? "#16a34a" : "#cbd5e1"};border-radius:8px;padding:9px 11px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
          <div style="font-size:12px;line-height:1.45;">
            <div>
              ${isBest ? `<span class="badge b-green">⭐ แนะนำอันดับ 1 (เหมาะสมกับเส้นทางที่สุด • Match ${t.score}%)</span>` : `<span class="badge b-gray">ตัวเลือกที่ ${idx + 1} (Match ${t.score}%)</span>`}
              <strong style="color:var(--navy);margin-left:5px;">${t.techName}</strong>
            </div>
            <div>
              📏 ระยะห่างจากตำแหน่งปัจจุบัน: <strong>${t.distCur} กม.</strong>
              ${t.destLat ? ` | ระยะจากจุดหมายถัดไป: <strong>${t.distDest} กม.</strong>` : ""}
              | สถานะ: <strong>${t.workState === "AVAILABLE" ? "🟢 ว่างพร้อมออกเดินทางทันที" : (t.workState === "ON_SITE_WORKING" ? `🟠 กำลังทำงานหน้างาน (เสร็จใน ~${t.etaFinishMin} นาที)` : `🟡 กำลังเดินทาง (${t.currentPlace})`)}</strong>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <a class="btn" href="${routePreviewUrl}" target="_blank" style="text-decoration:none;font-size:11.5px;">🗺️ ดูเส้นทางบน Map</a>
            <button class="btn btn-red" style="font-size:11.5px;" onclick="HTH_DISPATCH.insertUrgentJobToTech('${t.techName}')">⚡ แทรกคิวงานด่วนให้ช่างคนนี้</button>
          </div>
        </div>
      `;
    }).join("");
  },

  insertUrgentJobToTech(techName) {
    if (!this.urgentPin) {
      this.analyzeUrgentJobFit();
    }
    const u = this.urgentPin;
    const today = new Date().toISOString().slice(0, 10);
    const dspId = "URG-" + today.replace(/-/g, "") + "-" + Math.floor(10 + Math.random() * 89);
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${u.lat},${u.lng}`;

    const urgentRecord = {
      dispatchId: dspId,
      refQtNo: "URGENT-FASTTRACK",
      paymentBasis: "URGENT DISPATCH (งานด่วนแทรกคิว / Fast-Track)",
      serialNumber: u.sn,
      model: u.model,
      customerName: u.customer,
      locationText: u.locationText,
      lat: u.lat,
      lng: u.lng,
      region: u.region,
      mapUrl: mapUrl,
      contactPerson: u.contact,
      contactPhone: u.phone,
      technician: techName,
      scheduleDate: today,
      scheduleTime: "ด่วนทันที / ASAP (แทรกคิว)",
      isUrgent: true,
      workProgress: "EN_ROUTE",
      checkInTime: "",
      checkOutTime: "",
      partsCount: 0,
      partsListSummary: "Van Stock / ตรวจเช็กหน้างานด่วน",
      partsDeliveryStatus: "IN_VAN_STOCK (ใช้อะไหล่สำรองในรถช่าง / Van Stock)",
      queueStatus: "SCHEDULED_AWAITING_TECH",
      techConfirmedQueue: false,
      techConfirmedParts: true,
      dispatcherNote: `🚨 งานด่วนแทรกคิว: ${u.symptom}`
    };

    window.HTH_API.store.dispatchQueue.unshift(urgentRecord);
    window.HTH_API.saveStore();
    this.urgentPin = null;
    document.getElementById("urgTechRecommendations").innerHTML = "";
    this.renderRadarMap();
    this.renderDispatchBoard();

    const alertMsg = [
      `🚨 [URGENT JOB INSERTED / แจ้งแทรกคิวด่วน — ${dspId}]`,
      `• ช่างผู้รับผิดชอบ: ${techName}`,
      `• ลูกค้า: ${u.customer}`,
      `• เครื่อง: ${u.model} (S/N: ${u.sn})`,
      `• อาการด่วน: ${u.symptom}`,
      `• สถานที่: ${u.locationText}`,
      `• นำทาง Google Maps: https://www.google.com/maps/dir/?api=1&destination=${u.lat},${u.lng}`,
      `• ติดต่อหน้างาน: ${u.contact} (${u.phone})`
    ].join("\n");
    window.HTH_API.sendBotAlert(alertMsg, urgentRecord).then(channels => {
      const via = channels.length ? ` (ส่งเข้า ${channels.join(" + ")} อัตโนมัติแล้ว)` : " (คัดลอกข้อความส่ง LINE/TG แล้ว)";
      window.HTH_APP.toast(`⚡ แทรกคิวงานด่วน ${dspId} ให้ ${techName}${via}!`);
    });
  },

  // ============================================================================
  // AUTO TIMESTAMP CHECK-IN / CHECK-OUT & CUSTOMER TRACKING LINK
  // ============================================================================
  triggerTechStatusAction(dspId, actionType) {
    const d = window.HTH_API.store.dispatchQueue.find(x => x.dispatchId === dspId);
    if (!d) return;
    const nowTime = new Date().toTimeString().slice(0, 8);
    const nowFull = `${new Date().toISOString().slice(0, 10)} ${nowTime}`;

    if (actionType === "EN_ROUTE") {
      d.workProgress = "EN_ROUTE";
      d.techConfirmedQueue = true;
      d.queueStatus = "CONFIRMED_READY";
      const trackMsg = `🚐 [HOSHIZAKI LIVE TRACKING]\nช่างบริการ (${d.technician}) กำลังเดินทางไปยัง ${d.customerName}\n• เครื่อง: ${d.model} (S/N: ${d.serialNumber})\n• เวลานัดหมาย: ${d.scheduleTime}\n• ติดตามสถานะ: ${window.location.href.split("#")[0]}#track=${d.dispatchId}`;
      window.HTH_API.sendBotAlert(trackMsg, d).then(channels => {
        const via = channels.length ? ` • แจ้งเตือน ${channels.join(" + ")} แล้ว` : "";
        window.HTH_APP.toast(`🚗 บันทึกสถานะ 'กำลังเดินทาง' (${nowTime}) + คัดลอกลิงก์ติดตามลูกค้าแล้ว${via}!`);
      });
    } else if (actionType === "CHECK_IN") {
      d.workProgress = "ON_SITE_WORKING";
      d.checkInTime = nowFull;
      d.techConfirmedQueue = true;
      d.queueStatus = "CONFIRMED_READY";
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
          d.lat = Number(pos.coords.latitude.toFixed(5));
          d.lng = Number(pos.coords.longitude.toFixed(5));
          window.HTH_API.saveStore();
          this.renderRadarMap();
        }, () => {});
      }
      window.HTH_API.sendBotAlert(`📍 [AUTO CHECK-IN] ช่าง ${d.technician} ถึงหน้างาน ${d.customerName} (${d.model} S/N: ${d.serialNumber}) เวลา ${nowFull}`, d);
      window.HTH_APP.toast(`📍 Auto Check-In ถึงหน้างานสำเร็จ! เวลาเข้างาน: ${nowFull}`);
    } else if (actionType === "CHECK_OUT") {
      d.workProgress = "COMPLETED";
      d.checkOutTime = nowFull;
      window.HTH_API.sendBotAlert(`🏁 [AUTO CHECK-OUT] ช่าง ${d.technician} ปฏิบัติงานเสร็จสิ้นที่ ${d.customerName} (${d.model} S/N: ${d.serialNumber}) เวลา ${nowFull} (ปิดลิงก์ติดตามลูกค้าอัตโนมัติ)`, d);
      window.HTH_APP.toast(`🏁 Auto Check-Out เสร็จงานสำเร็จ! เวลาออกหน้างาน: ${nowFull}`);
    }

    window.HTH_API.saveStore();
    this.renderRadarMap();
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
      lat: 13.7650,
      lng: 100.5420,
      region: "BKK",
      mapUrl: qt.mapUrl && qt.mapUrl !== "-" ? qt.mapUrl : "",
      contactPerson: (qt.contactInfo || "-").split("|")[0].trim(),
      contactPhone: ((qt.contactInfo || "").split("|")[1] || "").trim() || "-",
      technician: "",
      scheduleDate: today,
      scheduleTime: "10:00 - 12:00",
      isUrgent: false,
      workProgress: "WAITING_DISPATCH",
      checkInTime: "",
      checkOutTime: "",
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
    this.renderRadarMap();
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
      lat: existing?.lat || 13.7650,
      lng: existing?.lng || 100.5420,
      region: existing?.region || (tech.toLowerCase().includes("outsource") ? "OUTSOURCE" : "BKK"),
      mapUrl: document.getElementById("dspMapUrl").value.trim() || "",
      contactPerson: document.getElementById("dspContactPerson").value.trim() || "-",
      contactPhone: document.getElementById("dspContactPhone").value.trim() || "-",
      technician: tech,
      scheduleDate: schedDate,
      scheduleTime: schedTime,
      isUrgent: existing ? Boolean(existing.isUrgent) : false,
      workProgress: existing?.workProgress || (tech ? "SCHEDULED" : "WAITING_DISPATCH"),
      checkInTime: existing?.checkInTime || "",
      checkOutTime: existing?.checkOutTime || "",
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
    this.renderRadarMap();
    this.renderDispatchBoard();

    const alertMsg = [
      `📅 [HOSHIZAKI DISPATCH & READINESS ALERT / แจ้งคิวงานช่าง — ${record.dispatchId}]`,
      `• ช่างผู้รับผิดชอบ / Technician: ${record.technician || "รอระบุช่าง"}`,
      `• วัน-เวลานัดหมาย / Schedule: ${record.scheduleDate} (${record.scheduleTime})`,
      `• เครื่อง / Machine: ${record.model} | S/N: ${record.serialNumber}`,
      `• ลูกค้า & สถานที่ / Location: ${record.customerName} — ${record.locationText}`,
      record.mapUrl ? `• นำทาง Google Maps: ${record.mapUrl}` : "",
      `• ผู้ติดต่อหน้างาน / Contact: ${record.contactPerson} (${record.contactPhone})`,
      `• ความพร้อมอะไหล่ / Parts (${record.partsCount} รายการ): ${record.partsDeliveryStatus} [${record.partsListSummary}]`,
      `👉 กรุณากดคอนเฟิร์มรับทราบคิวงานและยืนยันการรับอะไหล่ในบอร์ดกลางครับ`
    ].filter(Boolean).join("\n");

    window.HTH_API.sendBotAlert(alertMsg, record).then(channels => {
      const via = channels.length ? ` (ส่งเข้า ${channels.join(" + ")} อัตโนมัติแล้ว)` : " (คัดลอกข้อความแล้ว)";
      window.HTH_APP.toast(`✅ บันทึกคิวงาน ${dspId}${via}!`);
    });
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
    document.getElementById("jrExpectedSn").value = d.serialNumber !== "-" ? d.serialNumber : "";
    document.getElementById("jrSnInput").value = d.serialNumber !== "-" ? d.serialNumber : "";
    document.getElementById("jrModel").value = d.model !== "-" ? d.model : "";
    document.getElementById("jrCustomer").value = d.customerName !== "-" ? d.customerName : "";
    document.getElementById("jrContactName").value = d.contactPerson !== "-" ? d.contactPerson : "";
    document.getElementById("jrPhone").value = d.contactPhone !== "-" ? d.contactPhone : "";
    document.getElementById("jrCheckInTime").value = d.checkInTime || "";
    document.getElementById("jrCheckOutTime").value = d.checkOutTime || "";
    if (d.technician) document.getElementById("jrTechSelect").value = d.technician;
    if (d.serialNumber && d.serialNumber !== "-") window.HTH_JOB.lookupSerial(d.serialNumber);
    window.HTH_APP.toast(`📋 ดึงข้อมูลจากคิวงาน ${dspId} (พร้อมเวลา Check-In/Out) เข้าสู่หน้า Job Report เรียบร้อย!`);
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
      ...list.map(d => `• [${d.dispatchId}] ${d.scheduleDate || "รอระบุวัน"} ${d.scheduleTime || ""} | ${d.model} (S/N: ${d.serialNumber}) | ช่าง: ${d.technician || "ยังไม่ระบุ"} | Check-In: ${d.checkInTime || "-"} | อะไหล่: ${d.partsCount} รายการ (${d.techConfirmedParts ? "รับแล้ว" : "รอยืนยัน"})`)
    ];
    const msg = lines.join("\n");
    window.HTH_API.sendBotAlert(msg, null).then(channels => {
      const via = channels.length ? `ไปยัง ${channels.join(" + ")} อัตโนมัติแล้ว` : "คัดลอกข้อความเข้าส่วนกลาง/LINE/TG แล้ว";
      window.HTH_APP.toast(`📢 ส่งสรุปความพร้อมคิวช่างประจำวัน (${list.length} คิว) ${via}!`);
    });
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
          <span style="font-size:12px;color:#334155;">ระบบแจ้งเตือนล่วงหน้าก่อนนัดหมาย • ตรวจสอบอะไหล่ • Auto Check-In / Check-Out</span>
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
          const cardCls = d.isUrgent || d.queueStatus === "PENDING_DISPATCH" ? "pending" : (d.queueStatus === "CONFIRMED_READY" ? "confirmed" : "awaiting");
          const navHref = d.lat && d.lng
            ? `https://www.google.com/maps/dir/?api=1&destination=${d.lat},${d.lng}`
            : (d.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.locationText)}`);

          const progressBadge = d.workProgress === "COMPLETED"
            ? `<span class="badge b-green">🏁 เสร็จงานแล้ว (Out: ${d.checkOutTime})</span>`
            : (d.workProgress === "ON_SITE_WORKING"
              ? `<span class="badge b-amber">🟠 กำลังทำงานหน้างาน (In: ${d.checkInTime})</span>`
              : (d.workProgress === "EN_ROUTE"
                ? `<span class="badge b-blue">🚗 กำลังเดินทางไปหน้างาน</span>`
                : `<span class="badge b-gray">⏰ แจ้งเตือนก่อนเวลานัดหมาย</span>`));

          return `
            <div class="dispatch-card ${cardCls}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <div>
                  ${d.isUrgent ? `<span class="badge b-red blink-alert">🚨 URGENT</span> ` : ""}
                  <strong style="font-size:13.5px;color:var(--navy);">${d.dispatchId}</strong>
                  <span class="badge b-blue" style="margin-left:4px;">Ref: ${d.refQtNo}</span>
                </div>
                ${progressBadge}
              </div>

              <div style="font-size:12px;line-height:1.45;">
                <div><strong>❄️ เครื่อง / Machine:</strong> <span style="color:var(--primary);font-weight:700;">${d.model}</span> | <strong>S/N:</strong> ${d.serialNumber}</div>
                <div><strong>🏢 ลูกค้า / Customer:</strong> ${d.customerName}</div>
                <div><strong>📍 สถานที่ / Location:</strong> ${d.locationText} <a href="${navHref}" target="_blank" style="color:#dc2626;font-weight:800;">[🧭 เปิดนำทาง Google Maps ↗]</a></div>
                <div><strong>📞 ผู้ติดต่อหน้างาน / Contact:</strong> ${d.contactPerson} — <a href="tel:${d.contactPhone}" style="color:#15803d;font-weight:700;">${d.contactPhone}</a></div>
                <div><strong>🗓️ วัน-เวลานัดหมาย / Schedule:</strong> <span style="font-weight:700;color:var(--navy);">${d.scheduleDate || "รอระบุวันที่"} (${d.scheduleTime || "-"})</span> | <strong>ช่าง:</strong> ${d.technician || "<span style='color:#dc2626;'>ยังไม่ระบุช่าง</span>"}</div>
                <div><strong>⏱️ Auto Time-Stamp:</strong> Check-In: <strong>${d.checkInTime || "ยังไม่เช็กอิน"}</strong> | Check-Out: <strong>${d.checkOutTime || "-"}</strong></div>
                <div><strong>📦 อะไหล่ (${d.partsCount} รายการ):</strong> ${d.partsDeliveryStatus} <span style="color:var(--muted);">[${d.partsListSummary}]</span></div>
              </div>

              <!-- Technician Field Execution & Confirmation Buttons -->
              <div style="display:flex;gap:5px;flex-wrap:wrap;padding-top:6px;border-top:1px dashed #cbd5e1;">
                <button class="btn" style="padding:4px 8px;font-size:11px;" onclick="HTH_DISPATCH.loadDispatchToForm('${d.dispatchId}')">✏️ แก้ไขคิว</button>
                <button class="btn ${d.techConfirmedQueue ? "btn-green" : "btn-amber"}" style="padding:4px 8px;font-size:11px;" onclick="HTH_DISPATCH.confirmTechQueue('${d.dispatchId}')">
                  ${d.techConfirmedQueue ? "✅ รับทราบคิวแล้ว" : "🙋‍♂️ คอนเฟิร์มคิว"}
                </button>
                <button class="btn ${d.techConfirmedParts ? "btn-green" : "btn-primary"}" style="padding:4px 8px;font-size:11px;" onclick="HTH_DISPATCH.confirmTechParts('${d.dispatchId}')">
                  ${d.techConfirmedParts ? "✅ รับอะไหล่แล้ว" : `📦 รับอะไหล่ (${d.partsCount})`}
                </button>
                <button class="btn btn-primary" style="padding:4px 8px;font-size:11px;" onclick="HTH_DISPATCH.triggerTechStatusAction('${d.dispatchId}','EN_ROUTE')">🚗 เริ่มเดินทาง</button>
                <button class="btn btn-amber" style="padding:4px 8px;font-size:11px;" onclick="HTH_DISPATCH.triggerTechStatusAction('${d.dispatchId}','CHECK_IN')">📍 Check-In</button>
                <button class="btn btn-green" style="padding:4px 8px;font-size:11px;" onclick="HTH_DISPATCH.triggerTechStatusAction('${d.dispatchId}','CHECK_OUT')">🏁 Check-Out</button>
                <button class="btn" style="padding:4px 8px;font-size:11px;border-color:#0F6CBD;color:#0F6CBD;" onclick="HTH_DISPATCH.openCustomerTrackingModal('${d.dispatchId}')">👁️ ลิงก์ติดตามลูกค้า</button>
                <button class="btn btn-navy" style="padding:4px 8px;font-size:11px;" onclick="HTH_DISPATCH.openJobReportFromDispatch('${d.dispatchId}')">📋 เปิด Job Report</button>
              </div>
            </div>
          `;
        }).join("");
      }
    }
  }
,

  openCustomerTrackingModal(dspId) {
    const d = window.HTH_API.store.dispatchQueue.find(x => x.dispatchId === dspId);
    const body = document.getElementById("custTrackModalBody");
    if (!body) return;
    if (!d) {
      body.innerHTML = `<div style="padding:12px;color:#b91c1c;">ไม่พบข้อมูลคิวงานหรือลิงก์ติดตามหมดอายุแล้ว</div>`;
      window.HTH_APP.openModal("custTrackModal");
      return;
    }

    const isExpired = d.workProgress === "COMPLETED";
    const shareUrl = `${window.location.href.split("#")[0]}#track=${d.dispatchId}`;
    const stateDesc = isExpired
      ? "✅ ดำเนินการเสร็จสมบูรณ์แล้ว (ลิงก์ติดตามชั่วคราวหมดอายุอัตโนมัติเพื่อความเป็นส่วนตัวของช่าง)"
      : (d.workProgress === "ON_SITE_WORKING"
        ? `🟠 ช่างบริการถึงหน้างานแล้ว (Check-In: ${d.checkInTime}) และกำลังตรวจเช็ก/ซ่อมบำรุงเครื่อง`
        : (d.workProgress === "EN_ROUTE"
          ? "🚗 ช่างบริการกำลังเดินทางไปยังสถานที่ของท่าน (คาดว่าจะถึงตามเวลานัดหมาย)"
          : "📅 ยืนยันตารางนัดหมายเรียบร้อย รอช่างออกเดินทาง"));

    body.innerHTML = `
      <div style="border:2px solid #1B365D;border-radius:10px;padding:12px 14px;background:#f8fafc;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #cbd5e1;padding-bottom:6px;margin-bottom:8px;">
          <strong style="color:#1B365D;font-size:13.5px;">❄️ HOSHIZAKI (THAILAND) — Live Service Tracker</strong>
          <span class="badge ${isExpired ? "b-gray" : "b-green"}">${isExpired ? "Link Expired (Completed)" : "LIVE STATUS"}</span>
        </div>
        <div style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:9px;margin-bottom:8px;font-size:12px;line-height:1.55;">
          <div><strong>สถานะปัจจุบัน / Status:</strong> <span style="color:#0F6CBD;font-weight:700;">${stateDesc}</span></div>
          <div><strong>ช่างผู้ดูแล / Assigned Technician:</strong> ${d.technician || "กำลังจัดสรรช่าง"}</div>
          <div><strong>วัน-เวลานัดหมาย / Appointment:</strong> ${d.scheduleDate} (${d.scheduleTime})</div>
          <div><strong>เครื่องจักร / Machine:</strong> ${d.model} (S/N: ${d.serialNumber})</div>
          <div><strong>สถานที่ / Site:</strong> ${d.customerName} — ${d.locationText}</div>
        </div>
        <div style="font-size:11px;color:#475569;margin-bottom:8px;">
          ลิงก์สำหรับส่งให้ลูกค้า: <code style="background:#e2e8f0;padding:2px 5px;border-radius:4px;">${shareUrl}</code>
          <button class="btn" style="padding:2px 7px;font-size:11px;margin-left:4px;" onclick="navigator.clipboard&&navigator.clipboard.writeText('${shareUrl}');HTH_APP.toast('📋 คัดลอกลิงก์ติดตามลูกค้าแล้ว!')">คัดลอกลิงก์</button>
        </div>
        <div style="font-size:11px;color:#1B365D;font-weight:600;">
          ศูนย์บริการลูกค้า Hoshizaki Thailand: โทร 02-005-9980-83 | LINE OA: @hoshizakithailand
        </div>
      </div>
    `;
    window.HTH_APP.openModal("custTrackModal");
  }
};
