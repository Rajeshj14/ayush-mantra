/**
 * Ayush Mantra – lead capture (Google Apps Script web app → Google Sheet)
 *
 * SETUP
 * 1. Open the Google Sheet → Extensions → Apps Script. Paste this whole file into Code.gs and Save.
 * 2. (Optional, for reading leads via doGet) Project Settings → Script properties → add
 *      API_KEY = <any long random text>
 * 3. Deploy → New deployment → type "Web app"
 *      Execute as:      Me
 *      Who has access:  Anyone
 *    Copy the Web app URL (ends in /exec).
 * 4. In the website's .env:  NEXT_PUBLIC_GAS_URL=<that /exec URL>   then restart / redeploy the site.
 * 5. After editing this script later: Deploy → Manage deployments → Edit → Version: "New version" → Deploy
 *    (the /exec URL stays the same).
 *
 * The website (app/api/submissions/route.ts) POSTs JSON like:
 *   Landing form: { sheet: "Leads",  formName: "Book Your Consultation", source, name, phone, concern, location, lang, pageUrl, timestamp }
 *   Review page:  { sheet: "Review", formName: "review-leads", source, name, phone, rating, callback, message, pageUrl, timestamp }
 * and treats the lead as saved ONLY if this script replies {"result":"success"}.
 * Each tab is created automatically (with its header row) on its first submission.
 */

// Tab name → columns, in order, and the JSON field that fills each column.
// Keep in sync with HEADERS in app/api/submissions/route.ts.
const SHEETS = {
  Leads: {
    formName: "Book Your Consultation",
    columns: [
      ["Timestamp", "timestamp"],
      ["Form Name", "formName"],
      ["Source", "source"],
      ["Name", "name"],
      ["Phone", "phone"],
      ["Concern", "concern"],
      ["Location", "location"],
      ["Language", "lang"],
      ["URL", "pageUrl"],
    ],
  },
  Review: {
    formName: "review-leads",
    columns: [
      ["Timestamp", "timestamp"],
      ["Form Name", "formName"],
      ["Source", "source"],
      ["Name", "name"],
      ["Phone", "phone"],
      ["Rating", "rating"],
      ["Callback", "callback"],
      ["Message", "message"],
      ["URL", "pageUrl"],
    ],
  },
};
const DEFAULT_SHEET = "Leads";

/** Only known tab names are accepted; anything else goes to the Leads tab. */
function tabName_(name) {
  return Object.prototype.hasOwnProperty.call(SHEETS, name) ? name : DEFAULT_SHEET;
}

/* ───────────────────────── POST: save a lead ───────────────────────── */

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // avoid two leads writing the same row at once

    if (!e || !e.postData || !e.postData.contents) {
      return json_({ result: "error", message: "Empty request body" });
    }

    const data = JSON.parse(e.postData.contents);

    // Basic validation so junk requests don't fill the sheet.
    const phone = String(data.phone || "").replace(/\D/g, "");
    if (!String(data.name || "").trim()) return json_({ result: "error", message: "Name is required" });
    if (!/^[6-9]\d{9}$/.test(phone)) return json_({ result: "error", message: "Invalid mobile number" });
    data.phone = phone;

    if (!data.timestamp) {
      data.timestamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "dd/MM/yyyy, hh:mm:ss a");
    }
    const tab = tabName_(data.sheet);
    if (!data.formName) data.formName = SHEETS[tab].formName;

    const sheet = getSheet_(tab);
    const row = SHEETS[tab].columns.map(function (c) {
      return safe_(data[c[1]]);
    });
    sheet.appendRow(row);
    const rowNumber = sheet.getLastRow();

    return json_({ result: "success", sheet: tab, row: rowNumber });
  } catch (err) {
    console.error(err);
    return json_({ result: "error", message: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignored) {}
  }
}

/* ───────────────────────── GET: health check / read leads ───────────────────────── */
/**
 *   <exec URL>                                       → {"result":"success","status":"ok","tabs":{"Leads":N,"Review":N}}
 *   <exec URL>?action=leads&key=API_KEY              → latest rows of the Leads tab (default 50, max 500 via &limit=)
 *   <exec URL>?action=leads&sheet=Review&key=API_KEY → latest rows of the Review tab
 *
 * Row data is only returned with the correct API_KEY (Script properties), never publicly.
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};

    if (params.action !== "leads") {
      const tabs = {};
      Object.keys(SHEETS).forEach(function (name) {
        const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
        tabs[name] = s ? Math.max(s.getLastRow() - 1, 0) : 0;
      });
      return json_({ result: "success", status: "ok", tabs: tabs });
    }

    const tab = tabName_(params.sheet);
    const HEADERS = SHEETS[tab].columns.map(function (c) { return c[0]; });
    const sheet = getSheet_(tab);
    const total = Math.max(sheet.getLastRow() - 1, 0);

    const apiKey = PropertiesService.getScriptProperties().getProperty("API_KEY");
    if (!apiKey || params.key !== apiKey) {
      return json_({ result: "error", message: "Unauthorized" });
    }

    const limit = Math.min(Math.max(parseInt(params.limit, 10) || 50, 1), 500);
    if (total === 0) return json_({ result: "success", sheet: tab, totalLeads: 0, leads: [] });

    const count = Math.min(limit, total);
    const startRow = sheet.getLastRow() - count + 1;
    const values = sheet.getRange(startRow, 1, count, HEADERS.length).getDisplayValues();
    const leads = values.reverse().map(function (r) {
      const o = {};
      HEADERS.forEach(function (h, i) {
        o[h] = r[i];
      });
      return o;
    });

    return json_({ result: "success", sheet: tab, totalLeads: total, leads: leads });
  } catch (err) {
    console.error(err);
    return json_({ result: "error", message: String(err && err.message ? err.message : err) });
  }
}

/* ───────────────────────── helpers ───────────────────────── */

/** Returns the named tab, creating it (with a styled header row) if needed. */
function getSheet_(name) {
  const tab = tabName_(name);
  const HEADERS = SHEETS[tab].columns.map(function (c) { return c[0]; });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(tab);
  if (!sheet) sheet = ss.insertSheet(tab);

  const width = HEADERS.length;
  const current = sheet.getLastRow() > 0 ? sheet.getRange(1, 1, 1, width).getValues()[0] : [];
  const needsHeader = HEADERS.some(function (h, i) {
    return current[i] !== h;
  });

  if (needsHeader) {
    sheet.getRange(1, 1, 1, width).setValues([HEADERS]).setFontWeight("bold").setBackground("#0B2D23").setFontColor("#F3EFDF");
    sheet.setFrozenRows(1);
    // Keep phone numbers as text (no scientific notation / lost digits).
    sheet.getRange(1, HEADERS.indexOf("Phone") + 1, sheet.getMaxRows(), 1).setNumberFormat("@");
  }
  return sheet;
}

/** Stops spreadsheet formula injection (values starting with = + - @). */
function safe_(value) {
  const s = value === undefined || value === null ? "" : String(value).trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
