// Round flow: the answer line must only take focus (and raise a phone keyboard) through
// focusRoundInput, which honours "Open keyboard on each page".
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";

function answerLine() {
  return {
    focused: 0,
    value: "",
    disabled: false,
    classList: { add() {}, remove() {}, toggle() {} },
    offsetWidth: 0,
    focus() { this.focused++; },
  };
}
const element = () => ({ classList: { add() {}, remove() {}, toggle() {} }, querySelector: () => ({}), offsetWidth: 0 });

// A phone with "Open keyboard on each page" switched off, or anything else.
function env(input, { phone = true, openKeyboard = false, extra = {} } = {}) {
  const flash = element();
  return {
    settings: { openKeyboard },
    settingsPauseActive: false,
    phoneViewport: () => phone,
    briefingHoldsKeyboard: () => false,
    $: (id) => (id === "songInput" ? input : flash),
    setTimeout: () => 0,
    clearTimeout: () => {},
    ...extra,
  };
}

function insure(input, opts) {
  const scope = env(input, {
    ...opts,
    extra: {
      roundClockPending: false, roundInsured: false, roundLocked: false,
      insuranceTokens: 1, insuranceSpent: 0,
      insuranceRuleActive: () => true,
    },
  });
  lift(APP, ["focusRoundInput", "softRejectFlash", "useInsurance"], scope).useInsurance();
  return scope;
}

test("tapping the Insurance shield leaves a phone keyboard down when the setting is off", () => {
  const input = answerLine();
  const scope = insure(input);
  assert.equal(scope.insuranceTokens, 0);   // the shield was spent
  assert.equal(input.focused, 0);
});

test("tapping the Insurance shield still hands the answer line back everywhere else", () => {
  const desk = answerLine();
  insure(desk, { phone: false });
  assert.ok(desk.focused >= 1);
  const phone = answerLine();
  insure(phone, { openKeyboard: true });
  assert.ok(phone.focused >= 1);
});

// Place a bet on Confidence Wager and count what the bet itself does to the answer line. `done`
// is beginRoundClock's go(), which does the honouring focus of its own.
function placeStake(input, opts) {
  let click = null;
  const button = { dataset: { stake: "1" }, addEventListener: (_, fn) => { click = fn; } };
  const panel = { querySelectorAll: () => [button] };
  const node = () => ({ style: {}, appendChild() {}, classList: { add() {}, remove() {} } });
  const nodes = { songInput: input };
  const scope = env(input, {
    ...opts,
    extra: {
      $: (id) => nodes[id] || node(),
      document: { createElement: () => panel, querySelector: () => node() },
      score: 3, riskMaxStake: () => 3, currentChallenge: null,
      wagerTease: () => ({ tier: "common", spread: "", history: "" }),
      escapeHtml: (s) => String(s),
      wagerAlwaysMax: true,
    },
  });
  let started = 0;
  lift(APP, ["showWagerStake"], scope).showWagerStake(() => { started++; });
  click();
  assert.equal(started, 1);
  return input.focused;
}

test("placing a Confidence Wager stake does not force the keyboard up itself", () => {
  assert.equal(placeStake(answerLine()), 0);
});
