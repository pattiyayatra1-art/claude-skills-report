/**
 * LINE Bot Hub: Google Classroom fetcher (standalone script in the UNIVERSITY account).
 * Writes to the `classroom` tab of the Sheet "LINE Bot Hub" (Script Property SHEET_ID).
 * Data contract: line-bot-agents/SCHEMA.md
 *
 * Entry points: setup(), fetchClassroom().
 * Needs the advanced service "Google Classroom API" (v1), declared in appsscript.json.
 */

var TZ_OFFSET_HOURS = 7; // Asia/Bangkok, no DST
var FETCH_EVERY_HOURS = 4; // Apps Script everyHours() accepts 1, 2, 4, 6, 8 or 12
var ANNOUNCEMENT_DAYS = 60;
var CLASSROOM_HEADER = ['item_key', 'kind', 'course_name', 'title', 'description', 'due_at', 'link',
  'submission_state', 'updated_at', 'fetched_at', 'status'];
var LOG_HEADER = ['at', 'level', 'component', 'message'];
var ADMIN_HINT = 'แอดมินมหาวิทยาลัยอาจปิด Classroom API / Apps Script สำหรับบัญชีนักศึกษา ' +
  '(ลองเปิด script.google.com ด้วยบัญชีมหาวิทยาลัยแล้วกดอนุญาตสิทธิ์อีกครั้ง ถ้ายังไม่ได้ต้องใช้วิธีเบราว์เซอร์แทน)';

/* ----------------------------------------------------------------- utils */

function toBkkIso_(date) {
  var d = date instanceof Date ? date : new Date(date);
  return new Date(d.getTime() + TZ_OFFSET_HOURS * 3600000).toISOString().slice(0, 19) + '+07:00';
}

function nowIso_() {
  return toBkkIso_(new Date());
}

function cellStr_(v) {
  if (v instanceof Date) return v.toISOString();
  if (v === null || v === undefined) return '';
  return String(v);
}

function truncate_(s, n) {
  s = String(s === undefined || s === null ? '' : s);
  return s.length > n ? s.slice(0, n) : s;
}

function errMsg_(err) {
  return err && err.message ? String(err.message) : String(err);
}

/**
 * Classroom dueDate {year, month, day} + dueTime {hours, minutes} (UTC, fields may be omitted when 0)
 * -> Bangkok ISO string, or '' when there is no due date.
 */
function dueAt_(dueDate, dueTime) {
  if (!dueDate || !dueDate.year || !dueDate.month || !dueDate.day) return '';
  var t = dueTime || {};
  var ms = Date.UTC(dueDate.year, dueDate.month - 1, dueDate.day, t.hours || 0, t.minutes || 0, t.seconds || 0);
  return toBkkIso_(new Date(ms));
}

/* ---------------------------------------------------------------- sheets */

var SS_CACHE_ = null;

function ss_() {
  if (SS_CACHE_) return SS_CACHE_;
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  // Installed with clasp: the id comes from the git-ignored Local.gs (see SetupPage.gs) and is kept as a property.
  if (!id && typeof SETUP_LOCAL !== 'undefined' && SETUP_LOCAL && SETUP_LOCAL.sheetId) {
    id = SETUP_LOCAL.sheetId;
    props.setProperty('SHEET_ID', id);
  }
  if (!id) throw new Error('Set Script Property SHEET_ID (the id of the Sheet "LINE Bot Hub")');
  SS_CACHE_ = SpreadsheetApp.openById(id);
  return SS_CACHE_;
}

function ensureRows_(sh, rowsNeeded) {
  var max = sh.getMaxRows();
  if (rowsNeeded > max) sh.insertRowsAfter(max, Math.max(rowsNeeded - max, 100));
}

function ensureTab_(name, header) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, header.length).setValues([header]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), header.length).setNumberFormat('@');
  }
  return sh;
}

function logRow(level, component, message) {
  var msg = truncate_(message, 1000);
  try { Logger.log('[' + level + '] ' + component + ': ' + msg); } catch (ignore) { /* no-op */ }
  try {
    var sh = ss_().getSheetByName('log');
    if (sh) {
      var at = sh.getLastRow() + 1;
      ensureRows_(sh, at);
      sh.getRange(at, 1, 1, 4).setValues([[nowIso_(), level, component, msg]]);
    }
  } catch (ignore2) { /* logging must never throw */ }
}

/* ------------------------------------------------------------- Classroom */

/** Calls fn(pageToken) until there is no nextPageToken; collects res[field]. */
function listAll_(fn, field, stopFn) {
  var out = [];
  var token;
  var guard = 0;
  do {
    var res = fn(token) || {};
    var items = res[field] || [];
    for (var i = 0; i < items.length; i++) {
      if (stopFn && stopFn(items[i])) return out;
      out.push(items[i]);
    }
    token = res.nextPageToken;
    guard++;
  } while (token && guard < 100);
  return out;
}

function isPolicyError_(err) {
  return /PERMISSION_DENIED|permission|disabled|not been used|has not enabled|admin|403|access_denied|not authorized|forbidden/i
    .test(errMsg_(err));
}

/** Builds rows for one course. */
function courseRows_(course, fetchedAt) {
  var rows = [];
  var cid = course.id;
  var cname = course.name || '';

  var states = {};
  listAll_(function (pt) {
    return Classroom.Courses.CourseWork.StudentSubmissions.list(cid, '-', { userId: 'me', pageToken: pt, pageSize: 100 });
  }, 'studentSubmissions').forEach(function (s) {
    if (s.courseWorkId) states[s.courseWorkId] = s.state || '';
  });

  listAll_(function (pt) {
    return Classroom.Courses.CourseWork.list(cid, { courseWorkStates: ['PUBLISHED'], pageToken: pt, pageSize: 100 });
  }, 'courseWork').forEach(function (w) {
    rows.push([
      cid + ':coursework:' + w.id,
      'coursework',
      cname,
      truncate_(w.title || '', 500),
      truncate_(w.description || '', 3000),
      dueAt_(w.dueDate, w.dueTime),
      w.alternateLink || '',
      states[w.id] || '',
      w.updateTime || '',
      fetchedAt,
      'new'
    ]);
  });

  var since = Date.now() - ANNOUNCEMENT_DAYS * 86400000;
  listAll_(function (pt) {
    return Classroom.Courses.Announcements.list(cid, {
      announcementStates: ['PUBLISHED'], orderBy: 'updateTime desc', pageToken: pt, pageSize: 100
    });
  }, 'announcements', function (a) {
    var t = Date.parse(a.updateTime || a.creationTime || '');
    return !isNaN(t) && t < since; // ordered newest first: stop at the first old one
  }).forEach(function (a) {
    var text = a.text || '';
    rows.push([
      cid + ':announcement:' + a.id,
      'announcement',
      cname,
      truncate_(text.replace(/\s+/g, ' ').trim(), 80),
      truncate_(text, 3000),
      '',
      a.alternateLink || '',
      '',
      a.updateTime || '',
      fetchedAt,
      'new'
    ]);
  });
  return rows;
}

/**
 * Upserts rows by item_key. A row is overwritten (status reset to `new`) only when updated_at or
 * submission_state changed. Returns {inserted, changed, unchanged}.
 */
function upsert_(sh, rows) {
  var stats = { inserted: 0, changed: 0, unchanged: 0 };
  var last = sh.getLastRow();
  var existing = {};
  if (last >= 2) {
    var data = sh.getRange(2, 1, last - 1, CLASSROOM_HEADER.length).getValues();
    data.forEach(function (r, i) { existing[String(r[0])] = { row: i + 2, values: r }; });
  }
  var inserts = [];
  rows.forEach(function (r) {
    var old = existing[r[0]];
    if (!old) {
      inserts.push(r);
      existing[r[0]] = { row: -1, values: r };
      stats.inserted++;
      return;
    }
    var sameUpdate = cellStr_(old.values[8]) === String(r[8]);
    var sameState = cellStr_(old.values[7]) === String(r[7]);
    if (sameUpdate && sameState) {
      stats.unchanged++;
      return;
    }
    if (old.row > 0) sh.getRange(old.row, 1, 1, r.length).setValues([r]);
    stats.changed++;
  });
  if (inserts.length) {
    var start = sh.getLastRow() + 1;
    ensureRows_(sh, start + inserts.length - 1);
    sh.getRange(start, 1, inserts.length, CLASSROOM_HEADER.length).setValues(inserts);
  }
  return stats;
}

function fetchClassroom() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return null;
  try {
    var sh = ensureTab_('classroom', CLASSROOM_HEADER);
    ensureTab_('log', LOG_HEADER);

    var courses;
    try {
      courses = listAll_(function (pt) {
        return Classroom.Courses.list({ studentId: 'me', courseStates: ['ACTIVE'], pageToken: pt, pageSize: 100 });
      }, 'courses');
    } catch (err) {
      var msg = errMsg_(err);
      logRow('ERROR', 'classroom', (isPolicyError_(err) ? ADMIN_HINT + ' | ' : '') + msg);
      return null;
    }

    var fetchedAt = nowIso_();
    var rows = [];
    var failed = 0;
    courses.forEach(function (c) {
      try {
        rows = rows.concat(courseRows_(c, fetchedAt));
      } catch (err2) {
        failed++;
        logRow('ERROR', 'classroom', 'course "' + (c.name || c.id) + '": ' + errMsg_(err2));
      }
    });
    var stats = upsert_(sh, rows);
    stats.courses = courses.length;
    stats.failedCourses = failed;
    logRow('INFO', 'classroom', 'courses=' + stats.courses + ' inserted=' + stats.inserted +
      ' changed=' + stats.changed + ' unchanged=' + stats.unchanged + ' failed_courses=' + failed);
    return stats;
  } catch (err3) {
    logRow('ERROR', 'classroom', errMsg_(err3));
    return null;
  } finally {
    lock.releaseLock();
  }
}

function setup() {
  try {
    var have = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'fetchClassroom'; });
    if (!have) ScriptApp.newTrigger('fetchClassroom').timeBased().everyHours(FETCH_EVERY_HOURS).create();
    var stats = fetchClassroom();
    var summary = stats
      ? 'Setup done (every ' + FETCH_EVERY_HOURS + 'h). courses=' + stats.courses + ' inserted=' + stats.inserted +
        ' changed=' + stats.changed + ' unchanged=' + stats.unchanged
      : 'Setup: trigger installed but the first fetch failed; see the log tab';
    Logger.log(summary);
    logRow(stats ? 'INFO' : 'WARN', 'classroom', summary);
    return { ok: !!stats, summary: summary };
  } catch (err) {
    logRow('ERROR', 'classroom', 'setup: ' + errMsg_(err));
    throw err;
  }
}
