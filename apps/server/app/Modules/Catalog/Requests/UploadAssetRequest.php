<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UploadAssetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $maxKb = max(1024, (int) env('MAX_3D_UPLOAD_KB', 51200));

        return [
            'asset' => ['required', 'file', 'max:'.$maxKb],
        ];
    }
}
