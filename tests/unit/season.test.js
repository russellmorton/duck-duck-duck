import { test } from "node:test";
import assert from "node:assert/strict";
import { christmas, theme } from "../../src/season.js";

const day = (m, d) => new Date(2026, m - 1, d, 12);

test("Christmas comes by itself from 12 November (the day after Remembrance Day) to 6 January", () => {
  for (const [m, d] of [[11, 12], [11, 30], [12, 1], [12, 24], [12, 25], [12, 31], [1, 1], [1, 6]]) assert.equal(christmas(day(m, d)), true, `${d}/${m}`);
  for (const [m, d] of [[11, 11], [11, 4], [1, 7], [2, 1], [7, 4], [10, 31]]) assert.equal(christmas(day(m, d)), false, `${d}/${m}`);
});

test("?christmas=1 turns it on any day, and ?christmas=0 turns it off", () => {
  assert.equal(christmas(day(7, 4), "?christmas=1"), true);
  assert.equal(christmas(day(12, 25), "?christmas=0"), false);
  assert.equal(christmas(day(12, 25), "?seed=3&christmas=0"), false);
  assert.equal(christmas(day(7, 4), "?seed=3"), false);
  assert.equal(christmas(day(12, 25), "?christmas=maybe"), true);
});

test("the grown-ups' switch beats the date, and the address beats the switch", () => {
  assert.equal(christmas(day(7, 4), "", true), true);
  assert.equal(christmas(day(12, 25), "", false), false);
  assert.equal(christmas(day(12, 25), "", null), true);
  assert.equal(christmas(day(7, 4), "?christmas=0", true), false);
  assert.equal(christmas(day(12, 25), "?christmas=1", false), true);
});

test("Halloween comes by itself all through October", () => {
  for (const [m, d] of [[10, 1], [10, 15], [10, 31]]) assert.equal(theme(day(m, d)), "halloween", `${d}/${m}`);
  for (const [m, d] of [[9, 30], [11, 1], [7, 4]]) assert.equal(theme(day(m, d)), "everyday", `${d}/${m}`);
  assert.equal(theme(day(12, 25)), "christmas");
});

test("the chooser and the address pick Halloween too", () => {
  assert.equal(theme(day(7, 4), "", "halloween"), "halloween");
  assert.equal(theme(day(10, 20), "", "everyday"), "everyday");
  assert.equal(theme(day(10, 20), "", "christmas"), "christmas");
  assert.equal(theme(day(7, 4), "?halloween=1"), "halloween");
  assert.equal(theme(day(10, 20), "?halloween=0"), "everyday");
  assert.equal(theme(day(10, 20), "?christmas=0&halloween=0"), "everyday");
  assert.equal(theme(day(12, 25), "?christmas=0&halloween=0"), "everyday");
  assert.equal(theme(day(7, 4), "?halloween=0", "halloween"), "everyday");
});
