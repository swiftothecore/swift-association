// Round flow: the answer line must only take focus (and raise a phone keyboard) through
// focusRoundInput, which honours "Open keyboard on each page".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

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

// Press the shield with the focus on the answer line, or, `tabbed`, from the keyboard on the stamp itself.
function insure(input, { tabbed, ...opts } = {}) {
  const stamp = element();
  const scope = env(input, {
    ...opts,
    extra: {
      $: (id) => (id === "songInput" ? input : id === "insureBtn" ? stamp : element()),
      document: { activeElement: tabbed ? stamp : input },
      roundClockPending: false, roundInsured: false, roundLocked: false,
      insuranceTokens: 1, insuranceSpent: 0,
      insuranceRuleActive: () => true, motionReduced: () => true,
      softRejectFlash() { assert.fail("a shield put down is not a refusal"); },
    },
  });
  lift(APP, ["focusRoundInput", "useInsurance"], scope).useInsurance();
  return scope;
}

test("tapping the Insurance shield leaves a phone keyboard down when the setting is off", () => {
  const input = answerLine();
  const scope = insure(input, { tabbed: true });
  assert.equal(scope.insuranceTokens, 0);   // the shield was spent
  assert.equal(input.focused, 0);
});

test("pressing the Insurance shield leaves the answer line as it was, and hands it back to a player who tabbed off it", () => {
  const typing = answerLine();
  typing.value = "love st";
  assert.equal(insure(typing, { phone: false }).insuranceTokens, 0);
  assert.equal(typing.focused, 0);          // it never lost the focus: see the mousedown guard below
  assert.equal(typing.value, "love st");
  const desk = answerLine();
  insure(desk, { phone: false, tabbed: true });
  assert.ok(desk.focused >= 1);
  const phone = answerLine();
  insure(phone, { openKeyboard: true, tabbed: true });
  assert.ok(phone.focused >= 1);
  assert.match(app, /closest\("[^"]*#insureBtn[^"]*"\) && liveRunScreen\(\)\) e\.preventDefault\(\)/);
});

// Place a bet on Confidence Wager and count what the bet itself does to the answer line. `done`
// is beginRoundClock's go(), which does the honouring focus of its own.
function placeStake(input, opts) {
  let click = null;
  const button = { dataset: { stake: "1" }, addEventListener: (_, fn) => { click = fn; } };
  const panel = { dataset: {}, querySelectorAll: () => [button] };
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
