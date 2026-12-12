const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');

test('runtime export carries validated canonical HEAT mappings', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'heat-export-'));
  try {
    const out = path.join(dir, 'export.json');
    const run = (...args) => spawnSync(process.execPath, ['tools/export-rig-profile.js', '--out', out, ...args], { cwd: root, encoding: 'utf8' });
    const result = run();
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const exported = JSON.parse(fs.readFileSync(out));
    const validation = spawnSync(process.execPath, ['tools/validate-rig-profile.js', out], { cwd: root, encoding: 'utf8' });
    assert.equal(validation.status, 0, validation.stdout + validation.stderr);
    const contract = require('../interop/rig.contract.json');
    const mappings = require('../mappings.json');
    assert.deepEqual(exported.bindingRefs, contract.bindingRefs);
    assert.deepEqual(exported.mappings, mappings);
    exported.mappings.mappings.find(x => x.id === 'heat_clip_01').osc.onArgs = ['wrong'];
    const tampered = path.join(dir, 'tampered.json');
    fs.writeFileSync(tampered, JSON.stringify(exported));
    const invalid = spawnSync(process.execPath, ['tools/validate-rig-profile.js', tampered], { cwd: root, encoding: 'utf8' });
    assert.notEqual(invalid.status, 0);
    for (const ref of exported.bindingRefs.filter(x => x.semanticId.startsWith('event.select_clip_') || ['scene.payday', 'scene.whips_chains_whistles_yoyos', 'scene.yahoo_boys'].includes(x.semanticId))) {
      assert.ok(exported.mappings.mappings.some(x => x.id === ref.mappingRef));
    }
    const broken = structuredClone(contract);
    broken.bindingRefs.find(x => x.semanticId === 'scene.payday').mappingRef = 'missing';
    const contractPath = path.join(dir, 'contract.json');
    fs.writeFileSync(contractPath, JSON.stringify(broken));
    const original = fs.readFileSync(out, 'utf8');
    const failure = run('--contract', contractPath);
    assert.notEqual(failure.status, 0);
    assert.equal(fs.readFileSync(out, 'utf8'), original);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
