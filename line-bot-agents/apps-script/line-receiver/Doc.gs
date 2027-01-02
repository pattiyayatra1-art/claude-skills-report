/**
 * Instant document drafting after the owner approves a task in LINE.
 *
 * When the owner presses "อนุญาตให้ทำ" on an approval card, doPost records the decision (decisions tab) and then
 * fires the "LINE Bot Hub เอกสาร" scheduled task over its API trigger. That Claude session (claude/DOC_RUNBOOK.md)
 * reads the new decisions from the Sheet, drafts the document with the matching skill, or holds the task when the
 * document type has no skill yet, and queues the result in the outbox. The fire carries no task data.
 * Script Properties: DOC_FIRE_TOKEN (pasted by the owner on the setup page, never logged), DOC_ROUTINE_ID.
 * Without them approvals wait for the 07/17 run, as before.
 */
var DOC_COALESCE_SEC = 60;

function docConfigured_() {
  return !!(prop_('DOC_FIRE_TOKEN') && prop_('DOC_ROUTINE_ID'));
}

/** Fires the document task. Returns {ok, code}. */
function docFire_(note) {
  return routineFire_('DOC_FIRE_TOKEN', 'DOC_ROUTINE_ID', note || 'owner_approved'); // Qa.gs
}

/**
 * Starts a Claude document session, at most once per DOC_COALESCE_SEC (the session handles every new decision
 * and checks again before it ends). Returns 'off' | 'coalesced' | 'fired' | 'failed'.
 */
function docMaybeFire_() {
  if (!docConfigured_()) return 'off';
  var cache = CacheService.getScriptCache();
  if (cache.get('doc:fired')) return 'coalesced';
  cache.put('doc:fired', '1', DOC_COALESCE_SEC);
  try {
    var r = docFire_('owner_approved');
    if (r.ok) {
      logRow_('INFO', 'doc', 'Claude document session started');
      return 'fired';
    }
    cache.remove('doc:fired');
    logRow_('WARN', 'doc', 'fire failed: HTTP ' + r.code + (r.code === 401 ? ' (token wrong or regenerated)' : ''));
    return 'failed';
  } catch (err) {
    cache.remove('doc:fired');
    logRow_('WARN', 'doc', 'fire failed: ' + truncate_(redact_(errMsg_(err)), 200));
    return 'failed';
  }
}

/** Reply text for an approval postback, by what docMaybeFire_ did. */
function docApproveReply_(state) {
  var head = 'รับทราบ: ' + ACTION_LABELS.approve + '\n';
  if (state === 'fired' || state === 'coalesced') {
    return head + 'Claude เริ่มทำแล้ว ถ้างานนี้มีสกิลรองรับ จะส่งไฟล์ร่างมาในประมาณ 10–20 นาที\n' +
      'ถ้ายังไม่มีสกิล จะพักงานไว้และแจ้งให้ทราบ';
  }
  if (state === 'failed') return head + 'เรียก Claude ไม่สำเร็จตอนนี้ จะทำในรอบถัดไป (07/17 น.)';
  return head + 'จะเริ่มทำในรอบถัดไป (07/17 น.)';
}
