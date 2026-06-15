const test = require("node:test");
const assert = require("node:assert");
const { cosineSimilarity } = require("../src/utils/vectorMath");
const { areColorsCompatible } = require("../src/utils/colorTheory");

test("cosine similarity handles empty and matching vectors", () => {
  assert.strictEqual(cosineSimilarity([], []), 0);
  assert.strictEqual(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.strictEqual(cosineSimilarity([1], [1, 2]), 0);
});

test("color compatibility handles missing colors", () => {
  assert.strictEqual(areColorsCompatible(undefined, "red"), true);
  assert.strictEqual(areColorsCompatible("black", "white"), true);
});
