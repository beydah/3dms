<?php

declare(strict_types=1);

namespace App\Modules\Orders\Controllers;

use App\Enums\ApiErrorCode;
use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Requests\StoreOrderRequest;
use App\Modules\Orders\Requests\UpdateOrderStatusRequest;
use App\Modules\Orders\Resources\OrderResource;
use App\Modules\Orders\Services\OrderService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $query = Order::query()
            ->with(['user', 'items'])
            ->latest();

        if (! $user->canManageOperations() || $request->boolean('mine', false)) {
            $query->where('user_id', $user->id);
        }

        if ($request->filled('status') && $request->string('status')->toString() !== 'all') {
            $query->where('status', $request->string('status')->toString());
        }

        $orders = $query->limit(100)->get();

        return ApiResponse::success(
            OrderResource::collection($orders)->resolve(),
            'Orders retrieved successfully.',
            ['total' => $orders->count()],
        );
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($order->user_id !== $user->id && ! $user->canManageOperations()) {
            return ApiResponse::error(
                'You do not have permission to view this order.',
                ApiErrorCode::Forbidden,
                403,
            );
        }

        $order->load(['user', 'items']);

        return ApiResponse::success(
            (new OrderResource($order))->resolve(),
            'Order details loaded.',
        );
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $order = $this->orderService->placeOrder($user, $request->validated());

        return ApiResponse::created(
            (new OrderResource($order))->resolve(),
            'Order placed successfully.',
        );
    }

    public function updateStatus(UpdateOrderStatusRequest $request, Order $order): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();

        $updated = $this->orderService->transitionStatus(
            order: $order,
            targetStatus: OrderStatus::from((string) $request->validated('status')),
            actor: $actor,
            note: $request->validated('note'),
        );

        return ApiResponse::success(
            (new OrderResource($updated))->resolve(),
            'Order stage advanced successfully.',
        );
    }

    public function metrics(): JsonResponse
    {
        return ApiResponse::success(
            $this->orderService->getDashboardMetrics(),
            'Operational telemetry loaded.',
        );
    }
}
