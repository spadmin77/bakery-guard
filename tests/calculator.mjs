import assert from "node:assert/strict";
import { evaluate, grouped, plain, press } from "../src/lib/calculator.ts";

const type = (keys, start = "", done = false) => [...keys].reduce((entry, key, i) => press(entry, key, done && i === 0), start);
const answer = (keys) => { const value = evaluate(type(keys)); return value === undefined ? undefined : plain(value); };
for (const [keys, expected] of [
  ["", "0"], ["12×45", "540"], ["2+3×4", "14"], ["10−4−3", "3"], ["100÷8", "12.5"], ["8÷4×2", "4"],
  [".1+.2", "0.3"], ["1.1×3", "3.3"], ["10÷3", "3.33333333"], ["200+10%", "220"], ["200−10%", "180"],
  ["200×10%", "20"], ["50%", "0.5"], ["100+50+10%", "165"], ["5÷0", undefined], ["0÷0", undefined],
  ["−5+2", "−3"], ["−5", "−5"], ["5+", "5"], ["5+×2", "10"], ["×5", "5"], ["007", "7"], ["1..5", "1.5"], ["1.05", "1.05"],
  ["12⌫+3", "4"], ["9C", "0"], ["5−5", "0"], ["5%%3", "0.05"], ["999999999999×999999999999", undefined],
]) assert.equal(answer(keys), expected, keys);
assert.equal(type("1234567890123"), "123456789012");
assert.equal(grouped("1234567.5+1000"), "1,234,567.5+1,000");
// After "=", a digit starts again and an operation carries on.
assert.equal(press("540", "7", true), "7");
assert.equal(press("540", "+", true), "540+");
assert.equal(plain(evaluate(type("+5", "−3", true))), "2");
console.log("PASS calculator");
