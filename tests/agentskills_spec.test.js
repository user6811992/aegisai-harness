const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'vendor', 'aegis', 'skills');
const available = fs.existsSync(ROOT);

test('agentskills.io: bundled Aegis skill pack conforms to the basic spec', { skip: !available }, () => {
  const dirs = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  assert.ok(dirs.length >= 20, `expected 20+ skills, got ${dirs.length}`);

  for (const dir of dirs) {
    const file = path.join(ROOT, dir, 'SKILL.md');
    assert.ok(fs.existsSync(file), `${dir}: missing SKILL.md`);

    const text = fs.readFileSync(file, 'utf8');
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    assert.ok(match, `${dir}: missing YAML frontmatter`);

    const frontmatter = match[1];
    const name = (frontmatter.match(/^name:\s*(.+)$/m) || [])[1]
      ?.trim().replace(/^["']|["']$/g, '');
    const description = (frontmatter.match(/^description:\s*(.+)$/m) || [])[1]
      ?.trim().replace(/^["']|["']$/g, '');
    const body = text.slice(match[0].length).trim();

    assert.equal(name, dir, `${dir}: frontmatter name must match the directory`);
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${dir}: invalid skill name`);
    assert.ok(description, `${dir}: missing description`);
    assert.ok(description.length <= 1024, `${dir}: description exceeds 1024 chars`);
    assert.ok(body, `${dir}: empty skill body`);
    assert.ok(body.split(/\r?\n/).length < 500, `${dir}: body exceeds 500 lines`);
  }
});
