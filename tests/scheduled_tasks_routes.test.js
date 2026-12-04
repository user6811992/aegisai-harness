const { test } = require('node:test');
const assert = require('node:assert');
const scheduled = require('../src/scheduled_tasks');

test('scheduled tasks: create, pause, resume and remove', () => {
  const job = scheduled.create({
    name: 'test-routine-' + Date.now(),
    cron: 'every 5m',
    prompt: 'routine test',
  });
  try {
    assert.match(job.id, /^sched_/);
    assert.equal(job.enabled, true);

    assert.equal(scheduled.toggle(job.id, false).enabled, false);
    assert.equal(scheduled.get(job.id).enabled, false);

    assert.equal(scheduled.toggle(job.id, true).enabled, true);
    assert.equal(scheduled.get(job.id).enabled, true);
  } finally {
    assert.equal(scheduled.remove(job.id).ok, true);
  }
  assert.equal(scheduled.get(job.id), null);
});
