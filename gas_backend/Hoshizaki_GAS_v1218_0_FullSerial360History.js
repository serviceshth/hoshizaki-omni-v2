/**
 * ============================================================================
 * HOSHIZAKI (THAILAND) — UNIFIED ENTERPRISE OMNI SUITE, MULTI-DEPT PORTAL &
 * HYBRID LINE OA + TELEGRAM BOT ENGINE
 * Version: v1212.0-AI-DIAGNOSTIC-AND-FIELD-OPS
 * Build Date: 2026-12-13
 * ============================================================================
 * Batch 2 Release (B2-01 + B2-03) on top of Verified v1210.16 Zero-Data-Loss Base:
 * 1. Hybrid Dual-Channel Messaging (LINE OA Front-Office + Telegram Back-Office):
 *    - LINE OA (?bot=customer, ?bot=demo, ?bot=internal) for Customers & 243 Dealers
 *    - Telegram Bot (?bot=telegram) for Internal Service, Sales & Warehouse Teams
 *      with Supergroup Topic support, 1-Tap Inline Buttons (DONE / IN_PROGRESS),
 *      and Zero-Quota Internal Push Alerts (saves 100% LINE Push quota).
 * 2. Full Multi-Department Portal API (GET_PORTAL_SNAPSHOT, GET_TICKETS,
 *    RESOLVE_TICKET, GET_DEALERS, SAVE_DEALER_GROUP, GET_PO_TRACKING,
 *    GET_WARRANTY_60D, GET_CATALOG, GET_PARTS, GET_PENDING_SN, GET_DAMAGE_HOLD).
 * 3. Preserves 100% of v1210.16 Auto-Scan Importer (?page=import), 14-Column
 *    Serial_Dealer_Master (28,111 rows), Strict No-Price Policy & Triggers.
 * ============================================================================
 */

const APP_VERSION = 'v1218.0-FULL-SERIAL-360-HISTORY';

// ----------------------------------------------------------------------------
// 1. CONFIGURATION (SCRIPT PROPERTIES — LINE OA + TELEGRAM + SHEETS)
// ----------------------------------------------------------------------------
function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  let ssId = props.getProperty('SPREADSHEET_ID') || '';
  if (!ssId) {
    try {
      const activeSs = SpreadsheetApp.getActiveSpreadsheet();
      if (activeSs) ssId = activeSs.getId();
    } catch (e) {}
  }
  return {
    spreadsheetId: ssId,
    // LINE OA Channels
    customerBotToken: props.getProperty('CUSTOMER_LINE_CHANNEL_ACCESS_TOKEN') || props.getProperty('LINE_MAIN_OFFICE_TOKEN') || '',
    demoBotToken: props.getProperty('DEMO_LINE_CHANNEL_ACCESS_TOKEN') || '',
    internalBotToken: props.getProperty('INTERNAL_LINE_CHANNEL_ACCESS_TOKEN') || props.getProperty('LINE_CHANNEL_ACCESS_TOKEN') || '',
    serviceGroupId: props.getProperty('LINE_SERVICE_GROUP_ID') || props.getProperty('LINE_TECH_GROUP_ID') || '',
    salesGroupId: props.getProperty('LINE_SALES_GROUP_ID') || props.getProperty('LINE_SALES_MKT_GROUP_ID') || '',
    adminAlertUserId: props.getProperty('LINE_ADMIN_ALERT_USER_ID') || '',
    // Telegram Internal Channels (Zero Push Quota Cost)
    telegramBotToken: props.getProperty('TELEGRAM_BOT_TOKEN') || '',
    telegramServiceChatId: props.getProperty('TELEGRAM_SERVICE_CHAT_ID') || '',
    telegramServiceTopicId: props.getProperty('TELEGRAM_SERVICE_TOPIC_ID') || '',
    telegramSalesChatId: props.getProperty('TELEGRAM_SALES_CHAT_ID') || '',
    telegramSalesTopicId: props.getProperty('TELEGRAM_SALES_TOPIC_ID') || '',
    telegramAlertMode: (props.getProperty('TELEGRAM_ALERT_MODE') || 'TELEGRAM_FIRST').toUpperCase(), // TELEGRAM_FIRST | DUAL | LINE_ONLY
    // General & PWA
    geminiApiKey: props.getProperty('GEMINI_API_KEY') || '',
    apiSecretKey: props.getProperty('API_SECRET_KEY') || 'HTH-SECURE-2026',
    pwaWebAppUrl: props.getProperty('PWA_WEB_APP_URL') || '',
    holidayMode: (props.getProperty('HOLIDAY_MODE') || 'AUTO').toUpperCase(),
    // Department Role PINs (B4-01 Access Guard)
    rolePinAdmin: props.getProperty('ROLE_PIN_ADMIN') || '9999',
    rolePinService: props.getProperty('ROLE_PIN_SERVICE') || '1111',
    rolePinSales: props.getProperty('ROLE_PIN_SALES') || '2222',
    rolePinWarehouse: props.getProperty('ROLE_PIN_WAREHOUSE') || '3333'
  };
}

function getBotTokenByChannel_(channel, cfg) {
  if (channel === 'internal') return cfg.internalBotToken;
  if (channel === 'demo') return cfg.demoBotToken;
  return cfg.customerBotToken;
}

// ----------------------------------------------------------------------------
// 2. SHEET SCHEMA AUTO-INITIALIZER (ALL 11 DATABASE TABS — 14-COL SERIALS)
// ----------------------------------------------------------------------------
function getSheetSchemas_() {
  return {
    'Serial_Dealer_Master': [
      'Serial_Number', 'Model', 'Dealer_Name', 'Customer_Name', 'Phone',
      'QT_Number', 'PO_Number', 'Install_Date', 'Warranty_End', 'Status',
      'Salesperson', 'Blanket_Order', 'Factory_PO', 'Warehouse_Remark'
    ],
    'Pending_SN_Allocations': [
      'Model', 'Description', 'Factory_PO', 'Location', 'Allocation_Status',
      'Allocated_Customer', 'Customer_PO', 'Salesperson', 'Remark'
    ],
    'PO_Tracking_Master': [
      'PO_Number', 'Dealer_Company', 'Model_Items', 'Qty',
      'Order_Date', 'ETA_Date', 'Delivery_Status', 'Tracking_Note'
    ],
    'PO_Company_Templates': ['Company_Keyword', 'PO_Regex', 'Sample_Format', 'Updated_At'],
    'Group_Dealer_Registry': ['Group_ID', 'Group_Name', 'Allowed_Company_Keywords', 'Role_Tier', 'Active'],
    'Dealer_Ownership_Seeds': ['Customer_Code', 'Company_Name', 'Account_Type', 'Sales_PIC'],
    'Admin_Pending_Verify': ['Ticket_ID', 'Created_At', 'Channel', 'User_ID', 'Group_ID', 'Category', 'Query_Text', 'Status', 'Admin_Note', 'Resolved_At'],
    'Model_Specs_Catalog': ['Model', 'Category', 'Dimensions_WxDxH', 'Power_Supply', 'Water_Inlet_Drain', 'Capacity_Info', 'Drawing_360_URL', 'Manual_PDF_URL', 'Stock_Tier', 'Stock_Note'],
    'Spare_Parts_Master': ['Part_Code', 'Part_Prefix', 'Model_Fit', 'Part_Name_TH', 'Part_Name_EN', 'Lead_Time_Status'],
    'Damage_Hold_Inspection': ['Model', 'Serial_Number', 'Condition_Remark', 'Inspection_Link'],
    'Service_Jobs_Log': ['Job_ID', 'Created_At', 'Serial_Number', 'Model', 'Dealer_Name', 'Customer_Name', 'Technician', 'Schedule_Date', 'Status', 'FollowUp_Sent', 'Reminder_Sent']
  };
}

function ensureSheets_(ss) {
  if (!ss) return;
  const schemas = getSheetSchemas_();
  Object.keys(schemas).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.appendRow(schemas[name]);
      sh.getRange(1, 1, 1, schemas[name].length).setFontWeight('bold').setBackground('#1B365D').setFontColor('#FFFFFF');
    } else if (name === 'Serial_Dealer_Master' && sh.getLastColumn() < schemas[name].length) {
      sh.getRange(1, 1, 1, schemas[name].length).setValues([schemas[name]])
        .setFontWeight('bold').setBackground('#1B365D').setFontColor('#FFFFFF');
    }
  });
}

// ----------------------------------------------------------------------------
// 3. UNIFIED WEBHOOK, IMPORTER UI, TELEGRAM SETUP & PORTAL API ENTRYPOINT
// ----------------------------------------------------------------------------
// ----------------------------------------------------------------------------
// 0. ONE-CLICK OAUTH PERMISSION AUTHORIZER (SELECT THIS IN APPS SCRIPT & CLICK RUN)
// ----------------------------------------------------------------------------
function authorizeEmailAndDrivePermissions() {
  const cfg = getConfig_();
  let sheetStatus = 'No SPREADSHEET_ID set';
  if (cfg.spreadsheetId) {
    const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
    ensureSheets_(ss);
    sheetStatus = 'Connected to ' + ss.getName();
  }
  const folders = DriveApp.getFoldersByName('HOSHIZAKI_Service_Documents_Archive');
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('HOSHIZAKI_Service_Documents_Archive');
  const remainingQuota = MailApp.getRemainingDailyQuota();
  Logger.log('✅ OAuth Permissions Authorized Successfully!');
  Logger.log('• Google Sheet: ' + sheetStatus);
  Logger.log('• Google Drive Archive Folder: ' + folder.getName() + ' (' + folder.getUrl() + ')');
  Logger.log('• Remaining Daily Email Quota: ' + remainingQuota);
  return {
    status: 'OK',
    version: APP_VERSION,
    sheetStatus: sheetStatus,
    driveFolderUrl: folder.getUrl(),
    remainingDailyEmailQuota: remainingQuota
  };
}

function doGet(e) {
  const page = (e && e.parameter && e.parameter.page) ? String(e.parameter.page).toLowerCase() : '';
  const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action).toLowerCase() : '';

  if (page === 'import' || page === 'uploader') {
    return HtmlService.createHtmlOutput(buildAutoScanImporterHtml_())
      .setTitle('HOSHIZAKI Smart Auto-Scan Importer')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  if (action === 'setup_telegram') {
    const res = setupTelegramWebhook();
    return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
  }

  const cfg = getConfig_();
  return ContentService.createTextOutput(JSON.stringify({
    status: 'OK',
    version: APP_VERSION,
    importerUrl: '?page=import',
    telegramSetupUrl: '?action=setup_telegram',
    hasInternalLineToken: Boolean(cfg.internalBotToken),
    hasDemoLineToken: Boolean(cfg.demoBotToken),
    hasCustomerLineToken: Boolean(cfg.customerBotToken),
    hasTelegramToken: Boolean(cfg.telegramBotToken),
    telegramAlertMode: cfg.telegramAlertMode,
    timestamp: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return ContentService.createTextOutput('NO_PAYLOAD').setMimeType(ContentService.MimeType.TEXT);
    }

    const payload = JSON.parse(e.postData.contents);
    const botParam = (e.parameter && e.parameter.bot) ? String(e.parameter.bot).toLowerCase() : '';

    // Route A: Telegram Bot API Webhook (?bot=telegram or Telegram update_id object)
    if (botParam === 'telegram' || (payload && typeof payload.update_id === 'number')) {
      return handleTelegramWebhook_(payload);
    }

    // Route B: LINE Messaging API Webhook
    if (payload && Array.isArray(payload.events)) {
      return handleLineWebhook_(e, payload);
    }

    // Route C: Single-Button Auto-Scan Batch Import
    if (payload && payload.action === 'AUTO_SCAN_IMPORT') {
      const res = processAutoScanImportBatch(payload);
      return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
    }

    // Route D: Multi-Department Portal & PWA JSON Actions
    return handlePwaApiRequest_(payload);
  } catch (err) {
    console.error('Unified doPost Error:', err);
    return ContentService.createTextOutput(JSON.stringify({
      status: 'ERROR',
      message: String(err)
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// ----------------------------------------------------------------------------
// 4. COMPOSITE-KEY BULK UPSERT ENGINE (PRESERVES SUB-LOTS & ZERO TIMEOUT)
// ----------------------------------------------------------------------------
function buildCompositeKey_(targetSheet, row, seqTracker) {
  const c0 = String(row[0] || '').trim().toUpperCase();
  const c1 = String(row[1] || '').trim().toUpperCase();
  const c2 = String(row[2] || '').trim().toUpperCase();
  const c3 = String(row[3] || '').trim().toUpperCase();
  const c5 = String(row[5] || '').trim().toUpperCase();
  const c6 = String(row[6] || '').trim().toUpperCase();

  if (targetSheet === 'Serial_Dealer_Master') {
    if (!c0 || c0 === 'TOTAL') return '';
    return c0 + '|' + c1; // Serial_Number + Model
  }
  if (targetSheet === 'PO_Tracking_Master') {
    if (!c0 || c0 === 'PO NO.') return '';
    // Include sequence counter for identical shipment sub-lots (e.g. POI2611-011, POI2602-018)
    const base = c0 + '|' + c2 + '|' + c3 + '|' + c6 + '|' + c5;
    const count = (seqTracker[base] || 0) + 1;
    seqTracker[base] = count;
    return base + '|#' + count;
  }
  if (targetSheet === 'Damage_Hold_Inspection') {
    const base = c0 + '|' + c1 + '|' + c2;
    const count = (seqTracker[base] || 0) + 1;
    seqTracker[base] = count;
    return base + '|#' + count;
  }
  if (targetSheet === 'Pending_SN_Allocations') {
    const base = c0 + '|' + c2 + '|' + c5 + '|' + c6;
    const count = (seqTracker[base] || 0) + 1;
    seqTracker[base] = count;
    return base + '|#' + count;
  }
  if (targetSheet === 'Dealer_Ownership_Seeds') {
    if (!c1 || c1 === 'TOTAL' || c1 === 'GRAND TOTAL') return '';
    return (c0 && c0 !== '-') ? (c0 + '|' + c1) : c1; // Customer_Code + Company_Name
  }
  return c0; // Model_Specs_Catalog (Model), Spare_Parts_Master (Part_Code)
}

function processAutoScanImportBatch(payloadOrJson) {
  try {
    const payload = (typeof payloadOrJson === 'string') ? JSON.parse(payloadOrJson) : (payloadOrJson || {});
    const cfg = getConfig_();
    if (!cfg.spreadsheetId) {
      return { status: 'ERROR', message: 'ไม่พบ SPREADSHEET_ID ใน Script Properties' };
    }
    const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
    ensureSheets_(ss);

    const targetSheet = String(payload.targetSheet || '').trim();
    const rawRows = Array.isArray(payload.rows) ? payload.rows : [];
    const clearBeforeFirstBatch = Boolean(payload.clearBeforeFirstBatch);
    const appendOnly = Boolean(payload.appendOnly);

    if (!targetSheet) {
      return { status: 'ERROR', message: 'ไม่ได้ระบุ targetSheet' };
    }

    const schemas = getSheetSchemas_();
    const headerRow = schemas[targetSheet] ? schemas[targetSheet].slice() : null;
    const expectedCols = headerRow ? headerRow.length : ((rawRows[0] && rawRows[0].length) ? rawRows[0].length : 1);

    let sh = ss.getSheetByName(targetSheet);
    if (clearBeforeFirstBatch) {
      // Recreate tab cleanly if possible to eliminate any corrupted sheet/table/filter state
      if (sh && ss.getSheets().length > 1) {
        ss.deleteSheet(sh);
        sh = ss.insertSheet(targetSheet);
      } else if (!sh) {
        sh = ss.insertSheet(targetSheet);
      } else {
        sh.clear();
      }
      if (headerRow && headerRow.length === expectedCols) {
        sh.getRange(1, 1, 1, expectedCols).setValues([headerRow])
          .setFontWeight('bold').setBackground('#1B365D').setFontColor('#FFFFFF');
      }
    } else if (!sh) {
      sh = ss.insertSheet(targetSheet);
      if (headerRow && headerRow.length === expectedCols) {
        sh.getRange(1, 1, 1, expectedCols).setValues([headerRow])
          .setFontWeight('bold').setBackground('#1B365D').setFontColor('#FFFFFF');
      }
    }

    if (!rawRows.length) {
      return { status: 'OK', targetSheet: targetSheet, inserted: 0, updated: 0 };
    }

    // Fast path: when Clean Sync already recreated the tab on batch 1, batches 2..N append directly
    if (appendOnly && !clearBeforeFirstBatch) {
      const cleanAppend = [];
      for (let i = 0; i < rawRows.length; i++) {
        const rawRow = rawRows[i];
        if (!rawRow || typeof rawRow !== 'object') continue;
        const r = [];
        for (let c = 0; c < expectedCols; c++) {
          const val = rawRow[c];
          r.push((val !== undefined && val !== null) ? String(val) : '');
        }
        cleanAppend.push(r);
      }
      if (cleanAppend.length > 0) {
        const startRow = Math.max(sh.getLastRow() + 1, 2);
        const rng = sh.getRange(startRow, 1, cleanAppend.length, expectedCols);
        if (targetSheet === 'Serial_Dealer_Master' || targetSheet === 'Spare_Parts_Master') {
          rng.setNumberFormat('@');
        }
        rng.setValues(cleanAppend);
      }
      return {
        status: 'OK',
        targetSheet: targetSheet,
        inserted: cleanAppend.length,
        updated: 0
      };
    }

    const lastRow = sh.getLastRow();
    let dataGrid = [];
    if (!clearBeforeFirstBatch && lastRow > 1) {
      dataGrid = sh.getRange(2, 1, lastRow - 1, expectedCols).getValues();
    }

    const existingSeq = {};
    const indexMap = {};
    for (let i = 0; i < dataGrid.length; i++) {
      const k = buildCompositeKey_(targetSheet, dataGrid[i], existingSeq);
      if (k) indexMap[k] = i;
    }

    const batchSeq = {};
    let inserted = 0;
    let updated = 0;
    let hasGridUpdates = false;
    const toAppend = [];

    for (let idxRow = 0; idxRow < rawRows.length; idxRow++) {
      const rawRow = rawRows[idxRow];
      if (!rawRow || typeof rawRow !== 'object') continue;
      const r = [];
      for (let c = 0; c < expectedCols; c++) {
        const val = rawRow[c];
        r.push((val !== undefined && val !== null) ? val : '');
      }
      const keyVal = buildCompositeKey_(targetSheet, r, batchSeq);
      if (!keyVal) continue;

      if (Object.prototype.hasOwnProperty.call(indexMap, keyVal)) {
        const idx = indexMap[keyVal];
        if (idx < dataGrid.length) {
          dataGrid[idx] = r;
          hasGridUpdates = true;
        } else {
          toAppend[idx - dataGrid.length] = r;
        }
        updated++;
      } else {
        indexMap[keyVal] = dataGrid.length + toAppend.length;
        toAppend.push(r);
        inserted++;
      }
    }

    if (hasGridUpdates && dataGrid.length > 0) {
      const cleanGrid = dataGrid.map(row => {
        const fixed = [];
        for (let c = 0; c < expectedCols; c++) {
          fixed.push((row && row[c] !== undefined && row[c] !== null) ? row[c] : '');
        }
        return fixed;
      });
      sh.getRange(2, 1, cleanGrid.length, expectedCols).setValues(cleanGrid);
    }

    if (toAppend.length > 0) {
      const startAppendRow = (dataGrid.length > 0 ? dataGrid.length + 2 : 2);
      const rng = sh.getRange(startAppendRow, 1, toAppend.length, expectedCols);
      if (targetSheet === 'Serial_Dealer_Master' || targetSheet === 'Spare_Parts_Master') {
        rng.setNumberFormat('@');
      }
      rng.setValues(toAppend);
    }

    return {
      status: 'OK',
      targetSheet: targetSheet,
      inserted: inserted,
      updated: updated
    };
  } catch (err) {
    const stackInfo = (err && err.stack) ? String(err.stack).replace(/\s+/g, ' ').slice(0, 300) : '';
    return {
      status: 'ERROR',
      message: (err && err.message ? err.message : String(err)) + (stackInfo ? ' [' + stackInfo + ']' : '')
    };
  }
}

function buildAutoScanImporterHtml_() {
  return [
    '<!DOCTYPE html>',
    '<html lang="th">',
    '<head>',
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '  <title>HOSHIZAKI One-Click Auto-Scan Importer</title>',
    '  <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"><\/script>',
    '  <style>',
    '    body { font-family: "Segoe UI", Tahoma, sans-serif; background: #f0f4f8; color: #1e293b; margin: 0; padding: 24px; }',
    '    .card { max-width: 860px; margin: 0 auto; background: #fff; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,51,102,0.1); padding: 28px; }',
    '    .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 16px; }',
    '    .badge { background: #1B365D; color: #fff; padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 600; }',
    '    .status-bar { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 16px; margin-bottom: 14px; font-size: 13px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }',
    '    .opt-bar { background: #fefce8; border: 1px solid #fde047; border-radius: 10px; padding: 10px 16px; margin-bottom: 16px; font-size: 13px; display: flex; align-items: center; gap: 10px; }',
    '    .dropzone { border: 2.5px dashed #0284c7; background: #f0f9ff; border-radius: 14px; padding: 34px 20px; text-align: center; transition: 0.2s; }',
    '    .dropzone.dragover { background: #bae6fd; border-color: #0369a1; }',
    '    .btn { background: #1B365D; color: #fff; border: none; padding: 12px 26px; border-radius: 10px; font-size: 15px; font-weight: 600; cursor: pointer; margin-top: 14px; display: inline-block; }',
    '    .btn:hover { background: #102442; }',
    '    .log { margin-top: 20px; background: #0f172a; color: #e2e8f0; border-radius: 10px; padding: 16px; font-family: monospace; font-size: 13px; max-height: 360px; overflow-y: auto; line-height: 1.65; }',
    '    .ok { color: #4ade80; } .warn { color: #facc15; } .info { color: #38bdf8; } .err { color: #f87171; }',
    '  </style>',
    '</head>',
    '<body>',
    '  <div class="card">',
    '    <div class="header">',
    '      <div>',
    '        <h2 style="margin:0;color:#1B365D;">❄️ HOSHIZAKI Smart Auto-Scan Importer</h2>',
    '        <p style="margin:4px 0 0;font-size:13px;color:#64748b;">อัปโหลดปุ่มเดียว รองรับไฟล์ทุกแผนก (คลังสินค้า / จัดซื้อ GIT / บัญชี-ขาย / Master 14 คอลัมน์)</p>',
    '      </div>',
    '      <span class="badge">' + APP_VERSION + '</span>',
    '    </div>',
    '    <div id="connBar" class="status-bar">⏳ กำลังตรวจสอบการเชื่อมต่อฐานข้อมูล Google Sheet...</div>',
    '    <div class="opt-bar">',
    '      <input type="checkbox" id="cleanReplaceChk" checked style="width:17px;height:17px;cursor:pointer;" />',
    '      <label for="cleanReplaceChk" style="cursor:pointer;"><strong>โหมดล้างข้อมูลเก่าของแท็บที่อัปโหลดก่อนซิงก์ (Clean Sync):</strong> แนะนำให้ติ๊กถูกเมื่ออัปโหลดไฟล์ Master ฉบับเต็มเพื่อล้างแถวขยะ/แถวซ้ำเดิมออกทั้งหมด</label>',
    '    </div>',
    '    <div id="dropzone" class="dropzone">',
    '      <div style="font-size:40px;">📂</div>',
    '      <div style="font-size:16px;font-weight:600;color:#1B365D;margin-top:8px;">ลากไฟล์ Excel (.xlsx / .csv) มาวางในกรอบนี้ หรือกดปุ่มด้านล่าง</div>',
    '      <div style="font-size:12px;color:#475569;margin-top:6px;">เลือกพร้อมกันได้หลายไฟล์ ระบบจะแยกแผนก กรองแถว TOTAL และตัดตัวเลขราคาออกให้อัตโนมัติ</div>',
    '      <label class="btn">',
    '        เลือกไฟล์อัปเดตฐานข้อมูล',
    '        <input id="fileInput" type="file" multiple accept=".xlsx,.xls,.csv" style="display:none" />',
    '      </label>',
    '    </div>',
    '    <div id="log" class="log">พร้อมทำงาน: เลือกไฟล์ Excel เพื่อเริ่ม Auto-Scan และซิงก์เข้า Google Sheet...</div>',
    '  </div>',
    '  <script>',
    '    var logEl = document.getElementById("log");',
    '    var connBar = document.getElementById("connBar");',
    '    var fileInput = document.getElementById("fileInput");',
    '    var dropzone = document.getElementById("dropzone");',
    '    var cleanChk = document.getElementById("cleanReplaceChk");',
    '    function log(m, c) {',
    '      var d = document.createElement("div");',
    '      if (c) d.className = c;',
    '      d.textContent = "[" + new Date().toLocaleTimeString() + "] " + m;',
    '      logEl.appendChild(d);',
    '      logEl.scrollTop = logEl.scrollHeight;',
    '    }',
    '    window.addEventListener("load", function() {',
    '      if (typeof google !== "undefined" && google.script && google.script.run) {',
    '        google.script.run',
    '          .withSuccessHandler(function(info) {',
    '            if (info && info.connected) {',
    '              connBar.innerHTML = "<span style=\'color:#15803d;font-weight:600;\'>✅ เชื่อมต่อ Google Sheet สำเร็จ: " + info.sheetName + "</span><span>ID: " + info.spreadsheetId + "</span>";',
    '            } else {',
    '              connBar.innerHTML = "<span style=\'color:#b91c1c;font-weight:600;\'>⚠️ ยังไม่ได้ตั้งค่า SPREADSHEET_ID ใน Script Properties</span><span>กรุณาเพิ่ม SPREADSHEET_ID ก่อนอัปโหลด</span>";',
    '              log("⚠️ คำเตือน: ระบบยังไม่พบ SPREADSHEET_ID ใน Script Properties กรุณาตั้งค่าก่อนเริ่มอัปโหลดไฟล์", "warn");',
    '            }',
    '          })',
    '          .withFailureHandler(function(err) {',
    '            connBar.innerHTML = "<span style=\'color:#b91c1c;font-weight:600;\'>❌ ตรวจสอบการเชื่อมต่อไม่สำเร็จ: " + err + "</span>";',
    '          })',
    '          .getImporterDiagnostics_();',
    '      }',
    '    });',
    '    fileInput.addEventListener("change", function(e) {',
    '      if (e.target.files && e.target.files.length) handleFiles(e.target.files);',
    '    });',
    '    dropzone.addEventListener("dragover", function(e) { e.preventDefault(); dropzone.classList.add("dragover"); });',
    '    dropzone.addEventListener("dragleave", function() { dropzone.classList.remove("dragover"); });',
    '    dropzone.addEventListener("drop", function(e) {',
    '      e.preventDefault();',
    '      dropzone.classList.remove("dragover");',
    '      if (e.dataTransfer.files && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);',
    '    });',
    '    function classifyPartPrefix(name) {',
    '      var u = String(name || "").toUpperCase();',
    '      if (u.indexOf("PUMP") !== -1) return "PMP";',
    '      if (u.indexOf("VALVE") !== -1) return "VAL";',
    '      if (u.indexOf("FAN") !== -1 || u.indexOf("BLADE") !== -1) return "FAN";',
    '      if (u.indexOf("COMP") !== -1) return "CMP";',
    '      if (u.indexOf("BOARD") !== -1 || u.indexOf("PCB") !== -1 || u.indexOf("CONTROL") !== -1) return "PCB";',
    '      if (u.indexOf("SENSOR") !== -1 || u.indexOf("THERM") !== -1 || u.indexOf("FLOAT") !== -1 || u.indexOf("SWITCH") !== -1) return "SNS";',
    '      if (u.indexOf("MOTOR") !== -1) return "MTR";',
    '      if (u.indexOf("FILTER") !== -1) return "FLT";',
    '      if (u.indexOf("DRAIN") !== -1 || u.indexOf("HOSE") !== -1 || u.indexOf("PIPE") !== -1) return "DRN";',
    '      if (u.indexOf("GASKET") !== -1 || u.indexOf("SEAL") !== -1 || u.indexOf("PACKING") !== -1) return "GSK";',
    '      return "PRT";',
    '    }',
    '    async function handleFiles(files) {',
    '      logEl.innerHTML = "";',
    '      if (typeof XLSX === "undefined") {',
    '        log("❌ โหลดไลบรารีอ่าน Excel (XLSX) ไม่สำเร็จ กรุณารีเฟรชหน้าเว็บหรือตรวจสอบการเชื่อมต่ออินเทอร์เน็ต", "err");',
    '        return;',
    '      }',
    '      try {',
    '        for (var i = 0; i < files.length; i++) {',
    '          var f = files[i];',
    '          log("⏳ กำลังอ่านไฟล์: " + f.name + " (" + (f.size / 1024).toFixed(1) + " KB)...", "info");',
    '          await new Promise(function(r) { setTimeout(r, 80); });',
    '          var buf = await f.arrayBuffer();',
    '          var wb = XLSX.read(buf, { type: "array" });',
    '          log("📑 พบ " + wb.SheetNames.length + " แท็บ: " + wb.SheetNames.join(", "), "info");',
    '          await routeWorkbook(wb);',
    '        }',
    '        log("✅ เสร็จสิ้นการซิงก์ข้อมูลทุกไฟล์เข้าฐานข้อมูลกลาง HOSHIZAKI เรียบร้อย!", "ok");',
    '      } catch (err) {',
    '        log("❌ Error: " + (err && err.message ? err.message : String(err)), "err");',
    '      }',
    '    }',
    '    async function routeWorkbook(wb) {',
    '      var NL = String.fromCharCode(10);',
    '      var masterTabs = ["Model_Specs_Catalog", "PO_Tracking_Master", "Spare_Parts_Master", "Dealer_Ownership_Seeds", "Damage_Hold_Inspection", "Pending_SN_Allocations", "Serial_Dealer_Master"];',
    '      for (var s = 0; s < wb.SheetNames.length; s++) {',
    '        var name = wb.SheetNames[s];',
    '        var rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: "" });',
    '        if (!rows || rows.length < 2) continue;',
    '        var sample = rows.slice(0, 22).map(function(r) { return r.join("|"); }).join(NL);',
    '        if (masterTabs.indexOf(name) !== -1) {',
    '          await sendBatches(name, rows.slice(1).filter(function(r) { return r[0] || r[1]; }));',
    '          continue;',
    '        }',
    '        if (sample.indexOf("Serial No") !== -1 && sample.indexOf("Qty Sold Out Stock") !== -1) {',
    '          log("  ↳ ตรวจพบข้อมูลแผนกคลังสินค้า (Stock on Hand & Serials 14 คอลัมน์ — กรองแถว TOTAL อัตโนมัติ)", "ok");',
    '          var snMap = {}, pendRows = [], mMap = {}, curM = "", curD = "";',
    '          for (var r = 19; r < rows.length; r++) {',
    '            var row = rows[r];',
    '            if (row[3]) curM = String(row[3]).trim().toUpperCase();',
    '            if (row[4]) curD = String(row[4]).trim();',
    '            if (!curM || curM === "TOTAL") continue;',
    '            var sn = String(row[12] || "").trim().toUpperCase();',
    '            if (sn === "TOTAL") continue;',
    '            if (!mMap[curM]) mMap[curM] = { d: curD, oh: 0, oo: 0 };',
    '            var qOh = Number(row[22] || 0), qOo = Number(row[23] || 0), qSd = Number(row[24] || 0);',
    '            mMap[curM].oh += qOh; mMap[curM].oo += qOo;',
    '            var docNo = String(row[9] || "").trim();',
    '            var loc = String(row[17] || row[13] || "").trim();',
    '            var blanket = String(row[27] || "").trim();',
    '            var cust = String(row[29] || "").trim();',
    '            var po = String(row[30] || docNo).trim();',
    '            var sp = String(row[31] || "").trim();',
    '            var doNum = String(row[35] || docNo).trim();',
    '            var rmk = String(row[37] || "").trim();',
    '            if (sn && sn !== "NAN") {',
    '              var ck = sn + "|" + curM;',
    '              var rec = [sn, curM, cust || "HOSHIZAKI STOCK", cust || ("Warehouse: " + (loc || "WH")), "-", doNum, po, "", "", cust ? "Sold/Delivered" : ("In Stock (" + (loc || "WH") + ")"), sp || "-", blanket || "-", docNo || "-", rmk || "-"];',
    '              if (snMap[ck] && !cust && snMap[ck][2] !== "HOSHIZAKI STOCK") {',
    '                var pv = snMap[ck];',
    '                rec[2] = "HOSHIZAKI STOCK (Prev: " + pv[2] + ")";',
    '                rec[3] = "Warehouse: " + (loc || "WH") + " (Prev: " + pv[3] + ")";',
    '                rec[5] = docNo + " / Prev DO: " + pv[5];',
    '                rec[6] = pv[6];',
    '                rec[9] = "Returned/In Stock (" + (loc || "WH") + ")";',
    '                if (rec[10] === "-") rec[10] = pv[10];',
    '                if (rec[11] === "-") rec[11] = pv[11];',
    '              }',
    '              snMap[ck] = rec;',
    '            } else if (qOh !== 0 || qOo !== 0 || qSd !== 0) {',
    '              pendRows.push([curM, curD, docNo, loc, qOo > 0 ? "Incoming GIT" : (qOh > 0 ? "In Stock (No S/N)" : "Delivered (No S/N)"), cust || "General Stock", String(row[30] || ""), sp || "-", rmk || "-"]);',
    '            }',
    '          }',
    '          var snRows = Object.keys(snMap).map(function(k) { return snMap[k]; });',
    '          var catRows = Object.keys(mMap).map(function(m) {',
    '            var st = mMap[m];',
    '            var t = st.oh > 0 ? "🟢 Ready in Stock" : (st.oo > 0 ? "🟡 Incoming (GIT)" : "🔴 Backorder / Pre-Order");',
    '            return [m, st.d || "HOSHIZAKI", "ติดต่อฝ่ายขายเพื่อรับสเปกขนาด", "220V / 50Hz / 1Ph", "ท่อน้ำดี 1/2 + ท่อน้ำทิ้งอิสระ", "-", "", "", t, "Auto-Scan Sync"];',
    '          });',
    '          await sendBatches("Model_Specs_Catalog", catRows);',
    '          await sendBatches("Pending_SN_Allocations", pendRows);',
    '          await sendBatches("Serial_Dealer_Master", snRows);',
    '        } else if (sample.indexOf("Item No.") !== -1 && sample.indexOf("Serial No.") !== -1 && sample.indexOf("Remark") !== -1) {',
    '          log("  ↳ ตรวจพบรายการเครื่อง Hold / Damage Inspection", "warn");',
    '          var dmg = [], dmgSeed = [];',
    '          for (var r = 4; r < rows.length; r++) {',
    '            var row = rows[r];',
    '            var md = String(row[1] || "").trim().toUpperCase();',
    '            var sn = String(row[2] || "").trim().toUpperCase();',
    '            var c0 = String(row[0] || "").trim().toUpperCase();',
    '            if (!sn && c0 && md && c0.indexOf(md) === 0 && c0.length > md.length) sn = c0.slice(md.length).trim();',
    '            if (md || sn) {',
    '              var rmkTxt = String(row[3] || row[4] || "").trim();',
    '              dmg.push([md, sn || "(NO-SN-INSPECTION)", rmkTxt, String(row[5] || row[4] || "").trim()]);',
    '              if (sn && sn !== "(NO-SN-INSPECTION)") dmgSeed.push([sn, md || "HOSHIZAKI", "HOSHIZAKI STOCK (HOLD)", "Service / Inspection Hold", "-", "-", "-", "", "", "Hold/Damage", "-", "-", "-", rmkTxt || "-"]);',
    '            }',
    '          }',
    '          await sendBatches("Damage_Hold_Inspection", dmg);',
    '          if (dmgSeed.length) { var prevC = cleanChk && cleanChk.checked; if (cleanChk) cleanChk.checked = false; await sendBatches("Serial_Dealer_Master", dmgSeed); if (cleanChk) cleanChk.checked = prevC; }',
    '        } else if (name === "BIG KM") {',
    '          log("  ↳ ตรวจพบตารางแผนผลิตและเรือเข้า Big KM (BIG KM Sheet)", "ok");',
    '          var kmPos = [];',
    '          for (var r = 5; r < rows.length; r++) {',
    '            var row = rows[r];',
    '            var poL = String(row[0] || "").trim().toUpperCase(), mdL = String(row[1] || "").trim().toUpperCase();',
    '            if ((poL.indexOf("POI") === 0 || poL.indexOf("POD") === 0) && mdL && mdL !== "TOTAL") kmPos.push([poL, "HOSHIZAKI (BIG KM Plan)", mdL, row[2] || "", "", "", "Production Plan: " + String(row[3] || "In Production").trim(), "Source: BIG KM"]);',
    '            var poR = String(row[9] || "").trim().toUpperCase(), mdR = String(row[10] || "").trim().toUpperCase();',
    '            if ((poR.indexOf("POI") === 0 || poR.indexOf("POD") === 0) && mdR && mdR !== "TOTAL") kmPos.push([poR, "HOSHIZAKI (BIG KM Shipment)", mdR, row[11] || "", "", String(row[15] || "").trim(), String(row[12] || "Shipment Schedule").trim(), "ETD: " + String(row[14] || "").trim() + " | Source: BIG KM"]);',
    '          }',
    '          await sendBatches("PO_Tracking_Master", kmPos);',
    '        } else if (sample.indexOf("PO No.") !== -1 && (sample.indexOf("Production Plan") !== -1 || sample.indexOf("Shipment Name") !== -1)) {',
    '          log("  ↳ ตรวจพบข้อมูลแผนกจัดซื้อต่างประเทศ (GIT Report: " + name + ")", "ok");',
    '          var pos = [];',
    '          for (var r = 6; r < rows.length; r++) {',
    '            var row = rows[r];',
    '            var po = String(row[2] || "").trim().toUpperCase(), md = String(row[3] || "").trim().toUpperCase();',
    '            if (po && md && po !== "PO NO.") pos.push([po, String(row[1] || "").trim(), md, row[4] || "", "", String(row[14] || "").trim(), String(row[8] || row[10] || "In Transit").trim(), String(row[16] || "").trim()]);',
    '          }',
    '          await sendBatches("PO_Tracking_Master", pos);',
    '        } else if (sample.indexOf("Product Code") !== -1 && sample.indexOf("Item Categories No.") !== -1) {',
    '          log("  ↳ ตรวจพบไฟล์แผนกบัญชี/ขาย (ตัดราคาออกอัตโนมัติและจัดหมวดอะไหล่)", "warn");',
    '          var seen = {}, pts = [];',
    '          for (var r = 1; r < rows.length; r++) {',
    '            var row = rows[r];',
    '            if (String(row[16] || "").trim().toUpperCase() === "PARTS") {',
    '              var c = String(row[18] || "").trim(), n = String(row[19] || "").trim();',
    '              if (c && !seen[c]) { seen[c] = 1; pts.push([c, classifyPartPrefix(n), "HOSHIZAKI Series", n, n, "พร้อมเบิก"]); }',
    '            }',
    '          }',
    '          await sendBatches("Spare_Parts_Master", pts);',
    '        }',
    '      }',
    '    }',
        '    async function sendBatches(sheet, allRows) {',
    '      if (!allRows.length) return;',
    '      var CHUNK = 800, ins = 0, upd = 0;',
    '      var cleanMode = Boolean(cleanChk && cleanChk.checked);',
    '      for (var i = 0; i < allRows.length; i += CHUNK) {',
    '        var chunk = allRows.slice(i, i + CHUNK);',
    '        var isFirst = (i === 0 && cleanMode);',
    '        var isAppendOnly = (i > 0 && cleanMode);',
    '        var batchNum = Math.floor(i / CHUNK) + 1;',
    '        var totalBatches = Math.ceil(allRows.length / CHUNK);',
    '        log("     ⏳ ส่งเข้า [" + sheet + "] ชุดที่ " + batchNum + "/" + totalBatches + (isFirst ? " (ล้างข้อมูลเก่าก่อนเขียนใหม่)" : "") + "...", "info");',
    '        var payloadStr = JSON.stringify({ targetSheet: sheet, rows: chunk, clearBeforeFirstBatch: isFirst, appendOnly: isAppendOnly });',
    '        var res = await new Promise(function(resolve, reject) {',
    '          google.script.run.withSuccessHandler(resolve).withFailureHandler(function(err) {',
    '            reject(new Error("[" + sheet + " ชุดที่ " + batchNum + "/" + totalBatches + "] " + (err && err.message ? err.message : String(err))));',
    '          }).processAutoScanImportBatch(payloadStr);',
    '        });',
    '        if (!res || res.status !== "OK") throw new Error("[" + sheet + " ชุดที่ " + batchNum + "] " + (res && res.message ? res.message : "บันทึกไม่สำเร็จ"));',
    '        ins += res.inserted; upd += res.updated;',
    '      }',
    '      log("     ✓ ซิงก์ [" + sheet + "] สำเร็จ (เพิ่มใหม่ " + ins + " | อัปเดต " + upd + ")", "ok");',
    '    }',
'  <\/script>',
    '</body>',
    '</html>'
  ].join('\n');
}

function getImporterDiagnostics_() {
  const cfg = getConfig_();
  if (!cfg.spreadsheetId) {
    return { connected: false, spreadsheetId: '', sheetName: '' };
  }
  try {
    const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
    return {
      connected: true,
      spreadsheetId: cfg.spreadsheetId,
      sheetName: ss.getName()
    };
  } catch (e) {
    return { connected: false, spreadsheetId: cfg.spreadsheetId, sheetName: String(e) };
  }
}

// ----------------------------------------------------------------------------
// 5. MULTI-DEPARTMENT PORTAL & PWA BACKEND API ROUTER (STRICT NO-PRICE POLICY)
// ----------------------------------------------------------------------------
function handlePwaApiRequest_(payload) {
  const cfg = getConfig_();
  if (!cfg.spreadsheetId) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
  ensureSheets_(ss);

  const action = String(payload.action || 'PING').toUpperCase();

  // 5.0 Department Role PIN Verification (B4-01 Access Guard)
  if (action === 'VERIFY_ROLE_PIN') {
    const role = String(payload.role || '').trim().toUpperCase();
    const pin = String(payload.pin || '').trim();
    const pinMap = {
      'ADMIN': cfg.rolePinAdmin,
      'EXEC': cfg.rolePinAdmin,
      'SERVICE': cfg.rolePinService,
      'SALES': cfg.rolePinSales,
      'WAREHOUSE': cfg.rolePinWarehouse
    };
    const expected = pinMap[role] || cfg.rolePinAdmin;
    const valid = Boolean(pin && (pin === expected || pin === cfg.rolePinAdmin));
    return ContentService.createTextOutput(JSON.stringify({
      status: valid ? 'OK' : 'UNAUTHORIZED',
      valid: valid,
      role: role,
      version: APP_VERSION
    })).setMimeType(ContentService.MimeType.JSON);
  }

  // 5.1 Executive & Multi-Department Snapshot (Zero Price / Zero Raw Qty Leak)
  if (action === 'GET_PORTAL_SNAPSHOT') {
    const snRows = ss.getSheetByName('Serial_Dealer_Master').getDataRange().getValues();
    let inStockCount = 0, soldCount = 0, returnedCount = 0, holdSerialCount = 0, warranty60dCount = 0;
    const now = new Date();
    const in60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    for (let i = 1; i < snRows.length; i++) {
      const st = String(snRows[i][9] || '');
      if (st.indexOf('Returned') !== -1) returnedCount++;
      else if (st.indexOf('Hold') !== -1 || st.indexOf('Damage') !== -1) holdSerialCount++;
      else if (st.indexOf('In Stock') !== -1) inStockCount++;
      else soldCount++;

      const wEnd = snRows[i][8];
      if (wEnd instanceof Date && wEnd >= now && wEnd <= in60) warranty60dCount++;
    }

    const pendRows = ss.getSheetByName('Pending_SN_Allocations').getDataRange().getValues();
    let gitPendingCount = 0;
    for (let i = 1; i < pendRows.length; i++) {
      if (String(pendRows[i][4] || '').indexOf('GIT') !== -1) gitPendingCount++;
    }

    const poRows = ss.getSheetByName('PO_Tracking_Master').getDataRange().getValues();
    const uniquePos = {};
    for (let i = 1; i < poRows.length; i++) {
      if (poRows[i][0]) uniquePos[String(poRows[i][0]).trim()] = 1;
    }

    const catRows = ss.getSheetByName('Model_Specs_Catalog').getDataRange().getValues();
    let readyModels = 0, incomingModels = 0, backorderModels = 0;
    for (let i = 1; i < catRows.length; i++) {
      const tier = String(catRows[i][8] || '');
      if (tier.indexOf('Ready') !== -1) readyModels++;
      else if (tier.indexOf('Incoming') !== -1) incomingModels++;
      else backorderModels++;
    }

    const tkRows = ss.getSheetByName('Admin_Pending_Verify').getDataRange().getValues();
    let ticketsPending = 0, ticketsInProgress = 0, ticketsResolved = 0;
    const recentTickets = [];
    for (let i = 1; i < tkRows.length; i++) {
      const st = String(tkRows[i][7] || 'PENDING').toUpperCase();
      if (st === 'PENDING') ticketsPending++;
      else if (st === 'IN_PROGRESS') ticketsInProgress++;
      else ticketsResolved++;
    }
    for (let i = tkRows.length - 1; i >= Math.max(1, tkRows.length - 30); i--) {
      recentTickets.push({
        ticketId: tkRows[i][0],
        createdAt: tkRows[i][1],
        channel: tkRows[i][2],
        groupId: tkRows[i][4],
        category: tkRows[i][5],
        queryText: tkRows[i][6],
        status: tkRows[i][7],
        adminNote: tkRows[i][8],
        resolvedAt: tkRows[i][9]
      });
    }

    const jobRows = ss.getSheetByName('Service_Jobs_Log').getDataRange().getValues();
    let jobsOpen = 0;
    for (let i = 1; i < jobRows.length; i++) {
      if (String(jobRows[i][8] || '').toUpperCase() !== 'COMPLETED') jobsOpen++;
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      version: APP_VERSION,
      summary: {
        serialTotal: Math.max(0, snRows.length - 1),
        inStockCount: inStockCount,
        soldCount: soldCount,
        returnedCount: returnedCount,
        holdSerialCount: holdSerialCount,
        warranty60dCount: warranty60dCount,
        pendingSnTotal: Math.max(0, pendRows.length - 1),
        gitPendingCount: gitPendingCount,
        poLinesTotal: Math.max(0, poRows.length - 1),
        poUniqueCount: Object.keys(uniquePos).length,
        catalogTotal: Math.max(0, catRows.length - 1),
        readyModels: readyModels,
        incomingModels: incomingModels,
        backorderModels: backorderModels,
        partsTotal: Math.max(0, ss.getSheetByName('Spare_Parts_Master').getLastRow() - 1),
        damageHoldTotal: Math.max(0, ss.getSheetByName('Damage_Hold_Inspection').getLastRow() - 1),
        dealersTotal: Math.max(0, ss.getSheetByName('Dealer_Ownership_Seeds').getLastRow() - 1),
        ticketsPending: ticketsPending,
        ticketsInProgress: ticketsInProgress,
        ticketsResolved: ticketsResolved,
        jobsOpen: jobsOpen
      },
      recentTickets: recentTickets
    })).setMimeType(ContentService.MimeType.JSON);
  }

  // 5.2 Resolve Ticket from Web Portal & Push Back to LINE or Telegram
  if (action === 'RESOLVE_TICKET') {
    const ticketId = String(payload.ticketId || '').trim().toUpperCase();
    const newStatus = String(payload.status || 'RESOLVED').trim().toUpperCase();
    const adminNote = String(payload.adminNote || 'ตรวจสอบและดำเนินการเรียบร้อยแล้ว').trim();
    const res = resolveTicketById_(ss, cfg, ticketId, newStatus, adminNote);
    return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
  }

  // 5.3 Read Dealers & Group Ownership Registry + Save/Delete Group Mapping (B3-02)
  if (action === 'GET_DEALERS') {
    const seedRows = ss.getSheetByName('Dealer_Ownership_Seeds').getDataRange().getValues();
    const regRows = ss.getSheetByName('Group_Dealer_Registry').getDataRange().getValues();
    const dealers = [];
    for (let i = 1; i < seedRows.length; i++) {
      dealers.push({
        customerCode: seedRows[i][0],
        companyName: seedRows[i][1],
        accountType: seedRows[i][2],
        salesPic: seedRows[i][3] || '-'
      });
    }
    const groups = [];
    for (let i = 1; i < regRows.length; i++) {
      groups.push({
        groupId: regRows[i][0],
        groupName: regRows[i][1],
        allowedKeywords: regRows[i][2],
        roleTier: regRows[i][3],
        active: regRows[i][4]
      });
    }
    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      dealers: dealers,
      groups: groups
    })).setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SAVE_DEALER_GROUP') {
    const groupId = String(payload.groupId || '').trim();
    const groupName = String(payload.groupName || '').trim();
    const keywords = String(payload.allowedKeywords || '').trim();
    const roleTier = String(payload.roleTier || 'DEALER').trim().toUpperCase();
    const activeVal = (payload.active === false || String(payload.active).toUpperCase() === 'FALSE') ? 'FALSE' : 'TRUE';
    if (!groupId || !keywords) {
      return ContentService.createTextOutput(JSON.stringify({ status: 'ERROR', message: 'กรุณาระบุ Group_ID และ Allowed_Company_Keywords' }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    const sh = ss.getSheetByName('Group_Dealer_Registry');
    const rows = sh.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === groupId) {
        sh.getRange(i + 1, 1, 1, 5).setValues([[groupId, groupName, keywords, roleTier, activeVal]]);
        return ContentService.createTextOutput(JSON.stringify({ status: 'OK', updated: true, groupId: groupId }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }
    sh.appendRow([groupId, groupName, keywords, roleTier, activeVal]);
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', inserted: true, groupId: groupId }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // 5.4 PO Tracking, 60-Day Warranty by Sales_PIC, Catalog, Parts, Pending S/N Allocation & Damage Hold (B3-02 & B3-03)
  if (action === 'GET_PO_TRACKING') {
    const q = String(payload.query || '').trim().toUpperCase();
    const rows = ss.getSheetByName('PO_Tracking_Master').getDataRange().getValues();
    const items = [];
    for (let i = 1; i < rows.length; i++) {
      const lineStr = `${rows[i][0]} ${rows[i][1]} ${rows[i][2]} ${rows[i][6]}`.toUpperCase();
      if (!q || lineStr.indexOf(q) !== -1) {
        items.push({
          poNumber: rows[i][0],
          dealerCompany: rows[i][1],
          modelItems: rows[i][2],
          qty: rows[i][3],
          orderDate: rows[i][4],
          etaDate: rows[i][5],
          deliveryStatus: rows[i][6],
          trackingNote: rows[i][7]
        });
      }
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', items: items }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'GET_WARRANTY_60D') {
    const filterPic = String(payload.salesPic || '').trim().toUpperCase();
    const rows = ss.getSheetByName('Serial_Dealer_Master').getDataRange().getValues();
    const seedRows = ss.getSheetByName('Dealer_Ownership_Seeds').getDataRange().getValues();
    const companyPicMap = {};
    for (let s = 1; s < seedRows.length; s++) {
      const cName = String(seedRows[s][1] || '').trim().toUpperCase();
      const sPic = String(seedRows[s][3] || '').trim();
      if (cName && sPic && sPic !== '-') companyPicMap[cName] = sPic;
    }

    const now = new Date();
    const in60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const items = [];
    const picCounts = {};

    for (let i = 1; i < rows.length; i++) {
      const endVal = rows[i][8];
      if (endVal instanceof Date && endVal >= now && endVal <= in60) {
        const dealer = String(rows[i][2] || '').trim();
        let pic = String(rows[i][10] || '').trim();
        if (!pic || pic === '-') {
          pic = companyPicMap[dealer.toUpperCase()] || 'Unassigned';
        }
        picCounts[pic] = (picCounts[pic] || 0) + 1;
        if (!filterPic || filterPic === 'ALL' || pic.toUpperCase().indexOf(filterPic) !== -1) {
          const daysLeft = Math.max(0, Math.ceil((endVal.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)));
          items.push({
            serialNumber: rows[i][0],
            model: rows[i][1],
            dealerName: dealer,
            customerName: rows[i][3],
            poNumber: rows[i][6] || '-',
            warrantyEnd: Utilities.formatDate(endVal, 'Asia/Bangkok', 'yyyy-MM-dd'),
            daysLeft: daysLeft,
            salesPic: pic
          });
        }
      }
    }
    items.sort((a, b) => a.daysLeft - b.daysLeft);
    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      items: items,
      bySalesPic: picCounts
    })).setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SEND_WARRANTY_ALERT_TG') {
    const picLabel = String(payload.salesPic || 'ทุกทีมขาย').trim();
    const lines = Array.isArray(payload.lines) ? payload.lines : [];
    const msg = `📅 แจ้งเตือนเครื่องใกล้หมดประกันภายใน 60 วัน (ผู้ดูแล: ${picLabel})\n` +
      (lines.length ? lines.slice(0, 20).join('\n') : 'กรุณาตรวจสอบรายการต่อประกันในหน้า Sales CRM Portal ครับ');
    pushInternalAlertAllChannels_(cfg, msg, true, null);
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', sentCount: lines.length }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'ALLOCATE_PENDING_SN') {
    const model = String(payload.model || '').trim().toUpperCase();
    const factoryPo = String(payload.factoryPo || '-').trim();
    const allocatedCustomer = String(payload.allocatedCustomer || 'HOSHIZAKI STOCK').trim();
    const customerPo = String(payload.customerPo || '-').trim();
    const salesperson = String(payload.salesperson || '-').trim();
    const location = String(payload.location || 'WH-BKK').trim();
    const targetStatus = String(payload.status || (allocatedCustomer === 'HOSHIZAKI STOCK' || allocatedCustomer === 'General Stock' ? 'In Stock (' + location + ')' : 'Allocated / Ready')).trim();
    const remark = String(payload.warehouseRemark || 'Allocated via Warehouse Portal').trim();
    const rawSnList = Array.isArray(payload.serialNumbers)
      ? payload.serialNumbers
      : String(payload.serialNumbers || '').split(/[\s,;|\n]+/);

    const serials = rawSnList.map(s => String(s || '').trim().toUpperCase()).filter(Boolean);
    if (!model || !serials.length) {
      return ContentService.createTextOutput(JSON.stringify({ status: 'ERROR', message: 'กรุณาระบุรุ่นเครื่อง (Model) และหมายเลข S/N อย่างน้อย 1 รายการ' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const snSheet = ss.getSheetByName('Serial_Dealer_Master');
    const snData = snSheet.getDataRange().getValues();
    const existingKeys = {};
    for (let i = 1; i < snData.length; i++) {
      existingKeys[String(snData[i][0]).trim().toUpperCase() + '|' + String(snData[i][1]).trim().toUpperCase()] = true;
    }

    const toInsert = [];
    const duplicates = [];
    serials.forEach(sn => {
      const ck = sn + '|' + model;
      if (existingKeys[ck]) {
        duplicates.push(sn);
      } else {
        existingKeys[ck] = true;
        toInsert.push([
          sn, model,
          allocatedCustomer || 'HOSHIZAKI STOCK',
          allocatedCustomer && allocatedCustomer !== 'General Stock' ? allocatedCustomer : ('Warehouse: ' + location),
          '-', '-', customerPo || '-', '', '',
          targetStatus, salesperson || '-', '-', factoryPo || '-', remark
        ]);
      }
    });

    if (toInsert.length > 0) {
      const startRow = Math.max(snSheet.getLastRow() + 1, 2);
      const rng = snSheet.getRange(startRow, 1, toInsert.length, 14);
      rng.setNumberFormat('@');
      rng.setValues(toInsert);
    }

    // Update matching row in Pending_SN_Allocations
    const pendSheet = ss.getSheetByName('Pending_SN_Allocations');
    const pendData = pendSheet.getDataRange().getValues();
    let updatedPending = false;
    for (let p = 1; p < pendData.length; p++) {
      const pModel = String(pendData[p][0] || '').trim().toUpperCase();
      const pFpo = String(pendData[p][2] || '').trim();
      const pCust = String(pendData[p][5] || '').trim();
      const pSt = String(pendData[p][4] || '');
      if (pModel === model && (factoryPo === '-' || pFpo === factoryPo) && pSt.indexOf('Serialized') === -1) {
        pendSheet.getRange(p + 1, 5).setValue('Serialized (' + toInsert.length + ' S/N)');
        pendSheet.getRange(p + 1, 9).setValue('S/N: ' + serials.join(', ') + ' | ' + remark);
        updatedPending = true;
        break;
      }
    }

    if (toInsert.length > 0) {
      const alertTxt = `📦 รับเข้าคลัง & จับคู่ S/N สำเร็จ (${toInsert.length} เครื่อง)\n• รุ่นเครื่อง: ${model}\n• S/N: ${toInsert.map(r => r[0]).join(', ')}\n• ลูกค้า/โควตา: ${allocatedCustomer} (PO: ${customerPo})\n• Factory PO: ${factoryPo} | คลัง: ${location}`;
      pushInternalAlertAllChannels_(cfg, alertTxt, false, null);
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      insertedCount: toInsert.length,
      duplicateSerials: duplicates,
      updatedPendingRow: updatedPending
    })).setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'UPDATE_DAMAGE_HOLD') {
    const model = String(payload.model || '').trim().toUpperCase();
    const serial = String(payload.serialNumber || '').trim().toUpperCase();
    const newRemark = String(payload.conditionRemark || '').trim();
    const clearHold = Boolean(payload.clearHold);

    const dmgSh = ss.getSheetByName('Damage_Hold_Inspection');
    const dmgRows = dmgSh.getDataRange().getValues();
    let updatedDmg = false;
    for (let i = 1; i < dmgRows.length; i++) {
      if (String(dmgRows[i][1]).trim().toUpperCase() === serial && (!model || String(dmgRows[i][0]).trim().toUpperCase() === model)) {
        const finalRmk = clearHold ? ('[CLEARED / QC PASSED] ' + newRemark) : newRemark;
        dmgSh.getRange(i + 1, 3).setValue(finalRmk);
        updatedDmg = true;
        break;
      }
    }

    if (serial && serial !== '(NO-SN-INSPECTION)') {
      const snSh = ss.getSheetByName('Serial_Dealer_Master');
      const snRows = snSh.getDataRange().getValues();
      for (let j = 1; j < snRows.length; j++) {
        if (String(snRows[j][0]).trim().toUpperCase() === serial) {
          if (clearHold) snSh.getRange(j + 1, 10).setValue('In Stock (QC Cleared)');
          snSh.getRange(j + 1, 14).setValue(newRemark);
        }
      }
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      updatedDamageHold: updatedDmg,
      serialNumber: serial,
      clearHold: clearHold
    })).setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'GET_CATALOG') {
    const rows = ss.getSheetByName('Model_Specs_Catalog').getDataRange().getValues();
    const items = [];
    for (let i = 1; i < rows.length; i++) {
      items.push({
        model: rows[i][0],
        category: rows[i][1],
        dimensions: rows[i][2],
        powerSupply: rows[i][3],
        waterInletDrain: rows[i][4],
        capacityInfo: rows[i][5],
        drawingUrl: rows[i][6],
        manualUrl: rows[i][7],
        stockTier: rows[i][8],
        stockNote: rows[i][9]
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', items: items }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'GET_PARTS') {
    const rows = ss.getSheetByName('Spare_Parts_Master').getDataRange().getValues();
    const items = [];
    for (let i = 1; i < rows.length; i++) {
      items.push({
        partCode: rows[i][0],
        partPrefix: rows[i][1],
        modelFit: rows[i][2],
        partNameTh: rows[i][3],
        partNameEn: rows[i][4],
        leadTimeStatus: rows[i][5]
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', items: items }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'GET_PENDING_SN') {
    const rows = ss.getSheetByName('Pending_SN_Allocations').getDataRange().getValues();
    const items = [];
    for (let i = 1; i < rows.length; i++) {
      items.push({
        model: rows[i][0],
        description: rows[i][1],
        factoryPo: rows[i][2],
        location: rows[i][3],
        allocationStatus: rows[i][4],
        allocatedCustomer: rows[i][5],
        customerPo: rows[i][6],
        salesperson: rows[i][7],
        remark: rows[i][8]
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', items: items.slice(0, 500) }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'GET_DAMAGE_HOLD') {
    const rows = ss.getSheetByName('Damage_Hold_Inspection').getDataRange().getValues();
    const items = [];
    for (let i = 1; i < rows.length; i++) {
      items.push({
        model: rows[i][0],
        serialNumber: rows[i][1],
        conditionRemark: rows[i][2],
        inspectionLink: rows[i][3]
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', items: items.slice(0, 500) }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // 5.5 Existing PWA Job & Serial Endpoints
  if (action === 'CREATE_JOB' || action === 'SYNC_JOB') {
    const sh = ss.getSheetByName('Service_Jobs_Log');
    const jobId = payload.jobId || ('JOB-' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyMMdd-HHmmss'));
    const nowStr = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
    sh.appendRow([
      jobId, nowStr, payload.serialNumber || '', payload.model || '',
      payload.dealerName || '', payload.customerName || '',
      payload.technician || '', payload.scheduleDate || '',
      payload.status || 'OPEN', '', ''
    ]);
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION, jobId: jobId }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'GET_JOBS') {
    const sh = ss.getSheetByName('Service_Jobs_Log');
    const rows = sh.getDataRange().getValues();
    const jobs = [];
    for (let i = 1; i < rows.length; i++) {
      jobs.push({
        jobId: rows[i][0], createdAt: rows[i][1], serialNumber: rows[i][2],
        model: rows[i][3], dealerName: rows[i][4], customerName: rows[i][5],
        technician: rows[i][6], scheduleDate: rows[i][7], status: rows[i][8]
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION, jobs: jobs.slice(-200).reverse() }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'UPDATE_JOB') {
    const sh = ss.getSheetByName('Service_Jobs_Log');
    const rows = sh.getDataRange().getValues();
    const targetId = String(payload.jobId || '').trim();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === targetId) {
        if (payload.status) sh.getRange(i + 1, 9).setValue(payload.status);
        if (payload.technician) sh.getRange(i + 1, 7).setValue(payload.technician);
        if (payload.scheduleDate) sh.getRange(i + 1, 8).setValue(payload.scheduleDate);
        return ContentService.createTextOutput(JSON.stringify({ status: 'OK', jobId: targetId }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'NOT_FOUND', jobId: targetId }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SEARCH_SERIAL' || action === 'SEARCH_SERIAL_360') {
    const q = String(payload.serialNumber || payload.query || '').trim().toUpperCase();
    const sh = ss.getSheetByName('Serial_Dealer_Master');
    const rows = sh.getDataRange().getValues();
    const results = [];
    const historyEvents = [];

    for (let i = 1; i < rows.length; i++) {
      const snVal = String(rows[i][0] || '').trim().toUpperCase();
      if (snVal === q || (q.length >= 6 && snVal.indexOf(q) !== -1)) {
        const dmgNotes = findDamageInspectionNotes_(ss, snVal);
        const instStr = rows[i][7] instanceof Date ? Utilities.formatDate(rows[i][7], 'Asia/Bangkok', 'yyyy-MM-dd') : String(rows[i][7] || '-');
        const wEndStr = rows[i][8] instanceof Date ? Utilities.formatDate(rows[i][8], 'Asia/Bangkok', 'yyyy-MM-dd') : String(rows[i][8] || '-');
        results.push({
          serialNumber: snVal,
          model: rows[i][1] || '-',
          dealerName: rows[i][2] || '-',
          customerName: rows[i][3] || '-',
          phone: rows[i][4] || '-',
          qtNumber: rows[i][5] || '-',
          poNumber: rows[i][6] || '-',
          installDate: instStr,
          warrantyEnd: wEndStr,
          status: rows[i][9] || 'Active',
          salesperson: rows[i][10] || '-',
          blanketOrder: rows[i][11] || '-',
          factoryPo: rows[i][12] || '-',
          warehouseRemark: rows[i][13] || '-',
          damageHoldNotes: dmgNotes
        });
      }
    }

    // Also check Damage_Hold_Inspection directly in case S/N is in Hold sheet but not yet in Master
    const dmgSh = ss.getSheetByName('Damage_Hold_Inspection');
    if (dmgSh && dmgSh.getLastRow() > 1) {
      const dRows = dmgSh.getDataRange().getValues();
      for (let d = 1; d < dRows.length; d++) {
        const dSn = String(dRows[d][1] || '').trim().toUpperCase();
        if (dSn === q || (q.length >= 6 && dSn.indexOf(q) !== -1)) {
          const already = results.some(r => r.serialNumber === dSn);
          if (!already) {
            results.push({
              serialNumber: dSn,
              model: dRows[d][0] || 'HOSHIZAKI',
              dealerName: 'HOSHIZAKI STOCK (HOLD / QC)',
              customerName: 'Service / Warehouse Inspection Hold',
              phone: '-',
              qtNumber: '-',
              poNumber: '-',
              installDate: '-',
              warrantyEnd: '-',
              status: 'Hold/Damage',
              salesperson: '-',
              blanketOrder: '-',
              factoryPo: '-',
              warehouseRemark: dRows[d][2] || 'Hold/Inspection',
              damageHoldNotes: [`[${dRows[d][0] || 'HOSHIZAKI'}] ${dRows[d][2] || 'Hold/Inspection'}`]
            });
          }
        }
      }
    }

    // Collect Historical Quotations, Jobs, Tickets & Dispatch records from Sheet (Newest First)
    const qtSh = ss.getSheetByName('Service_Quotations_Log');
    if (qtSh && qtSh.getLastRow() > 1) {
      const qRows = qtSh.getDataRange().getValues();
      for (let i = qRows.length - 1; i >= 1; i--) {
        const qSn = String(qRows[i][4] || '').trim().toUpperCase();
        if (qSn === q || (q.length >= 6 && qSn.indexOf(q) !== -1)) {
          const dStr = qRows[i][2] instanceof Date ? Utilities.formatDate(qRows[i][2], 'Asia/Bangkok', 'yyyy-MM-dd') : String(qRows[i][2] || '-');
          historyEvents.push({
            category: 'QUOTATION',
            badgeText: '💰 ใบเสนอราคา / Quotation (Sheet)',
            badgeClass: 'b-amber',
            date: dStr,
            docNo: `${qRows[i][0] || '-'} (${qRows[i][1] || 'QT-1'})`,
            title: `${qRows[i][6] || '-'} — ยอดรวม ${Number(qRows[i][9] || 0).toFixed(2)} ฿ (${qRows[i][10] || '-'})`,
            detail: `รุ่น: ${qRows[i][5] || '-'} | เงื่อนไข: ${qRows[i][8] || '-'} | วางบิล: ${qRows[i][12] || '-'} | ใบกำกับฯ: ${qRows[i][13] || '-'}`
          });
        }
      }
    }

    const jobSh = ss.getSheetByName('Service_Jobs_Log');
    if (jobSh && jobSh.getLastRow() > 1) {
      const jRows = jobSh.getDataRange().getValues();
      for (let i = jRows.length - 1; i >= 1; i--) {
        const jSn = String(jRows[i][2] || '').trim().toUpperCase();
        if (jSn === q || (q.length >= 6 && jSn.indexOf(q) !== -1)) {
          const dStr = jRows[i][7] instanceof Date ? Utilities.formatDate(jRows[i][7], 'Asia/Bangkok', 'yyyy-MM-dd') : String(jRows[i][7] || jRows[i][1] || '-');
          historyEvents.push({
            category: 'REPAIR',
            badgeText: '🛠️ ประวัติงานซ่อม / Service Job (Sheet)',
            badgeClass: 'b-navy',
            date: dStr,
            docNo: String(jRows[i][0] || '-'),
            title: `ช่าง: ${jRows[i][6] || '-'} — ลูกค้า: ${jRows[i][5] || '-'}`,
            detail: `รุ่น: ${jRows[i][3] || '-'} | ดีลเลอร์: ${jRows[i][4] || '-'} | สถานะ: ${jRows[i][8] || '-'}`
          });
        }
      }
    }

    const tkSh = ss.getSheetByName('Service_Tickets_Workflow');
    if (tkSh && tkSh.getLastRow() > 1) {
      const tRows = tkSh.getDataRange().getValues();
      for (let i = tRows.length - 1; i >= 1; i--) {
        const tSn = String(tRows[i][4] || '').trim().toUpperCase();
        if (tSn === q || (q.length >= 6 && tSn.indexOf(q) !== -1)) {
          historyEvents.push({
            category: 'TICKET',
            badgeText: '📞 ประวัติรับเรื่อง / Ticket (Sheet)',
            badgeClass: 'b-gray',
            date: String(tRows[i][1] || '-'),
            docNo: String(tRows[i][0] || '-'),
            title: `${tRows[i][3] || '-'} (${tRows[i][2] || '-'})`,
            detail: `อาการ: ${tRows[i][13] || '-'} | ผู้ติดต่อ: ${tRows[i][8] || '-'} (${tRows[i][9] || '-'}) | สถานะ: ${tRows[i][15] || '-'}`
          });
        }
      }
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      version: APP_VERSION,
      results: results,
      historyEvents: historyEvents
    })).setMimeType(ContentService.MimeType.JSON);
  }

  // 5.6 Batch 5 Field Ops: AI Field Diagnostic (No-Price), Telegram Job Dispatch, Shift Digest & Health Check
  if (action === 'HEALTH_CHECK') {
    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      version: APP_VERSION,
      spreadsheetConnected: Boolean(cfg.spreadsheetId),
      sheetName: ss.getName(),
      hasInternalLineToken: Boolean(cfg.internalBotToken),
      hasDemoLineToken: Boolean(cfg.demoBotToken),
      hasCustomerLineToken: Boolean(cfg.customerBotToken),
      hasTelegramToken: Boolean(cfg.telegramBotToken),
      telegramAlertMode: cfg.telegramAlertMode,
      hasGeminiKey: Boolean(cfg.geminiApiKey),
      timestamp: new Date().toISOString()
    })).setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SEND_JOB_DISPATCH_TG') {
    const jobId = String(payload.jobId || '-').trim();
    const sn = String(payload.serialNumber || '-').trim();
    const model = String(payload.model || '-').trim();
    const dealer = String(payload.dealerName || '-').trim();
    const customer = String(payload.customerName || '-').trim();
    const tech = String(payload.technician || 'รอระบุช่าง').trim();
    const sched = String(payload.scheduleDate || '-').trim();
    const st = String(payload.status || 'DISPATCHED').trim();
    const note = String(payload.note || '').trim();
    const msg = `🛠️ แจ้งมอบหมายงานบริการภาคสนาม (${st})\n` +
      `• Job ID: ${jobId}\n` +
      `• S/N: ${sn} | รุ่นเครื่อง: ${model}\n` +
      `• ตัวแทนจำหน่าย: ${dealer}\n` +
      `• ลูกค้า/หน้างาน: ${customer}\n` +
      `• ช่างผู้รับผิดชอบ: ${tech} | วันนัดเข้าบริการ: ${sched}` +
      (note ? `\n• หมายเหตุช่าง/อะไหล่: ${note}` : '');
    pushInternalAlertAllChannels_(cfg, msg, false, null);
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', jobId: jobId }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SEND_SHIFT_DIGEST_TG') {
    const summaryText = String(payload.summaryText || '').trim();
    const msg = summaryText || `📊 สรุปภาพรวมการปฏิบัติงาน HOSHIZAKI (${APP_VERSION})\nกรุณาตรวจสอบรายละเอียดในหน้า Multi-Department Portal ครับ`;
    pushInternalAlertAllChannels_(cfg, msg, false, null);
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'AI_DIAGNOSE') {
    const model = String(payload.model || '').trim().toUpperCase();
    const serialNumber = String(payload.serialNumber || '').trim().toUpperCase();
    const symptom = String(payload.symptom || '').trim();
    if (!symptom && !model) {
      return ContentService.createTextOutput(JSON.stringify({ status: 'ERROR', message: 'กรุณาระบุรุ่นเครื่องหรืออาการเสีย / Error Code' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const catRow = model ? findModelCatalogRow_(ss, model) : null;
    const specSummary = catRow
      ? `ประเภท: ${catRow[1]} | ขนาด: ${catRow[2]} | ไฟฟ้า: ${catRow[3]} | น้ำ: ${catRow[4]}`
      : 'ตรวจสอบเนมเพลตหน้าเครื่อง (220V/50Hz/1Ph, ท่อน้ำดี 1/2", ระยะระบายอากาศ 15-20 ซม.)';

    // Match relevant spare parts (Strict No-Price: Part Code, Prefix, Name & Lead Status only)
    const kwUpper = `${model} ${symptom}`.toUpperCase();
    let targetPrefixes = ['PMP', 'PCB', 'VAL', 'SNS', 'FAN', 'CMP'];
    if (/E1|น้ำ|WATER|FLOAT|ลูกลอย|วาล์ว|ไม่เข้า/.test(kwUpper)) targetPrefixes = ['VAL', 'SNS', 'PMP', 'FLT'];
    else if (/E2|ท่อ|ระบาย|DRAIN|ล้น|รั่ว/.test(kwUpper)) targetPrefixes = ['DRN', 'VAL', 'PMP', 'GSK'];
    else if (/E3|ร้อน|HIGH|TEMP|พัดลม|คอม|COMP|ไม่เย็น/.test(kwUpper)) targetPrefixes = ['FAN', 'CMP', 'SNS', 'PCB'];
    else if (/E4|บอร์ด|BOARD|PCB|ไฟ|กระพริบ|หน้าจอ/.test(kwUpper)) targetPrefixes = ['PCB', 'SNS', 'MTR'];

    const partRows = ss.getSheetByName('Spare_Parts_Master').getDataRange().getValues();
    const matchedParts = [];
    for (let i = 1; i < partRows.length; i++) {
      const pCode = String(partRows[i][0] || '').trim();
      const pPfx = String(partRows[i][1] || '').trim().toUpperCase();
      const pFit = String(partRows[i][2] || '').trim();
      const pName = String(partRows[i][3] || '').trim();
      if (targetPrefixes.indexOf(pPfx) !== -1 || (model && pFit.toUpperCase().indexOf(model) !== -1)) {
        matchedParts.push({
          partCode: pCode,
          partPrefix: pPfx,
          partName: pName,
          leadTimeStatus: partRows[i][5] || 'พร้อมเบิก'
        });
        if (matchedParts.length >= 6) break;
      }
    }

    // Built-in Hoshizaki Engineering Rule-Based Diagnosis (Always available, zero latency)
    let diagnosisSteps = [
      '1. ตรวจสอบแรงดันไฟฟ้าขาเข้า (220V ±10%) และเบรกเกอร์หลักของเครื่อง',
      '2. ล้างทำความสะอาดแผ่นกรองฝุ่นคอนเดนเซอร์ (Air Filter) และตรวจระยะระบายอากาศ 15-20 ซม.',
      '3. ตรวจสอบแรงดันน้ำดี (0.5-5 Bar) วาล์วน้ำเข้า (VAL) และการทำงานของปั๊มน้ำหมุนเวียน (PMP)',
      '4. ตรวจสอบเซ็นเซอร์วัดระดับน้ำ/อุณหภูมิ (SNS) และรีเซ็ตบอร์ดควบคุม (PCB)'
    ];
    let probableCause = 'ระบบทำความเย็นหรือระบบควบคุมวัฏจักรน้ำแข็งต้องการตรวจเช็กหน้างาน';
    if (/E1|น้ำเข้า|NO WATER/.test(kwUpper)) {
      probableCause = 'น้ำเข้าถังไม่ทันเวลาที่กำหนด (Water Supply Timeout / Float Switch)';
      diagnosisSteps = [
        '1. ตรวจก๊อกน้ำดีและไส้กรองน้ำต้นทางว่าไม่ตันและเปิดสุด',
        '2. ตรวจคอยล์โซลินอยด์วาล์วน้ำเข้า (VAL) ว่าเปิดจ่ายน้ำปกติ',
        '3. ล้างทำความสะอาดลูกลอยวัดระดับน้ำ (Float Switch / SNS) ไม่ให้มีคราบตะกรันค้าง'
      ];
    } else if (/E2|ระบาย|DRAIN|ล้น/.test(kwUpper)) {
      probableCause = 'การระบายน้ำทิ้งผิดปกติหรือเซ็นเซอร์ระดับน้ำค้าง (Drain / Float Error)';
      diagnosisSteps = [
        '1. ตรวจสายยางน้ำทิ้งด้านหลังเครื่องว่าไม่พับงอและมีความลาดเอียง',
        '2. ล้างเมือกและตะกอนบริเวณปากท่อระบายน้ำทิ้งในถังเก็บน้ำแข็ง',
        '3. ตรวจวาล์วระบายน้ำทิ้ง (Drain Valve / VAL) และสวิตช์ลูกลอย (SNS)'
      ];
    } else if (/E3|HIGH|ร้อน|COMP|พัดลม/.test(kwUpper)) {
      probableCause = 'อุณหภูมิคอนเดนเซอร์สูงเกินพิกัด (High Condenser Temp / Fan Motor)';
      diagnosisSteps = [
        '1. ล้างแผงคอยล์ร้อนและแผ่นกรองฝุ่นด้านหน้าเครื่องทันที',
        '2. ตรวจมอเตอร์พัดลมระบายความร้อน (FAN) ว่าหมุนเต็มรอบไม่ติดขัด',
        '3. ตรวจกระแสคอมเพรสเซอร์ (CMP) และสารทำความเย็นหากอุณหภูมิยังไม่ลดลง'
      ];
    }

    let aiSource = 'HTH Engineering Knowledge Base';
    let aiNarrative = `สาเหตุเบื้องต้น: ${probableCause}\n` + diagnosisSteps.join('\n');

    // Optional live Gemini API enhancement if GEMINI_API_KEY is configured in Script Properties
    if (cfg.geminiApiKey) {
      try {
        const prompt = `คุณคือวิศวกรบริการอาวุโสของ HOSHIZAKI (THAILAND) วิเคราะห์อาการเสียเครื่องทำน้ำแข็ง/ตู้แช่เชิงพาณิชย์\n` +
          `รุ่นเครื่อง: ${model || 'ไม่ระบุ'} | S/N: ${serialNumber || 'ไม่ระบุ'} | สเปก: ${specSummary}\n` +
          `อาการเสีย/Error Code: ${symptom}\n` +
          `อะไหล่ที่เกี่ยวข้องในคลัง: ${matchedParts.map(p => `[${p.partCode}] (${p.partPrefix}) ${p.partName}`).join(', ')}\n` +
          `กฎเหล็ก: ห้ามระบุราคา ห้ามเดาตัวเลขต้นทุน และห้ามระบุจำนวนสต็อกดิบ ให้ตอบเป็นภาษาไทยสั้นกระชับ 4 ข้อ: สาเหตุที่เป็นไปได้, ขั้นตอนตรวจเช็กหน้างาน, รหัสอะไหล่ที่ควรเตรียมไป, และคำแนะนำความปลอดภัย`;
        const gRes = UrlFetchApp.fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(cfg.geminiApiKey),
          {
            method: 'post',
            contentType: 'application/json',
            payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
            muteHttpExceptions: true
          }
        );
        if (gRes.getResponseCode() === 200) {
          const gJson = JSON.parse(gRes.getContentText());
          const cand = gJson.candidates && gJson.candidates[0] && gJson.candidates[0].content && gJson.candidates[0].content.parts && gJson.candidates[0].content.parts[0];
          if (cand && cand.text) {
            aiNarrative = cand.text.trim();
            aiSource = 'Gemini 2.5 Flash + HTH Parts Catalog';
          }
        }
      } catch (e) {}
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      version: APP_VERSION,
      model: model || 'HOSHIZAKI',
      serialNumber: serialNumber || '-',
      specSummary: specSummary,
      aiSource: aiSource,
      diagnosisText: aiNarrative,
      recommendedParts: matchedParts
    })).setMimeType(ContentService.MimeType.JSON);
  }

  // 5.7 V2.7 End-to-End Service Workflow, Quotation Register & Live Radar Bot Push
  if (action === 'SAVE_WORKFLOW_TICKET') {
    const tk = payload.ticket || {};
    const sh = getOrCreateSheetWithHeader_(ss, 'Service_Tickets_Workflow', [
      'Ticket_ID', 'Created_At', 'Channel', 'Service_Type', 'Serial_Number', 'Model',
      'Dealer_Name', 'Company_Name', 'Contact_Name', 'Phone', 'Email', 'Map_URL',
      'Billing_Info', 'Symptom', 'Triage_Note', 'Outcome'
    ]);
    upsertRowByKey_(sh, 1, tk.ticketId, [
      tk.ticketId || '-', tk.createdAt || new Date().toISOString(), tk.channel || '-',
      tk.serviceType || '-', tk.serialNumber || '-', tk.model || '-',
      tk.dealerName || '-', tk.companyName || '-', tk.contactName || '-',
      tk.phone || '-', tk.email || '-', tk.mapUrl || '-',
      tk.billingInfo || '-', tk.symptom || '-', tk.triageNote || '-', tk.outcome || '-'
    ]);
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION, ticketId: tk.ticketId }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SAVE_QUOTATION') {
    const q = payload.quotation || {};
    const sh = getOrCreateSheetWithHeader_(ss, 'Service_Quotations_Log', [
      'QT_Number', 'Round', 'QT_Date', 'Ref_Doc', 'Serial_Number', 'Model',
      'Customer_Name', 'Dealer_Name', 'Payment_Term', 'Grand_Total_THB',
      'Approval_Status', 'Approved_By', 'Billing_Note_No', 'Tax_Invoice_No', 'Credit_Approved', 'Updated_At'
    ]);
    upsertRowByKey_(sh, 1, q.qtNumber, [
      q.qtNumber || '-', q.qtRound || 'QT-1', q.qtDate || '-', q.refDoc || '-',
      q.serialNumber || '-', q.model || '-', q.customerName || '-', q.dealerName || '-',
      q.paymentTerm || '-', Number(q.totals && q.totals.grand ? q.totals.grand : 0),
      q.status || '-', q.managerName || '-', q.billingNoteNo || '-',
      q.taxInvoiceNo || '-', q.creditApproved ? 'YES' : 'NO', q.updatedAt || new Date().toISOString()
    ]);
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION, qtNumber: q.qtNumber }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SEND_DISPATCH_ALERT') {
    const alertText = String(payload.alertText || '').trim();
    const dsp = payload.dispatch || null;
    if (dsp && dsp.dispatchId) {
      const sh = getOrCreateSheetWithHeader_(ss, 'Dispatch_Queue_Live', [
        'Dispatch_ID', 'Ref_QT', 'Serial_Number', 'Model', 'Customer_Name', 'Location',
        'Region', 'Technician', 'Schedule_Date', 'Schedule_Time', 'Is_Urgent',
        'Work_Progress', 'Check_In_Time', 'Check_Out_Time', 'Parts_Summary', 'Parts_Delivery_Status', 'Queue_Status'
      ]);
      upsertRowByKey_(sh, 1, dsp.dispatchId, [
        dsp.dispatchId, dsp.refQtNo || '-', dsp.serialNumber || '-', dsp.model || '-',
        dsp.customerName || '-', dsp.locationText || '-', dsp.region || 'BKK',
        dsp.technician || 'UNASSIGNED', dsp.scheduleDate || '-', dsp.scheduleTime || '-',
        dsp.isUrgent ? 'URGENT' : 'NORMAL', dsp.workProgress || '-',
        dsp.checkInTime || '-', dsp.checkOutTime || '-', dsp.partsListSummary || '-',
        dsp.partsDeliveryStatus || '-', dsp.queueStatus || '-'
      ]);
    }
    if (alertText) {
      pushInternalAlertAllChannels_(cfg, alertText, false, null);
    }
    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      version: APP_VERSION,
      pushedLine: Boolean(cfg.internalBotToken),
      pushedTelegram: Boolean(cfg.telegramBotToken)
    })).setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SAVE_COMPANY_PROFILE') {
    const p = payload.profile || {};
    const sh = getOrCreateSheetWithHeader_(ss, 'Company_Profile_Settings', [
      'Profile_Key', 'Company_EN', 'Company_TH', 'Address_Line_1', 'Address_Line_2',
      'Tel_Fax', 'Tax_No', 'Bank_Remark', 'Warehouse_Remark', 'Updated_At'
    ]);
    upsertRowByKey_(sh, 1, 'HEAD_OFFICE', [
      'HEAD_OFFICE', p.companyEn || '', p.companyTh || '', p.addressLine1 || '',
      p.addressLine2 || '', p.telFax || '', p.taxId || '',
      p.bankRemark || '', p.exWarehouseRemark || '', new Date().toISOString()
    ]);
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SAVE_STAFF_DIRECTORY') {
    const list = Array.isArray(payload.staffList) ? payload.staffList : [];
    const sh = getOrCreateSheetWithHeader_(ss, 'Service_Staff_Directory', [
      'Staff_ID', 'Full_Name', 'Nickname', 'Position', 'Department',
      'Email', 'Mobile_Phone', 'Office_Ext', 'Zone', 'Is_Field_Tech',
      'Is_Issuer', 'Is_Checker', 'Is_Approver', 'Active', 'Updated_At'
    ]);
    if (sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, 15).clearContent();
    }
    const nowStr = new Date().toISOString();
    const rows = list.map((s, i) => [
      s.staffId || ('STF-' + (i + 1)),
      s.fullName || '',
      s.nickname || '',
      s.position || '',
      s.department || 'Service and Japanese Corporate Department / Service unit',
      s.email || '',
      s.phone || '',
      s.ext || '-',
      s.region || 'BKK',
      s.isFieldTech ? 'YES' : 'NO',
      s.isIssuer ? 'YES' : 'NO',
      s.isChecker ? 'YES' : 'NO',
      s.isApprover ? 'YES' : 'NO',
      s.active !== false ? 'ACTIVE' : 'INACTIVE',
      nowStr
    ]);
    if (rows.length > 0) {
      sh.getRange(2, 1, rows.length, 15).setValues(rows);
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION, savedCount: rows.length }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'NOTIFY_AND_ARCHIVE_DOC') {
    const docType = String(payload.docType || 'SERVICE_DOC').trim().toUpperCase();
    const eventSummary = String(payload.eventSummary || '').trim();
    const primaryEmail = String(payload.primaryEmail || 'wanwipha@hoshizaki.co.th').trim();
    const ccList = Array.isArray(payload.ccEmails) ? payload.ccEmails : ['service@hoshizaki.co.th'];
    const rec = payload.record || {};
    const ho = payload.headOffice || {
      companyEn: 'Hoshizaki (Thailand) Limited. (Head Office)',
      addressLine1: 'No. 10/11, Building A 1st floor, Soi Vibhavadi Rangsit 64 (Mahanakorn),',
      addressLine2: 'Talat Bang Khen Subdistrict, Lak Si District, Bangkok 10210',
      taxId: 'Tax no. 0135558002599'
    };

    const docId = rec.qtNumber || rec.jobId || ('DOC-' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyMMdd-HHmmss'));
    const actor = rec.issueByName || rec.technician || 'Service Staff';
    const customer = rec.customerName || '-';
    const modelSn = `${rec.model || '-'} / S/N: ${rec.serialNumber || '-'}`;

    // Build printable A4 HTML and convert to official PDF attachment
    const pdfBlob = buildServicePdfAttachment_(docType, docId, rec, ho);
    let driveUrl = '';
    try {
      const folders = DriveApp.getFoldersByName('HOSHIZAKI_Service_Documents_Archive');
      const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('HOSHIZAKI_Service_Documents_Archive');
      const savedFile = folder.createFile(pdfBlob);
      driveUrl = savedFile.getUrl();
    } catch (e) {}

    // Log into immutable Service_Audit_Trail tab
    const auditSh = getOrCreateSheetWithHeader_(ss, 'Service_Audit_Trail', [
      'Timestamp', 'Doc_Type', 'Doc_ID', 'Actor', 'Customer', 'Model_SN',
      'Event_Summary', 'Sent_To_Email', 'CC_Emails', 'Drive_PDF_URL'
    ]);
    auditSh.appendRow([
      Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss'),
      docType, docId, actor, customer, modelSn,
      eventSummary, primaryEmail, ccList.join(', '), driveUrl || '-'
    ]);

    // Send email with PDF attachment to K.Wanwipha + CC entire Service Department + service@hoshizaki.co.th
    let emailSent = false;
    try {
      const subject = `[HOSHIZAKI Service Alert] ${docType} — ${docId} | ${customer} (${modelSn})`;
      const body = [
        `เรียน คุณวรรณวิภา (K.Wanwipha Nakamrod) และทีมงานแผนก Service ทุกท่าน,`,
        ``,
        `ระบบ HOSHIZAKI Enterprise Omni Suite ขอแจ้งเตือนความเคลื่อนไหวเอกสารงานบริการ:`,
        `• ประเภทเอกสาร: ${docType}`,
        `• เลขที่เอกสาร: ${docId}`,
        `• ผู้จัดทำ / ผู้ปฏิบัติงาน: ${actor}`,
        `• ลูกค้า / หน้างาน: ${customer}`,
        `• รุ่นเครื่อง / S/N: ${modelSn}`,
        `• รายละเอียด: ${eventSummary}`,
        driveUrl ? `• ลิงก์ไฟล์ PDF ใน Google Drive: ${driveUrl}` : '',
        ``,
        `ระบบได้แนบไฟล์ PDF เอกสารฉบับนี้มาพร้อมอีเมลเพื่อตรวจสอบและจัดเก็บเรียบร้อยแล้วครับ`,
        `Hoshizaki (Thailand) Limited. (Head Office) — Soi Vibhavadi Rangsit 64`
      ].filter(Boolean).join('\n');

      MailApp.sendEmail({
        to: primaryEmail,
        cc: ccList.join(','),
        subject: subject,
        body: body,
        attachments: [pdfBlob]
      });
      emailSent = true;
    } catch (e) {}

    // Also push instant alert to LINE OA / Telegram
    const botMsg = `📩 [${docType}] ${docId}\n• โดย: ${actor}\n• ลูกค้า: ${customer} (${modelSn})\n• ${eventSummary}\n• ส่งเมล+PDF เข้า ${primaryEmail} (CC แผนก Service) ${emailSent ? 'สำเร็จ' : 'บันทึกคิวแล้ว'}`;
    pushInternalAlertAllChannels_(cfg, botMsg, false, null);

    return ContentService.createTextOutput(JSON.stringify({
      status: 'OK',
      version: APP_VERSION,
      docId: docId,
      emailSent: emailSent,
      driveUrl: driveUrl
    })).setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'GET_AUDIT_TRAIL') {
    const sh = ss.getSheetByName('Service_Audit_Trail');
    if (!sh || sh.getLastRow() <= 1) {
      return ContentService.createTextOutput(JSON.stringify({ status: 'OK', logs: [] }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    const rows = sh.getDataRange().getValues();
    const logs = [];
    for (let i = rows.length - 1; i >= Math.max(1, rows.length - 50); i--) {
      logs.push({
        timestamp: String(rows[i][0] || '-'),
        docType: String(rows[i][1] || '-'),
        docId: String(rows[i][2] || '-'),
        actor: String(rows[i][3] || '-'),
        customer: `${rows[i][4] || '-'} (${rows[i][5] || '-'})`,
        summary: String(rows[i][6] || '-')
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION, logs: logs }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === 'SYNC_VAN_STOCK') {
    const list = Array.isArray(payload.vanStock) ? payload.vanStock : [];
    const sh = getOrCreateSheetWithHeader_(ss, 'Tech_Van_Stock_Ledger', [
      'Item_ID', 'Technician', 'Part_Code', 'Part_Name', 'Qty_On_Van', 'Min_Qty', 'Updated_At'
    ]);
    if (sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, 7).clearContent();
    }
    const nowStr = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
    const rows = list.map((v, i) => [
      v.id || ('VS-' + (i + 1)), v.techName || '-', v.partCode || '-',
      v.partName || '-', Number(v.qty || 0), Number(v.minQty || 1), nowStr
    ]);
    if (rows.length > 0) {
      sh.getRange(2, 1, rows.length, 7).setValues(rows);
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION, count: rows.length }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput(JSON.stringify({ status: 'OK', version: APP_VERSION, receivedAction: action }))
    .setMimeType(ContentService.MimeType.JSON);
}

function handleTechChatCheckInCommand_(ss, cleanText, actorLabel) {
  const m = cleanText.match(/^(enroute|checkin|check-in|checkout|check-out)\s+((?:dsp|urg)-[a-z0-9\-]+)$/i);
  if (!m) return null;
  const cmd = m[1].toUpperCase().replace('-', '');
  const dspId = m[2].toUpperCase();
  const nowStr = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');

  const sh = getOrCreateSheetWithHeader_(ss, 'Dispatch_Queue_Live', [
    'Dispatch_ID', 'Ref_QT', 'Serial_Number', 'Model', 'Customer_Name', 'Location',
    'Region', 'Technician', 'Schedule_Date', 'Schedule_Time', 'Is_Urgent',
    'Work_Progress', 'Check_In_Time', 'Check_Out_Time', 'Parts_Summary', 'Parts_Delivery_Status', 'Queue_Status'
  ]);
  const rows = sh.getDataRange().getValues();
  let targetRow = -1;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toUpperCase() === dspId) {
      targetRow = i + 1;
      break;
    }
  }

  const statusLabel = cmd === 'ENROUTE' ? 'EN_ROUTE' : (cmd === 'CHECKIN' ? 'ON_SITE_WORKING' : 'COMPLETED');
  if (targetRow === -1) {
    sh.appendRow([
      dspId, '-', '-', '-', '-', '-', 'BKK', actorLabel,
      nowStr.slice(0, 10), '-', 'NORMAL', statusLabel,
      cmd === 'CHECKIN' ? nowStr : '-',
      cmd === 'CHECKOUT' ? nowStr : '-',
      '-', '-', 'CONFIRMED_READY'
    ]);
  } else {
    sh.getRange(targetRow, 12).setValue(statusLabel);
    if (cmd === 'CHECKIN') sh.getRange(targetRow, 13).setValue(nowStr);
    if (cmd === 'CHECKOUT') sh.getRange(targetRow, 14).setValue(nowStr);
  }

  const icon = cmd === 'ENROUTE' ? '🚗' : (cmd === 'CHECKIN' ? '📍' : '🏁');
  return `${icon} บันทึกสถานะ [${statusLabel}] สำหรับคิวงาน ${dspId} เรียบร้อยครับ
• ผู้แจ้ง: ${actorLabel}
• เวลาบันทึก (Auto Time-Stamp): ${nowStr}`;
}

function buildServicePdfAttachment_(docType, docId, rec, ho) {
  const isQt = docType.indexOf('QUOTATION') !== -1;
  const rowsHtml = isQt
    ? (rec.items || []).map((it, i) => `<tr><td style="border:1px solid #333;padding:4px;text-align:center;">${i + 1}</td><td style="border:1px solid #333;padding:4px;">${it.code || ''}</td><td style="border:1px solid #333;padding:4px;">${it.desc || ''}</td><td style="border:1px solid #333;padding:4px;text-align:right;">${Number(it.unitPrice || 0).toFixed(2)}</td><td style="border:1px solid #333;padding:4px;text-align:center;">${it.qty || 1}</td></tr>`).join('')
    : (rec.parts || []).map((p, i) => `<tr><td style="border:1px solid #333;padding:4px;text-align:center;">${i + 1}</td><td style="border:1px solid #333;padding:4px;">${p.code || ''}</td><td style="border:1px solid #333;padding:4px;">${p.name || ''} (No-Price)</td><td style="border:1px solid #333;padding:4px;text-align:center;">${p.qty || 1}</td></tr>`).join('');

  const html = `
    <html><body style="font-family:Tahoma,sans-serif;font-size:11px;color:#0f172a;padding:18px;">
      <div style="text-align:center;border-bottom:2px solid #1B365D;padding-bottom:8px;margin-bottom:10px;">
        <h2 style="margin:0;color:#1B365D;">${ho.companyEn}</h2>
        <div>${ho.addressLine1} ${ho.addressLine2} | ${ho.taxId}</div>
        <h3 style="margin:6px 0 0;color:#0F6CBD;">${isQt ? 'OFFICIAL QUOTATION (AUDIT COPY)' : 'FIELD SERVICE JOB REPORT (AUDIT COPY)'} — ${docId}</h3>
      </div>
      <p><strong>Customer:</strong> ${rec.customerName || '-'} | <strong>Model / S/N:</strong> ${rec.model || '-'} / ${rec.serialNumber || '-'}</p>
      <p><strong>Issued / Tech By:</strong> ${rec.issueByName || rec.technician || '-'} | <strong>Status:</strong> ${rec.status || rec.resultStatus || '-'}</p>
      ${rec.sentToTarget ? `<p style="color:#15803d;font-weight:bold;">Sent To: ${rec.sentToTarget} (${rec.sentAt || ''})</p>` : ''}
      ${!isQt ? `<p><strong>Symptom:</strong> ${rec.symptom || '-'}<br/><strong>Cause:</strong> ${rec.detectedCause || '-'}<br/><strong>Action:</strong> ${rec.actionTaken || '-'}</p>` : ''}
      <table style="width:100%;border-collapse:collapse;margin-top:8px;">
        <thead><tr style="background:#f1f5f9;">
          <th style="border:1px solid #333;padding:5px;">#</th>
          <th style="border:1px solid #333;padding:5px;">Code</th>
          <th style="border:1px solid #333;padding:5px;">Description</th>
          ${isQt ? '<th style="border:1px solid #333;padding:5px;">Unit Price</th>' : ''}
          <th style="border:1px solid #333;padding:5px;">Qty</th>
        </tr></thead>
        <tbody>${rowsHtml || '<tr><td colspan="5" style="border:1px solid #333;padding:5px;text-align:center;">-</td></tr>'}</tbody>
      </table>
      ${isQt && rec.totals ? `<p style="text-align:right;font-weight:bold;margin-top:8px;">SUB TOTAL: ${Number(rec.totals.netSum || 0).toFixed(2)} THB | VAT 7%: ${Number(rec.totals.vat || 0).toFixed(2)} THB | GRAND TOTAL: ${Number(rec.totals.grand || 0).toFixed(2)} THB</p>` : ''}
    </body></html>
  `;
  return Utilities.newBlob(html, 'text/html', `${docId}.html`).getAs('application/pdf').setName(`${docId}.pdf`);
}

function getOrCreateSheetWithHeader_(ss, sheetName, headers) {
  let sh = ss.getSheetByName(sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#1B365D').setFontColor('#FFFFFF');
  }
  return sh;
}

function upsertRowByKey_(sh, keyColIndex, keyValue, rowValues) {
  const keyStr = String(keyValue || '').trim();
  if (!keyStr) {
    sh.appendRow(rowValues);
    return;
  }
  const data = sh.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][keyColIndex - 1] || '').trim() === keyStr) {
      sh.getRange(i + 1, 1, 1, rowValues.length).setValues([rowValues]);
      return;
    }
  }
  sh.appendRow(rowValues);
}

// ----------------------------------------------------------------------------
// 6. SCHEDULED TRIGGERS (ZERO-QUOTA TELEGRAM ROUTING + LINE FALLBACK)
// ----------------------------------------------------------------------------
function checkDealerSlaWatchdog() {
  const cfg = getConfig_();
  if (!cfg.spreadsheetId) return;
  const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
  const sh = ss.getSheetByName('Admin_Pending_Verify');
  if (!sh) return;

  const rows = sh.getDataRange().getValues();
  const now = Date.now();
  const overdue = [];
  for (let i = 1; i < rows.length; i++) {
    const status = String(rows[i][7] || '').toUpperCase();
    const created = rows[i][1] instanceof Date ? rows[i][1].getTime() : Date.parse(rows[i][1]);
    if (status === 'PENDING' && created && (now - created) > 4 * 60 * 60 * 1000) {
      overdue.push(`• ${rows[i][0]} (${rows[i][5]}): ${rows[i][6]}`);
    }
  }
  if (overdue.length > 0) {
    const text = `⏳ แจ้งเตือนเคสรอตรวจสอบเกินกำหนด SLA (${overdue.length} รายการ):\n${overdue.slice(0, 10).join('\n')}`;
    pushInternalAlertAllChannels_(cfg, text, false, null);
  }
}

function runDealerDispatchFollowUpTrigger() {
  const cfg = getConfig_();
  if (!cfg.spreadsheetId) return;
  const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
  const sh = ss.getSheetByName('Service_Jobs_Log');
  if (!sh) return;

  const rows = sh.getDataRange().getValues();
  const pendingFollowUps = [];
  for (let i = 1; i < rows.length; i++) {
    const status = String(rows[i][8] || '').toUpperCase();
    const sent = String(rows[i][9] || '').toUpperCase();
    if ((status === 'DISPATCHED' || status === 'PENDING_DEALER') && sent !== 'YES') {
      pendingFollowUps.push(`• ${rows[i][0]} | S/N: ${rows[i][2]} (${rows[i][3]}) — ดีลเลอร์: ${rows[i][4]}`);
      sh.getRange(i + 1, 10).setValue('YES');
    }
  }
  if (pendingFollowUps.length > 0) {
    const text = `📋 แจ้งเตือนติดตามงานส่งต่อดีลเลอร์ (${pendingFollowUps.length} รายการ):\n${pendingFollowUps.slice(0, 15).join('\n')}`;
    pushInternalAlertAllChannels_(cfg, text, false, null);
  }
}

function checkUpcomingScheduleLineReminders() {
  const cfg = getConfig_();
  if (!cfg.spreadsheetId) return;
  const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
  const sh = ss.getSheetByName('Service_Jobs_Log');
  if (!sh) return;

  const rows = sh.getDataRange().getValues();
  const tomorrowStr = Utilities.formatDate(new Date(Date.now() + 24 * 60 * 60 * 1000), 'Asia/Bangkok', 'yyyy-MM-dd');
  const reminders = [];

  for (let i = 1; i < rows.length; i++) {
    const sched = rows[i][7];
    const schedStr = sched instanceof Date ? Utilities.formatDate(sched, 'Asia/Bangkok', 'yyyy-MM-dd') : String(sched || '').slice(0, 10);
    const sent = String(rows[i][10] || '').toUpperCase();
    if (schedStr === tomorrowStr && sent !== 'YES') {
      reminders.push(`• ${rows[i][0]} | ลูกค้า: ${rows[i][5]} | รุ่น: ${rows[i][3]} (ช่าง: ${rows[i][6] || 'รอระบุ'})`);
      sh.getRange(i + 1, 11).setValue('YES');
    }
  }
  if (reminders.length > 0) {
    const text = `⏰ แจ้งเตือนคิวเข้าบริการวันพรุ่งนี้ (${tomorrowStr}):\n${reminders.slice(0, 15).join('\n')}`;
    pushInternalAlertAllChannels_(cfg, text, false, null);
  }
}

function runWeeklyWarrantyRenewalCheck() {
  const cfg = getConfig_();
  if (!cfg.spreadsheetId) return;
  const ss = SpreadsheetApp.openById(cfg.spreadsheetId);
  const sh = ss.getSheetByName('Serial_Dealer_Master');
  if (!sh) return;

  const rows = sh.getDataRange().getValues();
  const today = new Date();
  const in60Days = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
  const expiring = [];

  for (let i = 1; i < rows.length; i++) {
    const endVal = rows[i][8];
    if (endVal instanceof Date && endVal >= today && endVal <= in60Days) {
      const endStr = Utilities.formatDate(endVal, 'Asia/Bangkok', 'dd/MM/yyyy');
      expiring.push(`• S/N: ${rows[i][0]} (${rows[i][1]}) — ลูกค้า: ${rows[i][3]} | หมดประกัน: ${endStr}`);
    }
  }

  if (expiring.length > 0) {
    const text = `📅 แจ้งเตือนเครื่องใกล้หมดประกันภายใน 60 วัน (${expiring.length} เครื่อง):\n${expiring.slice(0, 15).join('\n')}`;
    pushInternalAlertAllChannels_(cfg, text, true, null);
  }
}

// ----------------------------------------------------------------------------
// 7. TELEGRAM BOT WEBHOOK, SUPERGROUP TOPICS & 1-TAP INLINE BRIDGE (?bot=telegram)
// ----------------------------------------------------------------------------
function setupTelegramWebhook() {
  const cfg = getConfig_();
  if (!cfg.telegramBotToken) {
    return { status: 'ERROR', message: 'กรุณาเพิ่ม TELEGRAM_BOT_TOKEN ใน Script Properties ก่อนกดตั้งค่า Webhook' };
  }
  const webAppUrl = ScriptApp.getService().getUrl();
  if (!webAppUrl) {
    return { status: 'ERROR', message: 'ไม่พบ Web App URL กรุณา Deploy เป็น Web App ก่อนครับ' };
  }
  const webhookUrl = webAppUrl + '?bot=telegram';
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + cfg.telegramBotToken + '/setWebhook', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ url: webhookUrl, allowed_updates: ['message', 'callback_query'] }),
    muteHttpExceptions: true
  });
  return {
    status: 'OK',
    version: APP_VERSION,
    webhookUrl: webhookUrl,
    telegramResponse: JSON.parse(res.getContentText() || '{}')
  };
}

function handleTelegramWebhook_(payload) {
  const cfg = getConfig_();
  if (!cfg.telegramBotToken) {
    return ContentService.createTextOutput('NO_TG_TOKEN').setMimeType(ContentService.MimeType.TEXT);
  }

  if (typeof payload.update_id === 'number') {
    const cache = CacheService.getScriptCache();
    const key = 'tg_upd_' + payload.update_id;
    if (cache.get(key)) return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
    cache.put(key, '1', 300);
  }

  const ss = cfg.spreadsheetId ? SpreadsheetApp.openById(cfg.spreadsheetId) : null;
  if (ss) ensureSheets_(ss);

  // Handle 1-Tap Inline Button Callback (tg_done:TK-... or tg_prog:TK-...)
  if (payload.callback_query) {
    handleTelegramCallback_(payload.callback_query, cfg, ss);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const msg = payload.message || payload.edited_message;
  if (!msg || !msg.text) {
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const chatId = String(msg.chat.id);
  const threadId = msg.message_thread_id || null;
  const senderName = (msg.from && (msg.from.first_name || msg.from.username)) ? (msg.from.first_name || msg.from.username) : 'Admin';
  const rawText = String(msg.text || '').trim();
  const cleanText = rawText.replace(/^\/(start|help)\s*/i, '').replace(/^@hth\s*/i, '').trim();

  if (/^(chatid|groupid|id)$/i.test(cleanText)) {
    const topicLine = threadId ? `\n• Topic Thread ID: ${threadId}\n(นำค่านี้ไปใส่ใน TELEGRAM_SERVICE_TOPIC_ID หรือ TELEGRAM_SALES_TOPIC_ID)` : '';
    sendTelegramMessage_(cfg.telegramBotToken, chatId, `🆔 ข้อมูลห้อง Telegram ปัจจุบัน:\n• Chat ID: ${chatId}${topicLine}\n\nนำ Chat ID ไปใส่ใน Script Properties (TELEGRAM_SERVICE_CHAT_ID หรือ TELEGRAM_SALES_CHAT_ID) เพื่อรับแจ้งเตือนฟรีไม่จำกัดได้เลยครับ`, threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  if (/^selftest$/i.test(cleanText)) {
    const lineToks = `${cfg.customerBotToken ? 'OK' : 'MISSING'} / ${cfg.demoBotToken ? 'OK' : 'MISSING'} / ${cfg.internalBotToken ? 'OK' : 'MISSING'}`;
    const hoursStatus = isOutOfBusinessHours_(cfg) ? 'OUT-OF-HOURS / HOLIDAY' : 'OPEN (ในเวลาทำการ)';
    const txt = `✅ HOSHIZAKI Hybrid Omni Suite (Telegram + LINE)\n• Version: ${APP_VERSION}\n• Active Channel: Telegram Internal (?bot=telegram)\n• Chat ID: ${chatId}${threadId ? ' (Topic #' + threadId + ')' : ''}\n• Alert Routing Mode: ${cfg.telegramAlertMode} (Zero LINE Push Cost)\n• Business Hours: ${hoursStatus}\n• LINE Tokens (Cust/Demo/Svc): ${lineToks}\n• Strict No-Price Policy: ENFORCED`;
    sendTelegramMessage_(cfg.telegramBotToken, chatId, txt, threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  if (!rawText || /^\/(start|help)$/i.test(rawText) || /^(เมนู|menu|help)$/i.test(cleanText)) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, `❄️ HOSHIZAKI Internal Assistant (Telegram)\nพิมพ์คำสั่งได้ทันทีโดยไม่ต้องใส่ @hth:\n• พิมพ์เลข S/N (เช่น R01962A, L01245G) — ดูประวัติ 14 คอลัมน์เต็ม + Hold/Damage\n• พิมพ์ PO <เลขที่ PO> — เช็กสถานะเรือเข้าทุกล็อตย่อย\n• พิมพ์ SPEC <รุ่น> / MANUAL <รุ่น> / SITE <รุ่น> / STOCK <รุ่น>\n• พิมพ์ PART <รหัส/ชื่อ> หรือ PMP / PCB / VAL / FAN\n• พิมพ์ DONE TK-... <หมายเหตุ> — ปิดเคสและส่งคำตอบกลับไปที่ห้อง LINE ดีลเลอร์อัตโนมัติ\n• พิมพ์ CHATID — ดูรหัสห้องและรหัส Topic`, threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  if (!ss) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, '⚠️ ยังไม่ได้ตั้งค่า SPREADSHEET_ID ใน Script Properties ครับ', threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  if (/(ราคา|เท่าไหร่|เท่าไร|กี่บาท|ขอใบเสนอราคา|price|cost|quote|quotation)/i.test(cleanText)) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, buildNoPricePolicyMessage_(cfg).text, threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  // Technician Quick Field Check-In / Check-Out Command (ENROUTE / CHECKIN / CHECKOUT DSP-...)
  const techCheckReply = handleTechChatCheckInCommand_(ss, cleanText, senderName + ' (Telegram)');
  if (techCheckReply) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, techCheckReply, threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  // Admin close ticket from Telegram -> updates Sheet + pushes reply back to original LINE user/group!
  const closeMatch = cleanText.match(/^(done|update|close)\s+(tk-[a-z0-9\-]+)(?:\s+([\s\S]+))?$/i);
  if (closeMatch) {
    const newStatus = (closeMatch[1].toUpperCase() === 'UPDATE') ? 'IN_PROGRESS' : 'RESOLVED';
    const tkId = closeMatch[2].toUpperCase();
    const note = (closeMatch[3] || `ดำเนินการเรียบร้อยโดย ${senderName} (Telegram)`).trim();
    const res = resolveTicketById_(ss, cfg, tkId, newStatus, note);
    const replyTxt = res.status === 'OK'
      ? `✅ อัปเดตเคส ${tkId} เป็น [${newStatus}] และส่งผลกลับไปยังห้อง LINE ต้นทางเรียบร้อยครับ\n• บันทึก: ${note}`
      : `⚠️ ${res.message}`;
    sendTelegramMessage_(cfg.telegramBotToken, chatId, replyTxt, threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const snMatch = cleanText.match(/^(?:sn[\s:\-]*)?([a-z]\d{5}[a-z0-9]{1,3}|\d{12,15})$/i);
  if (snMatch) {
    const outText = buildInternalSerialLookupText_(ss, snMatch[1].toUpperCase());
    sendTelegramMessage_(cfg.telegramBotToken, chatId, outText, threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const poMatch = cleanText.match(/^po[\s#:\-]*([a-z0-9\-\/]+)$/i);
  if (poMatch) {
    const outText = buildPoLookupText_(ss, poMatch[1].toUpperCase());
    sendTelegramMessage_(cfg.telegramBotToken, chatId, outText, threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const specMatch = cleanText.match(/^(?:spec|สเปค|360)[\s:\-]+([a-z0-9\-]+)$/i);
  if (specMatch) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, buildSpecLookupText_(ss, specMatch[1].toUpperCase()), threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const manualMatch = cleanText.match(/^(?:manual|คู่มือ)[\s:\-]+([a-z0-9\-]+)$/i);
  if (manualMatch) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, buildManualLookupText_(ss, manualMatch[1].toUpperCase()), threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const siteMatch = cleanText.match(/^(?:site|ติดตั้ง)[\s:\-]+([a-z0-9\-]+)$/i);
  if (siteMatch) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, buildSiteCheckLookupText_(ss, siteMatch[1].toUpperCase()), threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const stockMatch = cleanText.match(/^(?:stock|สต็อก)[\s:\-]+([a-z0-9\-]+)$/i);
  if (stockMatch) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, buildStockLookupText_(ss, stockMatch[1].toUpperCase(), true), threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const partPrefixMatch = cleanText.match(/^(pmp|val|fan|cmp|pcb|sns|mtr|flt|drn|gsk|prt)(?:[\s:\-]+([a-z0-9\-\/]+))?$/i);
  if (partPrefixMatch) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, buildPartFinderText_(ss, partPrefixMatch[1].toUpperCase(), (partPrefixMatch[2] || '').toUpperCase()), threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  const partKeywordMatch = cleanText.match(/^(?:part|อะไหล่)[\s:\-]+([a-z0-9\-\/\s]+)$/i);
  if (partKeywordMatch) {
    sendTelegramMessage_(cfg.telegramBotToken, chatId, buildPartFinderText_(ss, '', partKeywordMatch[1].trim().toUpperCase()), threadId, null);
    return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
  }

  return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
}

function handleTelegramCallback_(cb, cfg, ss) {
  const data = String(cb.data || '');
  const cbId = cb.id;
  const senderName = (cb.from && (cb.from.first_name || cb.from.username)) ? (cb.from.first_name || cb.from.username) : 'Admin';
  const m = data.match(/^tg_(done|prog):(TK-[A-Z0-9\-]+)$/i);
  if (!m || !ss) {
    answerTelegramCallback_(cfg.telegramBotToken, cbId, 'รับทราบคำสั่ง');
    return;
  }
  const newStatus = m[1].toLowerCase() === 'done' ? 'RESOLVED' : 'IN_PROGRESS';
  const ticketId = m[2].toUpperCase();
  const note = newStatus === 'RESOLVED'
    ? `ตรวจสอบและดำเนินการเรียบร้อยแล้ว (ปิดงานผ่าน Telegram โดย ${senderName})`
    : `ทีมงานรับเรื่องกำลังดำเนินการตรวจสอบ (โดย ${senderName})`;

  const res = resolveTicketById_(ss, cfg, ticketId, newStatus, note);
  answerTelegramCallback_(cfg.telegramBotToken, cbId, res.status === 'OK' ? `อัปเดต ${ticketId} -> ${newStatus}` : res.message);

  if (res.status === 'OK' && cb.message && cb.message.chat) {
    const chatId = String(cb.message.chat.id);
    const msgId = cb.message.message_id;
    const origText = cb.message.text || '';
    const updatedText = `${origText}\n\n━━━━━━━━━━━━━━\n✅ สถานะล่าสุด: [${newStatus}] โดย ${senderName} (แจ้งกลับ LINE ต้นทางแล้ว)`;
    UrlFetchApp.fetch('https://api.telegram.org/bot' + cfg.telegramBotToken + '/editMessageText', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chatId, message_id: msgId, text: updatedText }),
      muteHttpExceptions: true
    });
  }
}

function sendTelegramMessage_(botToken, chatId, text, threadId, replyMarkup) {
  if (!botToken || !chatId) return;
  const body = { chat_id: chatId, text: text };
  if (threadId) body.message_thread_id = Number(threadId);
  if (replyMarkup) body.reply_markup = replyMarkup;
  UrlFetchApp.fetch('https://api.telegram.org/bot' + botToken + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });
}

function answerTelegramCallback_(botToken, callbackQueryId, text) {
  if (!botToken || !callbackQueryId) return;
  UrlFetchApp.fetch('https://api.telegram.org/bot' + botToken + '/answerCallbackQuery', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ callback_query_id: callbackQueryId, text: text, show_alert: false }),
    muteHttpExceptions: true
  });
}

// ----------------------------------------------------------------------------
// 8. LINE WEBHOOK HANDLER & DEDUPLICATION
// ----------------------------------------------------------------------------
function handleLineWebhook_(e, payload) {
  const channel = (e.parameter && e.parameter.bot) ? String(e.parameter.bot).toLowerCase() : 'customer';
  const events = payload.events || [];
  const cfg = getConfig_();
  const ss = cfg.spreadsheetId ? SpreadsheetApp.openById(cfg.spreadsheetId) : null;
  if (ss) ensureSheets_(ss);

  events.forEach(ev => {
    if (isDuplicateWebhookEvent_(ev)) return;
    processLineEvent_(ev, channel, cfg, ss);
  });

  return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
}

function isDuplicateWebhookEvent_(ev) {
  if (!ev || !ev.webhookEventId) return false;
  const cache = CacheService.getScriptCache();
  const key = 'wh_' + ev.webhookEventId;
  if (cache.get(key)) return true;
  cache.put(key, '1', 300);
  return false;
}

function isOutOfBusinessHours_(cfg) {
  if (cfg.holidayMode === 'ON') return true;
  if (cfg.holidayMode === 'OFF') return false;
  const now = new Date();
  const tzHour = Number(Utilities.formatDate(now, 'Asia/Bangkok', 'H'));
  const tzDay = Number(Utilities.formatDate(now, 'Asia/Bangkok', 'u'));
  if (tzDay === 6 || tzDay === 7) return true;
  return (tzHour < 8 || tzHour >= 17);
}

function generateTicketId_() {
  const stamp = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyMMdd-HHmmss');
  const rand = Math.floor(10 + Math.random() * 89);
  return `TK-${stamp}-${rand}`;
}

// ----------------------------------------------------------------------------
// 9. MAIN LINE EVENT ROUTER & GROUP OWNERSHIP GUARD
// ----------------------------------------------------------------------------
function processLineEvent_(ev, channel, cfg, ss) {
  if (!ev || ev.type !== 'message') return;
  const source = ev.source || {};
  const userId = source.userId || '';
  const groupId = source.groupId || source.roomId || '';
  const replyToken = ev.replyToken;
  const botToken = getBotTokenByChannel_(channel, cfg);
  if (!botToken) return;

  const isInternalGroup = Boolean(groupId && (groupId === cfg.serviceGroupId || groupId === cfg.salesGroupId));
  const isInternalChannel = (channel === 'internal' || isInternalGroup);

  if (ev.message && ev.message.type === 'image') {
    if (isInternalGroup || !ss) return;
    const tk = createAdminTicket_(ss, channel, userId, groupId, 'IMAGE_VERIFY', `Image ID: ${ev.message.id}`);
    replyLine_(replyToken, [buildTicketAckText_(tk, 'รูปภาพเอกสาร / ป้ายเครื่อง / อะไหล่')], botToken, cfg);
    pushAdminAlert_(cfg, tk, 'IMAGE_VERIFY', 'ลูกค้า/ดีลเลอร์ส่งรูปภาพเข้ามาในแชต กรุณาตรวจสอบใน LINE OA Manager', groupId, false);
    return;
  }

  if (!ev.message || ev.message.type !== 'text') return;
  const rawText = String(ev.message.text || '').trim();
  const cleanText = rawText.replace(/^@hth\s*/i, '').trim();

  if (/^groupid$/i.test(cleanText)) {
    const msg = groupId
      ? `🆔 Group ID ของห้องนี้คือ:\n${groupId}\n\nนำรหัสนี้ไปวางในแท็บ Group_Dealer_Registry เพื่อกำหนดสิทธิ์บริษัทที่ดูแลได้เลยครับ`
      : `ℹ️ ห้องนี้เป็นแชตส่วนตัว (1-on-1)\nUser ID: ${userId}`;
    replyLine_(replyToken, [{ type: 'text', text: msg }], botToken, cfg);
    return;
  }

  if (/^selftest$/i.test(cleanText)) {
    replyLine_(replyToken, [buildSelfTestMessage_(channel, cfg, groupId)], botToken, cfg);
    return;
  }

  if (!ss) {
    replyLine_(replyToken, [{ type: 'text', text: '⚠️ กรุณาตั้งค่า SPREADSHEET_ID ใน Script Properties เพื่อเชื่อมต่อฐานข้อมูล Google Sheet ครับ' }], botToken, cfg);
    return;
  }

  if (isInternalGroup) {
    const techLineReply = handleTechChatCheckInCommand_(ss, cleanText, 'Field Tech (LINE)');
    if (techLineReply) {
      replyLine_(replyToken, [{ type: 'text', text: techLineReply }], botToken, cfg);
      return;
    }
    const isAdminCloseCmd = /^(done|update|close)\s+tk-[a-z0-9\-]+/i.test(cleanText);
    const isInternalLookupCmd = /^(@hth|selftest|groupid|sn[\s:\-]*[a-z0-9]+|[a-z]\d{5}[a-z0-9]{1,2}|\d{12,15}|spec|สเปค|360|manual|คู่มือ|po[\s#:\-]*[a-z0-9\-\/]+|site|ติดตั้ง|stock|สต็อก|part|อะไหล่|pmp|val|fan|cmp|pcb|sns|mtr|flt|drn|gsk|prt)\b/i.test(rawText);
    if (!isAdminCloseCmd && !isInternalLookupCmd) return;
  }

  if (isInternalChannel && /^(done|update|close)\s+(tk-[a-z0-9\-]+)/i.test(cleanText)) {
    handleAdminTicketUpdate_(cleanText, replyToken, botToken, cfg, ss);
    return;
  }

  if (/(ราคา|เท่าไหร่|เท่าไร|กี่บาท|ขอใบเสนอราคา|price|cost|quote|quotation)/i.test(cleanText)) {
    replyLine_(replyToken, [buildNoPricePolicyMessage_(cfg)], botToken, cfg);
    return;
  }

  if (/^(เมนู|menu|help|ช่วยเหลือ|แจ้งซ่อม|เครื่องเสีย|อาการเสีย)$/i.test(cleanText)) {
    replyLine_(replyToken, [buildGuidedTriageMenu_()], botToken, cfg);
    return;
  }

  if (/^(triage_no_ice|น้ำแข็งไม่ออก|ไม่ทำน้ำแข็ง|น้ำแข็งบาง)$/i.test(cleanText)) {
    replyLine_(replyToken, [buildTriageGuide_('น้ำแข็งไม่ออก / น้ำแข็งบาง', [
      '1. ตรวจก๊อกน้ำเข้าและวาล์วน้ำว่าเปิดสุดและมีน้ำไหลปกติ',
      '2. ล้างแผ่นกรองฝุ่น (Air Filter) ด้านหน้า/ด้านข้างเครื่องด้วยน้ำสะอาด',
      '3. เว้นระยะห่างรอบเครื่องอย่างน้อย 15-20 ซม. เพื่อระบายความร้อน'
    ])], botToken, cfg);
    return;
  }

  if (/^(triage_drain|ท่อระบายน้ำตัน|น้ำล้น|น้ำรั่ว)$/i.test(cleanText)) {
    replyLine_(replyToken, [buildTriageGuide_('ท่อระบายน้ำตัน / น้ำล้นถาด', [
      '1. ตรวจสายยางน้ำทิ้งด้านหลังเครื่องว่าไม่พับงอหรือยกสูงเกินระดับถาด',
      '2. ตรวจเศษเมือกหรือตะกอนบริเวณปากท่อระบายน้ำทิ้งภายในถังเก็บ',
      '3. ปิดสวิตช์พักเครื่อง 5 นาทีแล้วเปิดใหม่เพื่อรีเซ็ตระดับน้ำ'
    ])], botToken, cfg);
    return;
  }

  if (/^(triage_error|ขึ้นโค้ด|error|ไฟกระพริบ|e1|e2|e3|e4)$/i.test(cleanText)) {
    replyLine_(replyToken, [buildTriageGuide_('หน้าจอขึ้น Error Code / ไฟแจ้งเตือน', [
      '1. จดรหัส Error ที่แสดงบนหน้าจอ (เช่น E1, E2, E3)',
      '2. ปิดเบรกเกอร์หลักของเครื่องไว้ 3 นาที แล้วเปิดใหม่อีกครั้ง',
      '3. หากโค้ดเดิมกลับมาภายใน 10 นาที กดปุ่มติดต่อทีมช่างด้านล่างพร้อมแจ้งรหัส S/N'
    ])], botToken, cfg);
    return;
  }

  if (/^(คุยกับเจ้าหน้าที่|ติดต่อช่าง|ติดต่อแอดมิน|escalate_service)$/i.test(cleanText)) {
    const tk = createAdminTicket_(ss, channel, userId, groupId, 'SERVICE_ESCALATION', cleanText);
    const outHoursNote = isOutOfBusinessHours_(cfg)
      ? '\n⏰ ขณะนี้อยู่นอกเวลาทำการ/วันหยุดบริษัท ระบบได้จัดคิวให้ทีมช่างติดต่อกลับทันทีในเวลาทำการถัดไปครับ'
      : '';
    replyLine_(replyToken, [{
      type: 'text',
      text: `🛠️ บันทึกคำขอติดต่อทีมช่างเรียบร้อยครับ\n• เลขอ้างอิง: ${tk}\n• สถานะ: ส่งเรื่องเข้ากลุ่มทีมบริการ HTH แล้ว${outHoursNote}\n\n💡 หากมีหมายเลข S/N หน้าเครื่อง สามารถพิมพ์ส่งตามมาได้เลยครับ`
    }], botToken, cfg);
    pushAdminAlert_(cfg, tk, 'SERVICE_ESCALATION', `ผู้ใช้งานขอติดต่อทีมช่าง: "${cleanText}"`, groupId, false);
    return;
  }

  const groupProfile = (!isInternalChannel && groupId) ? getGroupOwnershipProfile_(ss, groupId) : null;

  const snMatch = cleanText.match(/^(?:sn[\s:\-]*)?([a-z]\d{5}[a-z0-9]{1,3}|\d{12,15})$/i);
  if (snMatch) {
    handleSerialLookup_(snMatch[1].toUpperCase(), isInternalChannel, groupProfile, userId, groupId, channel, replyToken, botToken, cfg, ss);
    return;
  }

  const poMatch = cleanText.match(/^po[\s#:\-]*([a-z0-9\-\/]+)$/i);
  if (poMatch) {
    handlePoLookup_(poMatch[1].toUpperCase(), isInternalChannel, groupProfile, userId, groupId, channel, replyToken, botToken, cfg, ss);
    return;
  }

  const specMatch = cleanText.match(/^(?:spec|สเปค|360)[\s:\-]+([a-z0-9\-]+)$/i);
  if (specMatch) {
    replyLine_(replyToken, [{ type: 'text', text: buildSpecLookupText_(ss, specMatch[1].toUpperCase()) }], botToken, cfg);
    return;
  }

  const manualMatch = cleanText.match(/^(?:manual|คู่มือ)[\s:\-]+([a-z0-9\-]+)$/i);
  if (manualMatch) {
    replyLine_(replyToken, [{ type: 'text', text: buildManualLookupText_(ss, manualMatch[1].toUpperCase()) }], botToken, cfg);
    return;
  }

  const siteMatch = cleanText.match(/^(?:site|ติดตั้ง)[\s:\-]+([a-z0-9\-]+)$/i);
  if (siteMatch) {
    replyLine_(replyToken, [{ type: 'text', text: buildSiteCheckLookupText_(ss, siteMatch[1].toUpperCase()) }], botToken, cfg);
    return;
  }

  const stockMatch = cleanText.match(/^(?:stock|สต็อก)[\s:\-]+([a-z0-9\-]+)$/i);
  if (stockMatch) {
    replyLine_(replyToken, [{ type: 'text', text: buildStockLookupText_(ss, stockMatch[1].toUpperCase(), isInternalChannel) }], botToken, cfg);
    return;
  }

  const partPrefixMatch = cleanText.match(/^(pmp|val|fan|cmp|pcb|sns|mtr|flt|drn|gsk|prt)(?:[\s:\-]+([a-z0-9\-\/]+))?$/i);
  if (partPrefixMatch) {
    replyLine_(replyToken, [{ type: 'text', text: buildPartFinderText_(ss, partPrefixMatch[1].toUpperCase(), (partPrefixMatch[2] || '').toUpperCase()) }], botToken, cfg);
    return;
  }

  const partKeywordMatch = cleanText.match(/^(?:part|อะไหล่)[\s:\-]+([a-z0-9\-\/\s]+)$/i);
  if (partKeywordMatch) {
    replyLine_(replyToken, [{ type: 'text', text: buildPartFinderText_(ss, '', partKeywordMatch[1].trim().toUpperCase()) }], botToken, cfg);
    return;
  }

  if (!groupId) {
    replyLine_(replyToken, [{
      type: 'text',
      text: `สวัสดีครับ HOSHIZAKI Assistant พร้อมให้บริการครับ\nพิมพ์คำสั่งที่ต้องการได้เลย:\n• พิมพ์เลข S/N (เช่น 5197216080008)\n• พิมพ์ PO <เลขที่ PO>\n• พิมพ์ SPEC <รุ่น> หรือ MANUAL <รุ่น>\n• พิมพ์ SITE <รุ่น> หรือ STOCK <รุ่น>\n• พิมพ์ PART <รหัส/ชื่ออะไหล่> หรือ PMP / PCB\n• พิมพ์ เมนู เพื่อตรวจเช็กอาการเสียเบื้องต้น`
    }], botToken, cfg);
  }
}

// ----------------------------------------------------------------------------
// 10. SHARED LOOKUP BUILDERS (USED BY BOTH LINE OA & TELEGRAM BOT)
// ----------------------------------------------------------------------------
function getGroupOwnershipProfile_(ss, groupId) {
  const sh = ss.getSheetByName('Group_Dealer_Registry');
  if (!sh) return null;
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === groupId && String(rows[i][4] || 'TRUE').toUpperCase() !== 'FALSE') {
      const keywords = String(rows[i][2] || '').split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
      return {
        groupId: groupId,
        groupName: String(rows[i][1] || ''),
        allowedKeywords: keywords,
        roleTier: String(rows[i][3] || 'DEALER').toUpperCase()
      };
    }
  }
  return null;
}

function isOwnedByGroup_(groupProfile, dealerName, customerName) {
  if (!groupProfile || !groupProfile.allowedKeywords.length) return false;
  const hay = `${dealerName || ''} ${customerName || ''}`.toLowerCase();
  return groupProfile.allowedKeywords.some(kw => hay.includes(kw));
}

function findDamageInspectionNotes_(ss, serial) {
  const sh = ss.getSheetByName('Damage_Hold_Inspection');
  if (!sh) return [];
  const rows = sh.getDataRange().getValues();
  const notes = [];
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][1] || '').trim().toUpperCase() === serial) {
      notes.push(`[${rows[i][0]}] ${rows[i][2] || 'Hold/Inspection'}${rows[i][3] ? ' | Doc: ' + rows[i][3] : ''}`);
    }
  }
  return notes;
}

function buildInternalSerialLookupText_(ss, serial) {
  const sh = ss.getSheetByName('Serial_Dealer_Master');
  const data = sh.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim().toLowerCase());
  const idxSn = headers.indexOf('serial_number');
  const idxModel = headers.indexOf('model');
  const idxDealer = headers.indexOf('dealer_name');
  const idxCust = headers.indexOf('customer_name');
  const idxQt = headers.indexOf('qt_number');
  const idxPo = headers.indexOf('po_number');
  const idxEnd = headers.indexOf('warranty_end');
  const idxStatus = headers.indexOf('status');
  const idxSalesperson = headers.indexOf('salesperson');
  const idxBlanket = headers.indexOf('blanket_order');
  const idxFactoryPo = headers.indexOf('factory_po');
  const idxWhRemark = headers.indexOf('warehouse_remark');

  const matches = [];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][idxSn]).trim().toUpperCase() === serial) matches.push(data[i]);
  }
  if (!matches.length) return `🔍 ยังไม่พบหมายเลขเครื่อง S/N: ${serial} ในฐานข้อมูลหลัก (28,111 เครื่อง)`;

  const dmgNotes = findDamageInspectionNotes_(ss, serial);
  const dmgLine = dmgNotes.length ? `\n• ⚠️ บันทึกตรวจสภาพ/Hold: ${dmgNotes.join(' ; ')}` : '';
  const blocks = matches.slice(0, 4).map((found, idx) => {
    const warrantyEnd = found[idxEnd] instanceof Date
      ? Utilities.formatDate(found[idxEnd], 'Asia/Bangkok', 'dd/MM/yyyy')
      : (found[idxEnd] || '-');
    const spVal = (idxSalesperson >= 0 && found[idxSalesperson] && found[idxSalesperson] !== '-') ? found[idxSalesperson] : '-';
    const blkVal = (idxBlanket >= 0 && found[idxBlanket] && found[idxBlanket] !== '-') ? found[idxBlanket] : '-';
    const fpoVal = (idxFactoryPo >= 0 && found[idxFactoryPo] && found[idxFactoryPo] !== '-') ? found[idxFactoryPo] : '-';
    const whRmk = (idxWhRemark >= 0 && found[idxWhRemark] && found[idxWhRemark] !== '-') ? `\n• หมายเหตุคลัง: ${found[idxWhRemark]}` : '';
    const prefix = matches.length > 1 ? `[รายการที่ ${idx + 1}/${matches.length}]\n` : '';
    return `${prefix}• S/N: ${serial}\n• รุ่นเครื่อง: ${found[idxModel] || '-'}\n• ตัวแทนจำหน่าย: ${found[idxDealer] || '-'}\n• ลูกค้า/สถานที่: ${found[idxCust] || '-'}\n• พนักงานขาย (Sales): ${spVal}\n• เอกสารอ้างอิง: QT/DO ${found[idxQt] || '-'} | PO ${found[idxPo] || '-'} | Blanket ${blkVal} | Factory PO ${fpoVal}\n• สิ้นสุดรับประกัน: ${warrantyEnd} (${found[idxStatus] || 'Active'})${whRmk}`;
  });
  return `❄️ ข้อมูลเครื่อง HOSHIZAKI (Internal Full View)\n${blocks.join('\n---\n')}${dmgLine}`;
}

function handleSerialLookup_(serial, isInternalChannel, groupProfile, userId, groupId, channel, replyToken, botToken, cfg, ss) {
  if (serial === 'TOTAL') return;
  if (isInternalChannel) {
    const sh = ss.getSheetByName('Serial_Dealer_Master');
    const data = sh.getDataRange().getValues();
    let foundAny = false;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim().toUpperCase() === serial) { foundAny = true; break; }
    }
    if (!foundAny) {
      const tk = createAdminTicket_(ss, channel, userId, groupId, 'SN_NOT_FOUND', `S/N: ${serial}`);
      replyLine_(replyToken, [buildTicketAckText_(tk, `หมายเลขเครื่อง S/N: ${serial} (ยังไม่พบในฐานข้อมูลหลัก)`)], botToken, cfg);
      pushAdminAlert_(cfg, tk, 'SN_NOT_FOUND', `ไม่พบข้อมูล S/N: ${serial} กรุณาตรวจสอบประวัติเครื่อง`, groupId, false);
      return;
    }
    replyLine_(replyToken, [{ type: 'text', text: buildInternalSerialLookupText_(ss, serial) }], botToken, cfg);
    return;
  }

  const sh = ss.getSheetByName('Serial_Dealer_Master');
  const data = sh.getDataRange().getValues();
  const matches = [];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim().toUpperCase() === serial) matches.push(data[i]);
  }
  if (!matches.length) {
    const tk = createAdminTicket_(ss, channel, userId, groupId, 'SN_NOT_FOUND', `S/N: ${serial}`);
    replyLine_(replyToken, [buildTicketAckText_(tk, `หมายเลขเครื่อง S/N: ${serial} (ยังไม่พบในฐานข้อมูลหลัก)`)], botToken, cfg);
    pushAdminAlert_(cfg, tk, 'SN_NOT_FOUND', `ไม่พบข้อมูล S/N: ${serial} กรุณาตรวจสอบประวัติเครื่อง`, groupId, false);
    return;
  }

  let visibleMatches = matches;
  if (groupId) {
    visibleMatches = matches.filter(r => isOwnedByGroup_(groupProfile, r[2], r[3]));
    if (!visibleMatches.length) {
      const owners = matches.map(r => r[2] || '-').join(', ');
      const tk = createAdminTicket_(ss, channel, userId, groupId, 'SN_OWNERSHIP_MISMATCH', `S/N: ${serial} (Owner: ${owners})`);
      replyLine_(replyToken, [{
        type: 'text',
        text: `🔒 หมายเลขเครื่อง S/N: ${serial} อยู่นอกเหนือรายการที่ผูกสิทธิ์ไว้กับกลุ่มบริษัทของท่าน\n\nระบบได้ออกเลขอ้างอิง ${tk} และส่งเรื่องให้ทีมขาย/บริการ HTH ตรวจสอบและประสานงานให้เรียบร้อยครับ`
      }], botToken, cfg);
      pushAdminAlert_(cfg, tk, 'SN_OWNERSHIP_MISMATCH', `กลุ่มภายนอกสอบถาม S/N: ${serial} ซึ่งอยู่ภายใต้ดูแลของ "${owners}"`, groupId, false);
      return;
    }
  }

  const blocks = visibleMatches.slice(0, 4).map((found, idx) => {
    const warrantyEnd = found[8] instanceof Date
      ? Utilities.formatDate(found[8], 'Asia/Bangkok', 'dd/MM/yyyy')
      : (found[8] || '-');
    const prefix = visibleMatches.length > 1 ? `[รายการที่ ${idx + 1}/${visibleMatches.length}]\n` : '';
    return `${prefix}• S/N: ${serial}\n• รุ่นเครื่อง: ${found[1] || '-'}\n• ตัวแทนจำหน่ายผู้ดูแล: ${found[2] || '-'}\n• เอกสารอ้างอิง: PO ${found[6] || '-'}\n• สิ้นสุดรับประกัน: ${warrantyEnd} (${found[9] || 'Active'})`;
  });
  replyLine_(replyToken, [{ type: 'text', text: `❄️ ข้อมูลเครื่อง HOSHIZAKI\n${blocks.join('\n---\n')}` }], botToken, cfg);
}

function buildPoLookupText_(ss, poNum) {
  const sh = ss.getSheetByName('PO_Tracking_Master');
  const data = sh.getDataRange().getValues();
  const matches = [];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim().toUpperCase() === poNum) matches.push(data[i]);
  }
  if (!matches.length) return `🔍 ยังไม่พบใบสั่งซื้อ PO: ${poNum} ในระบบติดตาม GIT`;
  const company = matches[0][1] || '-';
  const lines = matches.slice(0, 12).map(r => {
    const eta = r[5] instanceof Date ? Utilities.formatDate(r[5], 'Asia/Bangkok', 'dd/MM/yyyy') : (r[5] || '-');
    return `• รุ่น ${r[2]} (${r[3]} เครื่อง) — สถานะ: ${r[6] || '-'} | ETA: ${eta}`;
  });
  return `📦 สถานะใบสั่งซื้อ PO: ${poNum} (พบ ${matches.length} รายการ)\n• ต้นทาง/บริษัท: ${company}\n${lines.join('\n')}`;
}

function handlePoLookup_(poNum, isInternalChannel, groupProfile, userId, groupId, channel, replyToken, botToken, cfg, ss) {
  const sh = ss.getSheetByName('PO_Tracking_Master');
  const data = sh.getDataRange().getValues();
  const matches = [];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim().toUpperCase() === poNum) matches.push(data[i]);
  }
  if (!matches.length) {
    const tk = createAdminTicket_(ss, channel, userId, groupId, 'PO_NOT_FOUND', `PO: ${poNum}`);
    replyLine_(replyToken, [buildTicketAckText_(tk, `ใบสั่งซื้อ PO: ${poNum} (ยังไม่พบข้อมูลในระบบติดตาม)`)], botToken, cfg);
    pushAdminAlert_(cfg, tk, 'PO_NOT_FOUND', `สอบถามสถานะ PO: ${poNum} กรุณาตรวจสอบกับฝ่ายขาย/ธุรการ`, groupId, true);
    return;
  }
  const company = matches[0][1] || '-';
  if (!isInternalChannel && groupId) {
    const owned = isOwnedByGroup_(groupProfile, company, company);
    if (!owned) {
      const tk = createAdminTicket_(ss, channel, userId, groupId, 'PO_OWNERSHIP_MISMATCH', `PO: ${poNum} (Company: ${company})`);
      replyLine_(replyToken, [{
        type: 'text',
        text: `🔒 เลขที่ PO: ${poNum} อยู่นอกเหนือรายการดูแลของกลุ่มบริษัทท่าน\n\nระบบได้ออกเลขอ้างอิง ${tk} และแจ้งฝ่ายขาย HTH ตรวจสอบให้เรียบร้อยครับ`
      }], botToken, cfg);
      pushAdminAlert_(cfg, tk, 'PO_OWNERSHIP_MISMATCH', `กลุ่มภายนอกสอบถาม PO: ${poNum} (ของบริษัท ${company})`, groupId, true);
      return;
    }
  }
  replyLine_(replyToken, [{ type: 'text', text: buildPoLookupText_(ss, poNum) }], botToken, cfg);
}

function buildSpecLookupText_(ss, model) {
  const row = findModelCatalogRow_(ss, model);
  if (!row) return `ℹ️ ยังไม่พบข้อมูลสเปกรุ่น ${model} ในแค็ตตาล็อกด่วน กรุณาติดต่อฝ่ายขายหรือพิมพ์ เมนู ครับ`;
  return `📐 ข้อมูลสเปก & จุดติดตั้งรุ่น ${row[0]}\n• ประเภท: ${row[1]}\n• ขนาด (กxลxส): ${row[2]}\n• ระบบไฟฟ้า: ${row[3]}\n• ท่อน้ำเข้า/น้ำทิ้ง: ${row[4]}\n• ข้อมูลเพิ่มเติม: ${row[5]}\n• ลิงก์ Drawing / 360°: ${row[6] || 'ติดต่อฝ่ายขายเพื่อรับไฟล์ CAD/PDF'}`;
}

function buildManualLookupText_(ss, model) {
  const row = findModelCatalogRow_(ss, model);
  const manualUrl = (row && row[7]) ? row[7] : '';
  if (!row || !manualUrl) {
    return `📘 คู่มือการใช้งาน & Care Guide รุ่น ${model}\n• คำแนะนำเบื้องต้น: ล้างฟิลเตอร์ดักฝุ่นทุก 2 สัปดาห์ และทำความสะอาดถังเก็บน้ำแข็งทุกเดือน\n• ไฟล์ PDF คู่มือฉบับเต็ม: กำลังอัปเดตลิงก์สำหรับรุ่นนี้ สามารถพิมพ์ คุยกับเจ้าหน้าที่ เพื่อขอรับไฟล์ PDF ได้ทันทีครับ`;
  }
  return `📘 คู่มือการใช้งาน & Care Guide รุ่น ${row[0]}\nดาวน์โหลด PDF คู่มือและการดูแลรักษาเบื้องต้นได้ที่:\n${manualUrl}`;
}

function buildSiteCheckLookupText_(ss, model) {
  const row = findModelCatalogRow_(ss, model);
  const power = row ? row[3] : '220V / 50Hz / 1Ph (ตรวจสอบตามเนมเพลต)';
  const water = row ? row[4] : 'ท่อน้ำดี 1/2" แรงดัน 0.5-5 Bar + ท่อน้ำทิ้งอิสระ';
  const dim = row ? row[2] : 'เผื่อระยะระบายอากาศด้านข้าง/หลังอย่างน้อย 15-20 ซม.';
  return `✅ เช็กลิสต์เตรียมหน้างานก่อนติดตั้ง (${model})\n1. พื้นที่และช่องทางขนย้าย: ${dim}\n2. จุดจ่ายไฟฟ้า & เบรกเกอร์: ${power}\n3. จุดน้ำดีและท่อน้ำทิ้ง: ${water}\n4. ระดับพื้น: พื้นเรียบได้ระดับ แข็งแรงรับน้ำหนักเครื่องพร้อมน้ำแข็งเต็มถังได้`;
}

function buildStockLookupText_(ss, model, isInternalChannel) {
  const row = findModelCatalogRow_(ss, model);
  if (!row) return `📦 สถานะความพร้อมส่งรุ่น ${model}: กรุณาสอบถามฝ่ายขาย HTH เพื่อเช็กโควตาคลังล่าสุดครับ`;
  const tier = row[8] || '🟡 Incoming (GIT)';
  const note = isInternalChannel ? `\n• บันทึกคลังภายใน: ${row[9] || '-'}` : '';
  return `📦 สถานะความพร้อมส่งรุ่น ${row[0]}\n• ระดับความพร้อม: ${tier}${note}\n*(หมายเหตุ: ระบบงดแจ้งตัวเลขสต็อกและราคาในห้องแชต)*`;
}

function buildPartFinderText_(ss, prefix, keywordOrCode) {
  const sh = ss.getSheetByName('Spare_Parts_Master');
  const rows = sh.getDataRange().getValues();
  const matches = [];
  for (let i = 1; i < rows.length; i++) {
    const pCode = String(rows[i][0] || '').trim().toUpperCase();
    const pPrefix = String(rows[i][1] || '').trim().toUpperCase();
    const pModel = String(rows[i][2] || '').trim().toUpperCase();
    const pName = String(rows[i][3] || '').trim().toUpperCase();
    const prefixOk = !prefix || (pPrefix === prefix || pName.includes(prefix));
    const kwOk = !keywordOrCode || (pCode.includes(keywordOrCode) || pModel.includes(keywordOrCode) || pName.includes(keywordOrCode));
    if (prefixOk && kwOk) {
      matches.push(`• [${rows[i][0]}] (${pPrefix}) ${rows[i][3]} — สถานะ: ${rows[i][5] || 'พร้อมเบิก'}`);
    }
  }
  const label = [prefix, keywordOrCode].filter(Boolean).join(' ');
  if (!matches.length) return `🔍 ยังไม่พบรายการอะไหล่ "${label}" กรุณาส่งรูปอะไหล่หรือพิมพ์ คุยกับเจ้าหน้าที่ เพื่อตรวจสอบ Part Number ครับ`;
  return `⚙️ รายการอะไหล่ (${label}) พบ ${matches.length} รายการ:\n${matches.slice(0, 10).join('\n')}`;
}

function resolveTicketById_(ss, cfg, ticketId, newStatus, adminNote) {
  const sh = ss.getSheetByName('Admin_Pending_Verify');
  const rows = sh.getDataRange().getValues();
  let targetRow = -1;
  let ticketRowData = null;

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim().toUpperCase() === ticketId) {
      targetRow = i + 1;
      ticketRowData = rows[i];
      break;
    }
  }
  if (targetRow === -1) {
    return { status: 'NOT_FOUND', message: `ไม่พบเลข Ticket ${ticketId} ในระบบ Admin_Pending_Verify` };
  }

  const nowStr = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
  sh.getRange(targetRow, 8, 1, 3).setValues([[newStatus, adminNote, nowStr]]);

  const origChannel = String(ticketRowData[2] || 'customer');
  const origUserId = String(ticketRowData[3] || '');
  const origGroupId = String(ticketRowData[4] || '');
  const destId = origGroupId || origUserId;
  const origToken = getBotTokenByChannel_(origChannel, cfg);

  if (destId && origToken) {
    pushLine_(destId, [{
      type: 'text',
      text: `🔔 อัปเดตผลการตรวจสอบจากทีมงาน HOSHIZAKI\n• เลขอ้างอิง: ${ticketId}\n• สถานะ: ${newStatus === 'RESOLVED' ? 'ดำเนินการเรียบร้อย' : 'กำลังดำเนินการ'}\n• รายละเอียด: ${adminNote}`
    }], origToken, cfg);
  }
  return { status: 'OK', ticketId: ticketId, newStatus: newStatus, adminNote: adminNote, resolvedAt: nowStr };
}

function handleAdminTicketUpdate_(cleanText, replyToken, botToken, cfg, ss) {
  const m = cleanText.match(/^(done|update|close)\s+(tk-[a-z0-9\-]+)(?:\s+([\s\S]+))?$/i);
  if (!m) return;
  const newStatus = (m[1].toUpperCase() === 'UPDATE') ? 'IN_PROGRESS' : 'RESOLVED';
  const ticketId = m[2].toUpperCase();
  const adminNote = (m[3] || 'ตรวจสอบและดำเนินการเรียบร้อยแล้ว').trim();
  const res = resolveTicketById_(ss, cfg, ticketId, newStatus, adminNote);
  if (res.status !== 'OK') {
    replyLine_(replyToken, [{ type: 'text', text: `⚠️ ${res.message}` }], botToken, cfg);
    return;
  }
  replyLine_(replyToken, [{
    type: 'text',
    text: `✅ อัปเดตเคส ${ticketId} เป็น [${newStatus}] เรียบร้อยครับ\n• บันทึกแอดมิน: ${adminNote}`
  }], botToken, cfg);
}

function findModelCatalogRow_(ss, model) {
  const sh = ss.getSheetByName('Model_Specs_Catalog');
  if (!sh) return null;
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim().toUpperCase() === model) return rows[i];
  }
  return null;
}

// ----------------------------------------------------------------------------
// 11. HYBRID ALERT DISPATCHER (TELEGRAM ZERO-QUOTA FIRST + LINE BRIDGE)
// ----------------------------------------------------------------------------
function createAdminTicket_(ss, channel, userId, groupId, category, queryText) {
  const sh = ss.getSheetByName('Admin_Pending_Verify');
  const tk = generateTicketId_();
  const nowStr = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
  sh.appendRow([tk, nowStr, channel, userId, groupId, category, queryText, 'PENDING', '', '']);
  return tk;
}

function buildTicketAckText_(tk, subject) {
  return {
    type: 'text',
    text: `📋 รับเรื่องตรวจสอบเรียบร้อยครับ\n• รายการ: ${subject}\n• เลขอ้างอิง: ${tk}\n• สถานะ: ส่งเรื่องให้ทีมงาน HOSHIZAKI ตรวจสอบแล้ว และจะแจ้งผลกลับในช่องทางนี้ครับ`
  };
}

function pushAdminAlert_(cfg, tk, category, detail, sourceGroupId, isSales) {
  const msg = `🚨 แจ้งเตือนเคสตรวจสอบใหม่ (${category})\n• Ticket: ${tk}\n• รายละเอียด: ${detail}\n• ต้นทาง: ${sourceGroupId || 'แชตส่วนตัว 1-on-1'}\n\n💡 กดปุ่มด้านล่างหรือพิมพ์:\nDONE ${tk} <ระบุผลการตรวจสอบ>`;
  const inlineKeyboard = {
    inline_keyboard: [[
      { text: '✅ ปิดเคสและตอบกลับ LINE', callback_data: `tg_done:${tk}` },
      { text: '🔄 กำลังตรวจสอบ', callback_data: `tg_prog:${tk}` }
    ]]
  };
  pushInternalAlertAllChannels_(cfg, msg, isSales, inlineKeyboard);
}

function pushInternalAlertAllChannels_(cfg, text, isSales, tgInlineKeyboard) {
  const mode = cfg.telegramAlertMode || 'TELEGRAM_FIRST';
  const tgChat = isSales ? (cfg.telegramSalesChatId || cfg.telegramServiceChatId) : (cfg.telegramServiceChatId || cfg.telegramSalesChatId);
  const tgTopic = isSales ? (cfg.telegramSalesTopicId || cfg.telegramServiceTopicId) : (cfg.telegramServiceTopicId || cfg.telegramSalesTopicId);
  const hasTg = Boolean(cfg.telegramBotToken && tgChat);

  if (hasTg && mode !== 'LINE_ONLY') {
    sendTelegramMessage_(cfg.telegramBotToken, tgChat, text, tgTopic, tgInlineKeyboard);
  }

  // Only push to LINE internal group if DUAL mode, LINE_ONLY mode, or Telegram is not yet configured
  if (mode === 'DUAL' || mode === 'LINE_ONLY' || !hasTg) {
    const targetGroup = isSales ? (cfg.salesGroupId || cfg.serviceGroupId) : (cfg.serviceGroupId || cfg.salesGroupId);
    if (targetGroup && cfg.internalBotToken) {
      pushLine_(targetGroup, [{ type: 'text', text: text }], cfg.internalBotToken, cfg);
    }
  }
}

function buildSelfTestMessage_(channel, cfg, groupId) {
  const tokStatus = `${cfg.customerBotToken ? 'OK' : 'MISSING'} / ${cfg.demoBotToken ? 'OK' : 'MISSING'} / ${cfg.internalBotToken ? 'OK' : 'MISSING'}`;
  const tgStatus = cfg.telegramBotToken ? `READY (${cfg.telegramAlertMode})` : 'NOT_SET';
  const hoursStatus = isOutOfBusinessHours_(cfg) ? 'OUT-OF-HOURS / HOLIDAY' : 'OPEN (ในเวลาทำการ)';
  return {
    type: 'text',
    text: `✅ HOSHIZAKI Enterprise Omni Suite Status\n• Version: ${APP_VERSION}\n• Active Webhook Mode: ?bot=${channel}\n• Current Group ID: ${groupId || '1-on-1 Private Chat'}\n• Business Hours Status: ${hoursStatus}\n• LINE Tokens (Cust/Demo/Svc): ${tokStatus}\n• Telegram Hybrid Bridge: ${tgStatus}\n• Auto-Scan Importer (?page=import): READY (14-Col Full Metadata)\n• Strict No-Price Policy: ENFORCED`
  };
}

function buildNoPricePolicyMessage_(cfg) {
  const note = isOutOfBusinessHours_(cfg)
    ? '\n⏰ ขณะนี้อยู่นอกเวลาทำการ ทีมขายจะติดต่อกลับในเวลาทำการถัดไปครับ'
    : '';
  return {
    type: 'text',
    text: `ℹ️ เพื่อความถูกต้องของเงื่อนไขและโปรโมชันแต่ละโครงการ ระบบงดแจ้งตัวเลขราคาผ่านข้อความแชตครับ\n\nหากต้องการใบเสนอราคา กรุณาพิมพ์ "คุยกับเจ้าหน้าที่" พร้อมแจ้งรุ่นเครื่องและชื่อบริษัทได้เลยครับ${note}`
  };
}

function buildGuidedTriageMenu_() {
  return {
    type: 'text',
    text: `🛠️ ศูนย์ช่วยเหลือด่วน HOSHIZAKI (Guided Triage)\nพิมพ์หัวข้ออาการที่พบเพื่อดูวิธีแก้ไขเบื้องต้นใน 2 นาที:\n1. พิมพ์ "น้ำแข็งไม่ออก"\n2. พิมพ์ "ท่อระบายน้ำตัน"\n3. พิมพ์ "ขึ้นโค้ด E2"\n4. พิมพ์ "คุยกับเจ้าหน้าที่" (ส่งต่อทีมช่างทันที)`
  };
}

function buildTriageGuide_(title, steps) {
  return {
    type: 'text',
    text: `🩺 แนวทางตรวจเช็กเบื้องต้น: ${title}\n${steps.join('\n')}\n\nหากแก้ไขแล้วยังไม่หาย พิมพ์ "คุยกับเจ้าหน้าที่" พร้อมแจ้งเลข S/N เพื่อส่งเรื่องเข้ากลุ่มทีมช่างได้ทันทีครับ`
  };
}

function replyLine_(replyToken, messages, botToken, cfg) {
  if (!replyToken || !botToken) return;
  const res = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + botToken },
    payload: JSON.stringify({ replyToken: replyToken, messages: messages }),
    muteHttpExceptions: true
  });
  checkLineApiHealth_(res, cfg, 'REPLY');
}

function pushLine_(to, messages, botToken, cfg) {
  if (!to || !botToken) return;
  const res = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + botToken },
    payload: JSON.stringify({ to: to, messages: messages }),
    muteHttpExceptions: true
  });
  checkLineApiHealth_(res, cfg, 'PUSH');
}

function checkLineApiHealth_(res, cfg, mode) {
  const code = res.getResponseCode();
  if (code === 200) return;
  const body = res.getContentText();
  console.error(`LINE API ${mode} Error [${code}]: ${body}`);

  if ((code === 401 || code === 429) && cfg.adminAlertUserId && cfg.internalBotToken) {
    const cache = CacheService.getScriptCache();
    const alertKey = `line_err_${code}`;
    if (!cache.get(alertKey)) {
      cache.put(alertKey, '1', 3600);
      const alertText = `⚠️ แจ้งเตือนระบบ LINE API (${mode}) พบสถานะ Error ${code}\n${code === 429 ? 'โควตา Push Message รายเดือนอาจใกล้เต็มหรือเต็มแล้ว' : 'Channel Access Token อาจหมดอายุหรือไม่ถูกต้อง'}\nรายละเอียด: ${body}`;
      if (cfg.telegramBotToken && cfg.telegramServiceChatId) {
        sendTelegramMessage_(cfg.telegramBotToken, cfg.telegramServiceChatId, alertText, cfg.telegramServiceTopicId, null);
      }
      UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
        method: 'post',
        contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + cfg.internalBotToken },
        payload: JSON.stringify({
          to: cfg.adminAlertUserId,
          messages: [{ type: 'text', text: alertText }]
        }),
        muteHttpExceptions: true
      });
    }
  }
}
