/**
 * Deterministic 3D printing cost, mass, and duration estimator.
 * Matches Laravel PricingCalculatorService exactly for zero-drift preview pricing.
 */

import type { FilamentMaterial } from "./types";

export const MATERIAL_DENSITY_G_PER_CM3: Record<FilamentMaterial, number> = {
  PLA: 1.24,
  PETG: 1.27,
  ABS: 1.04,
  TPU: 1.21,
  RESIN: 1.15,
};

const BASE_MACHINE_SETUP_CENTS = 650;
const MACHINE_RATE_CENTS_PER_HOUR = 320;

export interface ModelPrintEstimateInput {
  basePriceCents: number;
  baseWeightGrams: number;
  basePrintMinutes: number;
  filamentPricePerGramCents: number;
  scalePercent?: number;
  infillPercent?: number;
  layerHeightMm?: number;
}

export interface ModelPrintEstimateResult {
  estimatedWeightGrams: number;
  estimatedPrintMinutes: number;
  unitPriceCents: number;
}

export function calculateModelPrintPrice(
  input: ModelPrintEstimateInput,
): ModelPrintEstimateResult {
  const scalePercent = input.scalePercent ?? 100;
  const infillPercent = input.infillPercent ?? 20;
  const layerHeightMm = input.layerHeightMm ?? 0.2;

  const scaleFactor = Math.max(0.5, Math.min(2.0, scalePercent / 100));
  const volumeMultiplier = scaleFactor ** 3;
  const infillMultiplier =
    0.55 + (Math.max(10, Math.min(100, infillPercent)) / 100) * 0.9;
  const layerMultiplier = 0.2 / Math.max(0.08, Math.min(0.32, layerHeightMm));

  const estimatedWeightGrams = Math.max(
    1,
    Math.round(input.baseWeightGrams * volumeMultiplier * infillMultiplier),
  );
  const estimatedPrintMinutes = Math.max(
    10,
    Math.round(
      input.basePrintMinutes *
        volumeMultiplier *
        layerMultiplier *
        (0.75 + infillMultiplier * 0.25),
    ),
  );

  const materialCost = estimatedWeightGrams * input.filamentPricePerGramCents;
  const machineCost = Math.round(
    (estimatedPrintMinutes / 60) * MACHINE_RATE_CENTS_PER_HOUR,
  );
  const unitPriceCents = Math.max(
    input.basePriceCents,
    Math.round(input.basePriceCents * 0.45) +
      BASE_MACHINE_SETUP_CENTS +
      materialCost +
      machineCost,
  );

  return {
    estimatedWeightGrams,
    estimatedPrintMinutes,
    unitPriceCents,
  };
}

export interface CustomQuoteEstimateInput {
  volumeCm3: number;
  material: FilamentMaterial;
  filamentPricePerGramCents: number;
  infillPercent?: number;
  layerHeightMm?: number;
  quantity?: number;
}

export interface CustomQuoteEstimateResult {
  estimatedWeightGrams: number;
  estimatedPrintMinutes: number;
  unitPriceCents: number;
  totalPriceCents: number;
  discountPercent: number;
}

export function calculateCustomQuoteEstimate(
  input: CustomQuoteEstimateInput,
): CustomQuoteEstimateResult {
  const density = MATERIAL_DENSITY_G_PER_CM3[input.material] ?? 1.24;
  const infillPercent = Math.max(10, Math.min(100, input.infillPercent ?? 20));
  const layerHeightMm = Math.max(0.08, Math.min(0.32, input.layerHeightMm ?? 0.2));
  const quantity = Math.max(1, Math.min(500, Math.round(input.quantity ?? 1)));
  const volumeCm3 = Math.max(1, input.volumeCm3);

  const shellAndInfillRatio = 0.35 + (infillPercent / 100) * 0.65;
  const layerMultiplier = 0.2 / layerHeightMm;

  const weightPerUnit = Math.max(
    5,
    Math.round(volumeCm3 * density * shellAndInfillRatio),
  );
  const minutesPerUnit = Math.max(
    15,
    Math.round(volumeCm3 * 2.4 * shellAndInfillRatio * layerMultiplier),
  );

  const materialCost = weightPerUnit * input.filamentPricePerGramCents;
  const machineCost = Math.round(
    (minutesPerUnit / 60) * MACHINE_RATE_CENTS_PER_HOUR,
  );
  const unitPriceCents = BASE_MACHINE_SETUP_CENTS + materialCost + machineCost;

  const discount = quantity >= 10 ? 0.85 : quantity >= 5 ? 0.92 : 1.0;
  const discountPercent = Math.round((1 - discount) * 100);
  const totalPriceCents = Math.round(unitPriceCents * quantity * discount);

  return {
    estimatedWeightGrams: weightPerUnit * quantity,
    estimatedPrintMinutes: minutesPerUnit * quantity,
    unitPriceCents,
    totalPriceCents,
    discountPercent,
  };
}

export function formatCurrencyCents(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatDurationMinutes(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}
