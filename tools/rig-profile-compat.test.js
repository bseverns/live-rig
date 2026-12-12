const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const legacy = require('./fixtures/rig-profile-1.0.0.json');
const current = require('../interop/exports/live-rig.default.json');

test('runtime profiles preserve 1.0 compatibility and enforce 1.1 integrity', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rig-profile-compat-'));
  const validate = (profile) => {
    const file = path.join(dir, 'profile.json');
    fs.writeFileSync(file, JSON.stringify(profile));
    return spawnSync(process.execPath, ['tools/validate-rig-profile.js', file], { cwd: root, encoding: 'utf8' });
  };
  try {
    for (const profile of [legacy, current]) {
      const result = validate(profile);
      assert.equal(result.status, 0, result.stderr);
    }
    for (const profile of [null, [], { ...current, source: { ...current.source, profile_path: 42 } }]) {
      const result = validate(profile);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Schema validation failed/);
      assert.doesNotMatch(result.stderr, /TypeError|\n\s+at /);
    }
    for (const field of ['bindingRefs', 'mappings']) {
      const missing = structuredClone(current);
      delete missing[field];
      const result = validate(missing);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, new RegExp(`required property '${field}'`));
      const malformed = structuredClone(current);
      malformed[field] = null;
      const badSchema = validate(malformed);
      assert.notEqual(badSchema.status, 0);
      assert.match(badSchema.stderr, /Schema validation failed/);
      const tampered = structuredClone(current);
      if (field === 'bindingRefs') tampered.bindingRefs[0].mappingRef = 'tampered';
      else tampered.mappings.contractVersion = 'tampered';
      const badFingerprint = validate(tampered);
      assert.notEqual(badFingerprint.status, 0);
      assert.match(badFingerprint.stderr, /build_fingerprint must match/);
    }
    const invalidRefs = [
      ['semanticId', null], ['semanticId', 'invalid'],
      ['mappingRef', null], ['mappingRef', 42],
      ['transport', null], ['transport', 'midi'], ['transport', []],
      ['transport', ['invalid']], ['transport', [null]], ['notes', null]
    ];
    for (const [field, value] of invalidRefs) {
      const malformed = structuredClone(current);
      malformed.bindingRefs[0][field] = value;
      const { build_fingerprint, ...source } = malformed.source;
      const payload = { ...malformed, source };
      malformed.source.build_fingerprint = `sha256:${createHash('sha256').update(JSON.stringify(payload)).digest('hex')}`;
      const result = validate(malformed);
      assert.notEqual(result.status, 0, `${field}=${JSON.stringify(value)} accepted`);
      assert.match(result.stderr, /Schema validation failed/);
      assert.doesNotMatch(result.stderr, /build_fingerprint must match|TypeError/);
    }
    const badLegacy = structuredClone(legacy);
    badLegacy.profile.label = 'tampered';
    const result = validate(badLegacy);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /build_fingerprint must match/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
