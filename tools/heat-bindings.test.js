const { test } = require('node:test');
const assert = require('node:assert/strict');
const contract = require('../interop/rig.contract.json');
const mappings = require('../mappings.json').mappings;

test('H.E.A.T. scene bindings resolve to momentary OSC and MIDI fallback', () => {
  for (const [name, note] of [['payday', 65], ['whips_chains_whistles_yoyos', 66], ['yahoo_boys', 67]]) {
    const ref = contract.bindingRefs.find((item) => item.semanticId === `scene.${name}`);
    assert.ok(ref, `missing scene.${name} binding`);
    assert.deepEqual(ref.transport, ['osc', 'midi']);
    const mapping = mappings.find((item) => item.id === ref.mappingRef);
    assert.ok(mapping, `missing mapping ${ref.mappingRef}`);
    assert.equal(mapping.interaction, 'momentary');
    assert.equal(mapping.toggle, false);
    assert.deepEqual(mapping.osc, { address: `/video/scene/${name}`, onArgs: [1], offArgs: [0] });
    assert.equal(mapping.midi.channel, 10);
    assert.equal(mapping.midi.note, note);
  }
});

test('H.E.A.T. clips select persistently with OSC primary and channel 10 fallback', () => {
  for (let i = 1; i <= 8; i++) {
    const id = `clip_${String(i).padStart(2, '0')}`;
    const ref = contract.bindingRefs.find((item) => item.semanticId === `event.select_${id}`);
    assert.ok(ref, `missing selection binding for ${id}`);
    assert.deepEqual(ref.transport, ['osc', 'midi']);
    assert.ok(contract.semanticCatalog.events.some((item) => item.id === ref.semanticId));
    const mapping = mappings.find((item) => item.id === ref.mappingRef);
    assert.ok(mapping);
    assert.equal(mapping.interaction, 'toggle');
    assert.equal(mapping.group, 'heat.clip');
    assert.deepEqual(mapping.osc, { address: '/msvp/clip/select', onArgs: [id], offArgs: [''] });
    assert.deepEqual(mapping.midi, { type: 'note', channel: 10, note: 71 + i, onValue: 127, offValue: 0 });
  }
  assert.deepEqual(contract.controlLanes.analysis.midiChannels, [15]);
});
