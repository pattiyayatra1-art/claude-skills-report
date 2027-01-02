'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const LOCAL = (sheet) => `var SETUP_LOCAL = { code: 'c0de', sheetId: '${sheet}' };`;
const classroom = {
  Courses: {
    list: () => ({ courses: [{ id: 'C1', name: 'วิชาทดสอบ', section: 'TEST101' }] }),
    CourseWork: { list: () => ({ courseWork: [] }), StudentSubmissions: { list: () => ({ studentSubmissions: [] }) } },
    Announcements: { list: () => ({ announcements: [] }) }
  }
};

function env(opts) {
  opts = opts || {};
  return load('classroom-fetcher/Code.gs', {
    extraFiles: ['classroom-fetcher/SetupPage.gs'],
    extraSource: opts.noLocal ? '' : LOCAL(opts.sheet || 'SHEET123'),
    props: opts.props || {},
    Classroom: classroom
  });
}

test('setup page: Not found without Local.gs or with a wrong code', () => {
  assert.match(env({ noLocal: true }).ctx.doGet({ parameter: { setup: 'c0de' } }).getContent(), /Not found/);
  const e = env();
  assert.match(e.ctx.doGet({ parameter: { setup: 'bad' } }).getContent(), /Not found/);
  assert.match(e.ctx.doGet({ parameter: {} }).getContent(), /Not found/);
  assert.equal(e.ctx.PropertiesService.getScriptProperties().getProperty('SHEET_ID'), null, 'nothing runs on a wrong code');
});

test('setup page: right code stores SHEET_ID from Local.gs, installs the trigger and fetches', () => {
  const e = env();
  const html = e.ctx.doGet({ parameter: { setup: 'c0de' } }).getContent();
  assert.match(html, /ติดตั้งเสร็จแล้ว/);
  assert.match(html, /courses=1/);
  assert.equal(e.ctx.PropertiesService.getScriptProperties().getProperty('SHEET_ID'), 'SHEET123');
  const trig = e.ctx.ScriptApp.getProjectTriggers().map((t) => t.getHandlerFunction());
  assert.deepEqual(trig, ['fetchClassroom']);
  e.ctx.doGet({ parameter: { setup: 'c0de' } });
  assert.equal(e.ctx.ScriptApp.getProjectTriggers().length, 1, 'opening twice does not add a second trigger');
});

test('setup page: an unshared Sheet gives a clear Thai error, no crash', () => {
  const html = env({ sheet: 'NOT_SHARED' }).ctx.doGet({ parameter: { setup: 'c0de' } }).getContent();
  assert.match(html, /ติดตั้งไม่สำเร็จ/);
  assert.match(html, /แชร์/);
});

test('a SHEET_ID set in Script Properties wins over Local.gs (manual install path)', () => {
  const e = env({ sheet: 'OTHER', props: { SHEET_ID: 'SHEET123' } });
  assert.match(e.ctx.doGet({ parameter: { setup: 'c0de' } }).getContent(), /ติดตั้งเสร็จแล้ว/);
});
