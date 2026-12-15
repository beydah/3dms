<?php

declare(strict_types=1);

namespace App\Modules\Quotes\Services;

use App\Modules\Filaments\Models\Filament;

class PricingCalculatorService
{
    private const MATERIAL_DENSITY_G_PER_CM3 = [
        'PLA' => 1.24,
        'PETG' => 1.27,
        'ABS' => 1.04,
        'TPU' => 1.21,
        'RESIN' => 1.15,
    ];

    private const BASE_MACHINE_SETUP_CENTS = 650;

    private const MACHINE_RATE_CENTS_PER_HOUR = 320;

    /**
     * Authoritative print cost, weight, and print duration estimator for catalog models.
     *
     * @return array{
     *     estimated_weight_grams: int,
     *     estimated_print_minutes: int,
     *     unit_price_cents: int
     * }
     */
    public function calculateModelPrintPrice(
        int $basePriceCents,
        int $baseWeightGrams,
        int $basePrintMinutes,
        int $filamentPricePerGramCents,
        int $scalePercent = 100,
        int $infillPercent = 20,
        float $layerHeightMm = 0.20,
    ): array {
        $scaleFactor = max(0.5, min(2.0, $scalePercent / 100));
        $volumeMultiplier = $scaleFactor ** 3;
        $infillMultiplier = 0.55 + (max(10, min(100, $infillPercent)) / 100) * 0.9;
        $layerMultiplier = 0.20 / max(0.08, min(0.32, $layerHeightMm));

        $weightGrams = max(1, (int) round($baseWeightGrams * $volumeMultiplier * $infillMultiplier));
        $printMinutes = max(10, (int) round($basePrintMinutes * $volumeMultiplier * $layerMultiplier * (0.75 + $infillMultiplier * 0.25)));

        $materialCost = $weightGrams * $filamentPricePerGramCents;
        $machineCost = (int) round(($printMinutes / 60) * self::MACHINE_RATE_CENTS_PER_HOUR);
        $unitPriceCents = max(
            $basePriceCents,
            (int) round($basePriceCents * 0.45) + self::BASE_MACHINE_SETUP_CENTS + $materialCost + $machineCost,
        );

        return [
            'estimated_weight_grams' => $weightGrams,
            'estimated_print_minutes' => $printMinutes,
            'unit_price_cents' => $unitPriceCents,
        ];
    }

    /**
     * Authoritative quote estimator from mesh volume (cm^3) and material choice.
     *
     * @return array{
     *     estimated_weight_grams: int,
     *     estimated_print_minutes: int,
     *     unit_price_cents: int,
     *     total_price_cents: int
     * }
     */
    public function calculateCustomQuote(
        float $volumeCm3,
        Filament $filament,
        int $infillPercent = 20,
        float $layerHeightMm = 0.20,
        int $quantity = 1,
    ): array {
        $density = self::MATERIAL_DENSITY_G_PER_CM3[$filament->material->value] ?? 1.24;
        $shellAndInfillRatio = 0.35 + (max(10, min(100, $infillPercent)) / 100) * 0.65;
        $layerMultiplier = 0.20 / max(0.08, min(0.32, $layerHeightMm));

        $weightPerUnit = max(5, (int) round($volumeCm3 * $density * $shellAndInfillRatio));
        $minutesPerUnit = max(15, (int) round($volumeCm3 * 2.4 * $shellAndInfillRatio * $layerMultiplier));

        $materialCost = $weightPerUnit * $filament->price_per_gram_cents;
        $machineCost = (int) round(($minutesPerUnit / 60) * self::MACHINE_RATE_CENTS_PER_HOUR);
        $unitPriceCents = self::BASE_MACHINE_SETUP_CENTS + $materialCost + $machineCost;

        // Volume discount for batch runs
        $discount = match (true) {
            $quantity >= 10 => 0.85,
            $quantity >= 5 => 0.92,
            default => 1.0,
        };

        $totalPriceCents = (int) round($unitPriceCents * $quantity * $discount);

        return [
            'estimated_weight_grams' => $weightPerUnit * $quantity,
            'estimated_print_minutes' => $minutesPerUnit * $quantity,
            'unit_price_cents' => $unitPriceCents,
            'total_price_cents' => $totalPriceCents,
        ];
    }
}
