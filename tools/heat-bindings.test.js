const { test } = require('node:test');
const assert = require('node:assert/strict');
const contract = require('../interop/rig.contract.json');
const mappings = require('../mappings.json').mappings;

test('optional H.E.A.T. blackout uses a separate unoccupied note from explicit blackout', () => {
  const ref = contract.bindingRefs.find(x => x.mappingRef === 'heat_blackout_momentary');
  assert.ok(ref);
  assert.equal(ref.semanticId, 'state.blackout');
  assert.deepEqual(ref.transport, ['midi']);
  const matching = mappings.filter(x => (Array.isArray(x.midi) ? x.midi : [x.midi]).some(m => m && m.channel === 10 && m.type === 'note' && (m.note ?? m.number) === 70));
  assert.equal(matching.length, 1);
  assert.equal(matching[0].id, ref.mappingRef);
  assert.equal(matching[0].interaction, 'momentary');
  assert.equal(matching[0].toggle, false);
  assert.equal(matching[0].enabled, false);
  assert.deepEqual(matching[0].midi, { type: 'note', channel: 10, note: 70, onValue: 127, offValue: 0 });
  const explicit = mappings.find(x => x.id === 'vid_state_blackout');
  assert.equal(explicit.interaction, 'toggle');
  assert.deepEqual(explicit.midi, { type: 'note', channel: 10, note: 63, onValue: 100, offValue: 0 });
  assert.deepEqual(explicit.osc, { address: '/rig/state/blackout', onArgs: [1], offArgs: [0] });
});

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
