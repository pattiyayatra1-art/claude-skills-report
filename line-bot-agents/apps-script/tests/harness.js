'use strict';
// Minimal in-memory mocks of the Apps Script services used by the two projects.
// Loads a .gs file into a fresh vm context and returns {ctx, mocks}.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

function makeRange(sheet, row, col, numRows, numCols) {
  numRows = numRows || 1;
  numCols = numCols || 1;
  if (row < 1 || col < 1) throw new Error('bad range');
  if (row + numRows - 1 > sheet.maxRows) {
    throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
  }
  return {
    getValues() {
      const out = [];
      for (let r = 0; r < numRows; r++) {
        const src = sheet.data[row - 1 + r] || [];
        const line = [];
        for (let c = 0; c < numCols; c++) {
          const v = src[col - 1 + c];
          line.push(v === undefined ? '' : v);
        }
        out.push(line);
      }
      return out;
    },
    setValues(values) {
      if (values.length !== numRows) throw new Error('row count mismatch');
      values.forEach((line, r) => {
        if (line.length !== numCols) throw new Error('column count mismatch');
        while (sheet.data.length < row + r) sheet.data.push([]);
        const target = sheet.data[row - 1 + r];
        line.forEach((v, c) => { target[col - 1 + c] = v; });
      });
      return this;
    },
    setNumberFormat(f) { sheet.formats.push({ row, col, numRows, numCols, f }); return this; }
  };
}

function makeSheet(name) {
  const sheet = {
    name,
    data: [],
    maxRows: 1000,
    formats: [],
    frozen: 0,
    getName() { return name; },
    getLastRow() {
      for (let i = sheet.data.length - 1; i >= 0; i--) {
        if ((sheet.data[i] || []).some((v) => v !== '' && v !== undefined)) return i + 1;
      }
      return 0;
    },
    getMaxRows() { return sheet.maxRows; },
    insertRowsAfter(after, n) { sheet.maxRows += n; },
    getRange(r, c, nr, nc) { return makeRange(sheet, r, c, nr, nc); },
    deleteRows(start, n) { sheet.data.splice(start - 1, n); },
    setFrozenRows(n) { sheet.frozen = n; }
  };
  return sheet;
}

function makeSpreadsheet(id) {
  const sheets = {};
  return {
    sheets,
    getId() { return id; },
    getSheetByName(n) { return sheets[n] || null; },
    insertSheet(n) { sheets[n] = makeSheet(n); return sheets[n]; },
    // helpers for tests
    rows(n) { return sheets[n] ? sheets[n].data.slice(1) : []; }
  };
}

function makeDrive() {
  let seq = 0;
  const files = {};
  const folders = {};
  const sharingCalls = [];
  function makeFolder(name, parent) {
    const id = 'folder-' + (++seq);
    const f = {
      id, name, parent, children: [],
      getId() { return id; },
      getName() { return name; },
      createFolder(n) { const c = makeFolder(n, f); f.children.push(c); return c; },
      getFoldersByName(n) { return iter(f.children.filter((c) => c.name === n)); },
      createFile(blob) {
        const fid = 'file-' + (++seq);
        const file = {
          id: fid, name: blob.getName(), folder: id, trashed: false, blob,
          getId() { return fid; },
          setTrashed(t) { file.trashed = t; },
          getMimeType() { return blob.getContentType(); },
          setSharing(access, perm) { file.sharing = access; sharingCalls.push({ id: fid, access, perm }); }
        };
        files[fid] = file;
        return file;
      }
    };
    folders[id] = f;
    return f;
  }
  function iter(list) {
    let i = 0;
    return { hasNext: () => i < list.length, next: () => list[i++] };
  }
  const root = [];
  const DriveApp = {
    Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', PRIVATE: 'PRIVATE' },
    Permission: { VIEW: 'VIEW', NONE: 'NONE' },
    createFolder(n) { const f = makeFolder(n, null); root.push(f); return f; },
    getFoldersByName(n) { return iter(root.filter((f) => f.name === n)); },
    getFolderById(id) { if (!folders[id]) throw new Error('No folder ' + id); return folders[id]; },
    getFileById(id) { if (!files[id]) throw new Error('No file ' + id); return files[id]; }
  };
  return { DriveApp, files, folders, sharingCalls, root };
}

function makeBlob(bytes, contentType) {
  let name = 'blob';
  return {
    bytes,
    getContentType() { return contentType; },
    setName(n) { name = n; return this; },
    getName() { return name; }
  };
}

function makeResponse(code, body, contentType) {
  return {
    getResponseCode() { return code; },
    getContentText() { return typeof body === 'string' ? body : JSON.stringify(body); },
    getBlob() { return makeBlob(body, contentType || 'image/jpeg'); }
  };
}

function makeUrlFetch(router) {
  const calls = [];
  return {
    calls,
    UrlFetchApp: {
      fetch(url, params) {
        params = params || {};
        const call = { url, method: (params.method || 'get').toLowerCase(), headers: params.headers || {},
          payload: params.payload ? JSON.parse(params.payload) : null };
        calls.push(call);
        const res = router(call);
        return res || makeResponse(200, '{}');
      }
    }
  };
}

function makeProps(initial) {
  const store = Object.assign({}, initial || {});
  return {
    store,
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty: (k) => (k in store ? store[k] : null),
          setProperty: (k, v) => { store[k] = String(v); },
          deleteProperty: (k) => { delete store[k]; },
          getProperties: () => Object.assign({}, store)
        };
      }
    }
  };
}

function makeCache() {
  const store = {};
  const cache = {
    get: (k) => (k in store ? store[k] : null),
    getAll: (keys) => { const o = {}; keys.forEach((k) => { if (k in store) o[k] = store[k]; }); return o; },
    put: (k, v) => { store[k] = String(v); },
    putAll: (o) => { Object.keys(o).forEach((k) => { store[k] = String(o[k]); }); },
    remove: (k) => { delete store[k]; }
  };
  return { store, CacheService: { getScriptCache: () => cache } };
}

function makeScriptApp() {
  const triggers = [];
  const builder = (fn) => {
    const t = { fn, spec: {} };
    const tb = {
      everyMinutes(n) { t.spec.everyMinutes = n; return tb; },
      everyHours(n) {
        if (![1, 2, 4, 6, 8, 12].includes(n)) throw new Error('everyHours must be 1,2,4,6,8,12');
        t.spec.everyHours = n; return tb;
      },
      atHour(h) { t.spec.atHour = h; return tb; },
      everyDays(n) { t.spec.everyDays = n; return tb; },
      inTimezone(z) { t.spec.tz = z; return tb; },
      create() { const tr = { getHandlerFunction: () => fn, spec: t.spec }; triggers.push(tr); return tr; }
    };
    return { timeBased: () => tb };
  };
  return {
    triggers,
    ScriptApp: {
      getProjectTriggers: () => triggers.slice(),
      newTrigger: builder,
      getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' })
    }
  };
}

function makeUtilities() {
  return {
    getUuid: () => crypto.randomUUID(),
    DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha256' },
    Charset: { UTF_8: 'utf8' },
    computeDigest(alg, value) {
      const buf = crypto.createHash(alg).update(String(value), 'utf8').digest();
      return Array.from(buf).map((b) => (b > 127 ? b - 256 : b)); // Apps Script returns signed bytes
    },
    sleep() {}
  };
}

function load(relFile, opts) {
  opts = opts || {};
  const ss = makeSpreadsheet('SHEET123');
  const drive = makeDrive();
  const fetch = makeUrlFetch(opts.router || (() => null));
  const props = makeProps(opts.props);
  const cache = makeCache();
  const script = makeScriptApp();
  const logs = [];
  const lockState = { held: false, acquired: 0 };
  const mocks = {
    ss, drive, fetch, props, cache, script, logs, lockState,
    SpreadsheetApp: {
      openById: (id) => { if (id !== 'SHEET123') throw new Error('no sheet ' + id); return ss; },
      getActiveSpreadsheet: () => ss
    },
    LockService: {
      getScriptLock: () => ({
        tryLock() { if (lockState.held) return false; lockState.held = true; lockState.acquired++; return true; },
        waitLock() { lockState.held = true; },
        releaseLock() { lockState.held = false; }
      })
    },
    ContentService: {
      MimeType: { TEXT: 'text/plain', JSON: 'application/json' },
      createTextOutput: (t) => ({ content: t, getContent() { return t; }, setMimeType() { return this; } })
    },
    Logger: { log: (m) => logs.push(String(m)) }
  };
  const context = {
    console,
    SpreadsheetApp: mocks.SpreadsheetApp,
    DriveApp: drive.DriveApp,
    UrlFetchApp: fetch.UrlFetchApp,
    PropertiesService: props.PropertiesService,
    CacheService: cache.CacheService,
    LockService: mocks.LockService,
    ContentService: mocks.ContentService,
    ScriptApp: script.ScriptApp,
    Utilities: makeUtilities(),
    Logger: mocks.Logger,
    Classroom: opts.Classroom,
    HtmlService: {
      createHtmlOutput: (h) => ({ html: String(h), setTitle() { return this; }, addMetaTag() { return this; }, getContent() { return this.html; } })
    }
  };
  vm.createContext(context);
  // Apps Script loads every file of a project, so do the same (main file first, then its siblings).
  const dir = path.dirname(relFile);
  const siblings = fs.readdirSync(path.join(__dirname, '..', dir)).filter((f) => f.endsWith('.gs'))
    .map((f) => path.join(dir, f)).filter((f) => f !== relFile && !/Local(Vault|Agent)?\.gs$/.test(f));
  const files = [relFile];
  siblings.concat(opts.extraFiles || []).forEach((f) => { if (!files.includes(f)) files.push(f); });
  for (const rel of files) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'), context, { filename: rel });
  }
  if (opts.extraSource) vm.runInContext(opts.extraSource, context, { filename: 'Local.gs' });
  return { ctx: context, mocks };
}

module.exports = { load, makeResponse };
