<?php

declare(strict_types=1);

namespace App\Modules\Auth\Resources;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $role = $this->role instanceof UserRole
            ? $this->role->value
            : (string) ($this->role ?? UserRole::Customer->value);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $role,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
