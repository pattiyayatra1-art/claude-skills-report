'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

function iso(daysAgo) {
  return new Date(Date.now() - daysAgo * 86400000).toISOString();
}

// Option objects come from the script's vm realm: compare them as JSON.
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));

function makeClassroom(state) {
  const calls = { courses: 0, submissions: 0 };
  return {
    calls,
    Courses: {
      list(opts) {
        calls.courses++;
        if (state.fail) throw new Error(state.fail);
        assert.equal(opts.studentId, 'me');
        same(opts.courseStates, ['ACTIVE']);
        if (!opts.pageToken) return { courses: [state.courses[0]], nextPageToken: state.courses.length > 1 ? 'p2' : undefined };
        return { courses: state.courses.slice(1) };
      },
      CourseWork: {
        list(courseId, opts) {
          same(opts.courseWorkStates, ['PUBLISHED']);
          if (state.brokenCourse === courseId) throw new Error('The caller does not have permission');
          return { courseWork: state.work[courseId] || [] };
        },
        StudentSubmissions: {
          list(courseId, cwId, opts) {
            calls.submissions++;
            assert.equal(cwId, '-');
            assert.equal(opts.userId, 'me');
            return { studentSubmissions: state.subs[courseId] || [] };
          }
        }
      },
      Announcements: {
        list(courseId, opts) {
          same(opts.announcementStates, ['PUBLISHED']);
          return { announcements: state.ann[courseId] || [] };
        }
      }
    }
  };
}

function baseState() {
  return {
    courses: [{ id: 'C1', name: 'การตลาดเบื้องต้น' }, { id: 'C2', name: 'สถิติ' }],
    work: {
      C1: [{ id: 'W1', title: 'แผนการตลาด', description: 'ทำแผน', alternateLink: 'https://classroom.google.com/w1',
        updateTime: '2026-12-01T00:00:00.000Z', dueDate: { year: 2026, month: 12, day: 25 }, dueTime: { hours: 16, minutes: 59 } }],
      C2: [{ id: 'W2', title: 'การบ้าน 1', updateTime: '2026-12-02T00:00:00.000Z' }]
    },
    subs: { C1: [{ courseWorkId: 'W1', state: 'CREATED' }], C2: [{ courseWorkId: 'W2', state: 'TURNED_IN' }] },
    ann: {
      C1: [{ id: 'A1', text: 'ประกาศ: เลื่อนสอบ\nไปวันจันทร์ ' + 'x'.repeat(200), updateTime: iso(1), alternateLink: 'https://classroom.google.com/a1' },
        { id: 'A0', text: 'เก่ามาก', updateTime: iso(90) }]
    }
  };
}

function env(state) {
  const cls = makeClassroom(state);
  const e = load('classroom-fetcher/Code.gs', { props: { SHEET_ID: 'SHEET123' }, Classroom: cls });
  e.cls = cls;
  return e;
}

test('due date (UTC) is converted to Asia/Bangkok ISO', () => {
  const e = env(baseState());
  assert.equal(e.ctx.dueAt_({ year: 2026, month: 12, day: 25 }, { hours: 16, minutes: 59 }), '2026-12-25T23:59:00+07:00');
  assert.equal(e.ctx.dueAt_({ year: 2026, month: 12, day: 31 }, { hours: 17 }), '2027-01-01T00:00:00+07:00');
  assert.equal(e.ctx.dueAt_({ year: 2026, month: 3, day: 1 }, {}), '2026-03-01T07:00:00+07:00');
  assert.equal(e.ctx.dueAt_(undefined, undefined), '');
});

test('setup installs a 4-hour trigger once and fetches with paging', () => {
  const state = baseState();
  const e = env(state);
  e.ctx.setup();
  e.ctx.setup();
  assert.equal(e.mocks.script.triggers.length, 1);
  assert.equal(e.mocks.script.triggers[0].spec.everyHours, 4);
  const rows = e.mocks.ss.rows('classroom');
  const keys = rows.map((r) => r[0]).sort();
  assert.deepEqual(keys, ['C1:announcement:A1', 'C1:coursework:W1', 'C2:coursework:W2']);
  const w1 = rows.find((r) => r[0] === 'C1:coursework:W1');
  assert.equal(w1[2], 'การตลาดเบื้องต้น');
  assert.equal(w1[5], '2026-12-25T23:59:00+07:00');
  assert.equal(w1[7], 'CREATED');
  assert.equal(w1[10], 'new');
  const a1 = rows.find((r) => r[0] === 'C1:announcement:A1');
  assert.equal(a1[1], 'announcement');
  assert.ok(a1[3].length <= 80 && !a1[3].includes('\n'));
  assert.ok(e.mocks.ss.rows('log').some((r) => /courses=2 inserted=3/.test(r[3])));
});

test('upsert: unchanged rows keep status, changed rows reset to new', () => {
  const state = baseState();
  const e = env(state);
  e.ctx.fetchClassroom();
  // Claude marks everything done
  e.mocks.ss.sheets.classroom.data.slice(1).forEach((r) => { r[10] = 'done'; });

  let stats = e.ctx.fetchClassroom();
  assert.equal(stats.inserted, 0);
  assert.equal(stats.changed, 0);
  assert.equal(stats.unchanged, 3);
  assert.ok(e.mocks.ss.rows('classroom').every((r) => r[10] === 'done'));

  state.subs.C1[0].state = 'TURNED_IN';          // submission changed
  state.work.C2[0].updateTime = '2026-12-10T00:00:00.000Z'; // item updated
  stats = e.ctx.fetchClassroom();
  assert.equal(stats.changed, 2);
  assert.equal(stats.unchanged, 1);
  const rows = e.mocks.ss.rows('classroom');
  assert.equal(rows.length, 3);
  const byKey = Object.fromEntries(rows.map((r) => [r[0], r]));
  assert.equal(byKey['C1:coursework:W1'][7], 'TURNED_IN');
  assert.equal(byKey['C1:coursework:W1'][10], 'new');
  assert.equal(byKey['C2:coursework:W2'][10], 'new');
  assert.equal(byKey['C1:announcement:A1'][10], 'done');
});

test('per-course errors are logged and other courses still fetched', () => {
  const state = baseState();
  state.brokenCourse = 'C2';
  const e = env(state);
  const stats = e.ctx.fetchClassroom();
  assert.equal(stats.failedCourses, 1);
  assert.ok(e.mocks.ss.rows('classroom').some((r) => r[0] === 'C1:coursework:W1'));
  assert.ok(e.mocks.ss.rows('log').some((r) => r[1] === 'ERROR' && /สถิติ/.test(r[3])));
});

test('admin-policy failure on the first call logs a Thai hint', () => {
  const state = baseState();
  state.fail = 'GoogleJsonResponseException: API call to classroom.courses.list failed with error: The caller does not have permission (PERMISSION_DENIED)';
  const e = env(state);
  e.ctx.setup();
  const log = e.mocks.ss.rows('log');
  assert.ok(log.some((r) => r[1] === 'ERROR' && r[3].includes('แอดมินมหาวิทยาลัยอาจปิด Classroom API / Apps Script')));
  assert.equal(e.mocks.ss.rows('classroom').length, 0);
});
