<?php

declare(strict_types=1);

namespace App\Modules\Quotes\Controllers;

use App\Enums\AssetFormat;
use App\Enums\QuoteStatus;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Filaments\Models\Filament;
use App\Modules\Files\Services\AssetSecurityService;
use App\Modules\Quotes\Models\Quote;
use App\Modules\Quotes\Requests\ReviewQuoteRequest;
use App\Modules\Quotes\Requests\StoreQuoteRequest;
use App\Modules\Quotes\Resources\QuoteResource;
use App\Modules\Quotes\Services\PricingCalculatorService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class QuoteController extends Controller
{
    public function __construct(
        private readonly PricingCalculatorService $pricingCalculator,
        private readonly AssetSecurityService $assetSecurity,
    ) {}

    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $query = Quote::query()
            ->with('filament')
            ->latest();

        if (! $user->canManageOperations()) {
            $query->where(static function ($q) use ($user): void {
                $q->where('user_id', $user->id)
                    ->orWhere('customer_email', $user->email);
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        $quotes = $query->limit(100)->get();

        return ApiResponse::success(
            QuoteResource::collection($quotes)->resolve(),
            'Custom print quotes retrieved.',
            ['total' => $quotes->count()],
        );
    }

    public function store(StoreQuoteRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $filament = Filament::query()->findOrFail((int) $validated['filament_id']);

        $infill = (int) ($validated['infill_percent'] ?? 20);
        $layerHeight = (float) ($validated['layer_height_mm'] ?? 0.20);
        $quantity = (int) ($validated['quantity'] ?? 1);
        $volumeCm3 = (float) $validated['volume_cm3'];

        $estimate = $this->pricingCalculator->calculateCustomQuote(
            volumeCm3: $volumeCm3,
            filament: $filament,
            infillPercent: $infill,
            layerHeightMm: $layerHeight,
            quantity: $quantity,
        );

        $assetPath = null;
        $assetOriginalName = null;
        $assetFormat = isset($validated['asset_format'])
            ? AssetFormat::from((string) $validated['asset_format'])
            : AssetFormat::STL;

        if ($request->hasFile('asset')) {
            $stored = $this->assetSecurity->inspectAndStore($request->file('asset'), 'quotes');
            $assetPath = $stored['path'];
            $assetOriginalName = $stored['original_name'];
            $assetFormat = $stored['format'];
        }

        $quote = Quote::query()->create([
            'quote_number' => 'QTE-'.strtoupper(Str::random(8)),
            'user_id' => $request->user()?->id,
            'filament_id' => $filament->id,
            'customer_name' => trim((string) $validated['customer_name']),
            'customer_email' => strtolower(trim((string) $validated['customer_email'])),
            'project_title' => trim((string) $validated['project_title']),
            'asset_format' => $assetFormat,
            'asset_path' => $assetPath,
            'asset_original_name' => $assetOriginalName,
            'volume_cm3' => $volumeCm3,
            'estimated_weight_grams' => $estimate['estimated_weight_grams'],
            'infill_percent' => $infill,
            'layer_height_mm' => $layerHeight,
            'quantity' => $quantity,
            'estimated_price_cents' => $estimate['total_price_cents'],
            'estimated_print_minutes' => $estimate['estimated_print_minutes'],
            'status' => QuoteStatus::Submitted,
            'notes' => $validated['notes'] ?? null,
        ]);

        $quote->load('filament');

        return ApiResponse::created(
            (new QuoteResource($quote))->resolve(),
            'Custom 3D print quote calculated and submitted.',
        );
    }

    public function review(ReviewQuoteRequest $request, Quote $quote): JsonResponse
    {
        $validated = $request->validated();

        $quote->update([
            'status' => QuoteStatus::from((string) $validated['status']),
            'estimated_price_cents' => $validated['estimated_price_cents'] ?? $quote->estimated_price_cents,
            'admin_notes' => $validated['admin_notes'] ?? $quote->admin_notes,
        ]);

        $quote->load('filament');

        return ApiResponse::success(
            (new QuoteResource($quote))->resolve(),
            'Quote review status updated.',
        );
    }
}
