// Results page, charms and stickers: regressions from the 23 December hunt, part 7.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

test('signing in Settings answers the sign line still up on the results page', () => {
  const prompt = { style: { display: 'none' }, querySelector: () => null, contains: () => false };
  const nameField = { value: '', addEventListener: (type, fn) => { nameField.change = fn; } };
  const settings = { playerName: '' };
  const env = { settings, nameField, eraAfterSign: false, afterSigning: null, setTimeout: () => 0,
    saveSettings: () => {}, getPlayerName: () => settings.playerName, screens: { records: { classList: { contains: () => false } } },
    $: (id) => (id === 'namePrompt' ? prompt : id === 'masteryBody' ? null : { value: '' }) };
  const names = ['promptSignOnce'].concat(/^function signedElsewhere\(/m.test(source) ? ['signedElsewhere'] : []);
  const { promptSignOnce } = lift(APP, names, env);
  // The Settings field's own listener, as the modal wires it.
  const from = source.indexOf('if (nameField) nameField.addEventListener("change"');
  const wiring = source.slice(from, source.indexOf('\n  });', from) + 6);
  const scope = new Proxy(env, { has: (t, k) => typeof k === 'string' && !(k in globalThis && !(k in t)),
    get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : () => {}) });
  new Function('scope', `with (scope) { ${wiring} }`)(scope);

  let drawn = 0;
  promptSignOnce(() => { drawn++; });
  assert.equal(prompt.style.display, '');
  nameField.change();   // left blank: still unsigned, so the line stays
  assert.deepEqual([prompt.style.display, drawn], ['', 0]);
  nameField.value = 'Someone';
  nameField.change();
  assert.deepEqual([prompt.style.display, drawn], ['none', 1]);
  nameField.value = 'Someone Else';
  nameField.change();   // a later change of name has no line to answer
  assert.equal(drawn, 1);
});

test('an encore opened with the sound on can finish with the sound on', () => {
  for (const [sound, stuck] of [[true, ['boombox']], [false, []]]) {
    const earned = [];
    const env = { settings: { sound }, runSoundOn: false, devNoLog: false, roundResults: [true], TAB_ID: 't',
      currentMode: { id: 'medium' }, earnSticker: (id) => { earned.push(id); }, startingLives: () => 3,
      $: () => ({ style: {} }) };
    const { startInfinite, foldRunStickers } = lift(APP, ['startInfinite', 'foldRunStickers'], env);
    startInfinite('3lives', { carry: true });   // the finished run had been silent
    foldRunStickers();
    assert.deepEqual(earned, stuck);
  }
});

test('the Mastery charm says how Mastery is really unlocked', async () => {
  const { ACHIEVEMENTS, MASTERY_GATE } = await import('../js/config.js');
  const { desc } = ACHIEVEMENTS.find((a) => a.id === 'unlock-mastery');
  // The wax seal it used to name left the page when the passport came in.
  assert.doesNotMatch(desc, /wax/i);
  assert.ok(desc.includes(`${MASTERY_GATE} skill levels`), desc);
});
