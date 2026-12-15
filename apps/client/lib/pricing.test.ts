import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateCustomQuoteEstimate,
  calculateModelPrintPrice,
  formatCurrencyCents,
  formatDurationMinutes,
} from "./pricing.ts";

test("calculateModelPrintPrice scales weight cubically with scalePercent", () => {
  const baseline = calculateModelPrintPrice({
    basePriceCents: 3400,
    baseWeightGrams: 100,
    basePrintMinutes: 200,
    filamentPricePerGramCents: 6,
    scalePercent: 100,
    infillPercent: 20,
    layerHeightMm: 0.2,
  });

  const scaledUp = calculateModelPrintPrice({
    basePriceCents: 3400,
    baseWeightGrams: 100,
    basePrintMinutes: 200,
    filamentPricePerGramCents: 6,
    scalePercent: 150,
    infillPercent: 20,
    layerHeightMm: 0.2,
  });

  assert.ok(scaledUp.estimatedWeightGrams > baseline.estimatedWeightGrams * 3);
  assert.ok(scaledUp.unitPriceCents > baseline.unitPriceCents);
});

test("calculateCustomQuoteEstimate applies batch discounts at 5+ and 10+ units", () => {
  const single = calculateCustomQuoteEstimate({
    volumeCm3: 50,
    material: "PETG",
    filamentPricePerGramCents: 8,
    quantity: 1,
  });

  const batch5 = calculateCustomQuoteEstimate({
    volumeCm3: 50,
    material: "PETG",
    filamentPricePerGramCents: 8,
    quantity: 5,
  });

  const batch10 = calculateCustomQuoteEstimate({
    volumeCm3: 50,
    material: "PETG",
    filamentPricePerGramCents: 8,
    quantity: 10,
  });

  assert.equal(single.discountPercent, 0);
  assert.equal(batch5.discountPercent, 8);
  assert.equal(batch10.discountPercent, 15);
  assert.ok(batch10.totalPriceCents < single.unitPriceCents * 10);
});

test("currency and duration formatters produce crisp display output", () => {
  assert.equal(formatCurrencyCents(4820), "$48.20");
  assert.equal(formatDurationMinutes(45), "45m");
  assert.equal(formatDurationMinutes(120), "2h");
  assert.equal(formatDurationMinutes(195), "3h 15m");
});
