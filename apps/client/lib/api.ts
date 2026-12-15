import {
  DEMO_FILAMENTS,
  DEMO_METRICS,
  DEMO_MODELS,
  DEMO_ORDERS,
  DEMO_QUOTES,
} from "./demo-data";
import type {
  ApiResponse,
  CustomQuote,
  DashboardMetrics,
  Filament,
  FulfillmentType,
  Model3D,
  Order,
  OrderStatus,
  QuoteStatus,
  ShippingAddress,
  SignedDownloadPayload,
  UserProfile,
} from "./types";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"
).replace(/\/$/, "");

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
  }
}

async function requestJson<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
    formData?: FormData;
  } = {},
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let fetchBody: BodyInit | undefined;
  if (options.formData) {
    fetchBody = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify(options.body);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: fetchBody,
      signal: controller.signal,
    });

    const json = (await response.json()) as ApiResponse<T>;
    if (!response.ok || !json.success) {
      throw new ApiRequestError(
        json.message || `API request failed (${response.status})`,
        response.status,
        typeof json.meta?.code === "string" ? json.meta.code : undefined,
      );
    }

    return json;
  } finally {
    clearTimeout(timeout);
  }
}

export interface LoadResult<T> {
  data: T;
  mode: "live" | "demo";
}

export async function fetchCatalog(params?: {
  category?: string;
  search?: string;
}): Promise<LoadResult<Model3D[]>> {
  try {
    const searchParams = new URLSearchParams();
    if (params?.category && params.category !== "all") {
      searchParams.set("category", params.category);
    }
    if (params?.search) {
      searchParams.set("search", params.search);
    }
    const qs = searchParams.toString();
    const res = await requestJson<Model3D[]>(`/models${qs ? `?${qs}` : ""}`);
    return { data: res.data, mode: "live" };
  } catch {
    let filtered = [...DEMO_MODELS];
    if (params?.category && params.category !== "all") {
      filtered = filtered.filter((m) => m.category === params.category);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q),
      );
    }
    return { data: filtered, mode: "demo" };
  }
}

export async function fetchModelBySlug(slug: string): Promise<LoadResult<Model3D | null>> {
  try {
    const res = await requestJson<Model3D>(`/models/${encodeURIComponent(slug)}`);
    return { data: res.data, mode: "live" };
  } catch {
    const found = DEMO_MODELS.find((m) => m.slug === slug) ?? null;
    return { data: found, mode: "demo" };
  }
}

export async function fetchFilaments(): Promise<LoadResult<Filament[]>> {
  try {
    const res = await requestJson<Filament[]>("/filaments");
    return { data: res.data, mode: "live" };
  } catch {
    return { data: DEMO_FILAMENTS, mode: "demo" };
  }
}

export async function loginRequest(payload: {
  email: string;
  password: string;
}): Promise<{ user: UserProfile; token: string }> {
  const res = await requestJson<{ user: UserProfile; token: string }>("/auth/login", {
    method: "POST",
    body: payload,
  });
  return res.data;
}

export async function registerRequest(payload: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}): Promise<{ user: UserProfile; token: string }> {
  const res = await requestJson<{ user: UserProfile; token: string }>("/auth/register", {
    method: "POST",
    body: payload,
  });
  return res.data;
}

export async function fetchOrders(token: string | null): Promise<LoadResult<Order[]>> {
  if (!token || token.startsWith("demo_")) {
    return { data: DEMO_ORDERS, mode: "demo" };
  }
  try {
    const res = await requestJson<Order[]>("/orders", { token });
    return { data: res.data, mode: "live" };
  } catch {
    return { data: DEMO_ORDERS, mode: "demo" };
  }
}

export async function createOrderRequest(
  token: string | null,
  payload: {
    fulfillment_type: FulfillmentType;
    shipping_address: ShippingAddress | null;
    notes?: string;
    items: Array<{
      model_3d_id: number;
      filament_id: number | null;
      quantity: number;
      scale_percent: number;
      infill_percent: number;
      layer_height_mm: number;
    }>;
  },
): Promise<Order> {
  const res = await requestJson<Order>("/orders", {
    method: "POST",
    token,
    body: payload,
  });
  return res.data;
}

export async function advanceOrderStatusRequest(
  token: string | null,
  orderId: number,
  status: OrderStatus,
  note?: string,
): Promise<Order> {
  const res = await requestJson<Order>(`/orders/${orderId}/status`, {
    method: "PATCH",
    token,
    body: { status, note },
  });
  return res.data;
}

export async function requestSignedDownloadUrl(
  token: string | null,
  modelId: number,
): Promise<SignedDownloadPayload> {
  const res = await requestJson<SignedDownloadPayload>(
    `/models/${modelId}/download-url`,
    {
      method: "POST",
      token,
    },
  );
  return res.data;
}

export async function fetchQuotes(token: string | null): Promise<LoadResult<CustomQuote[]>> {
  if (!token || token.startsWith("demo_")) {
    return { data: DEMO_QUOTES, mode: "demo" };
  }
  try {
    const res = await requestJson<CustomQuote[]>("/quotes", { token });
    return { data: res.data, mode: "live" };
  } catch {
    return { data: DEMO_QUOTES, mode: "demo" };
  }
}

export async function submitQuoteRequest(
  token: string | null,
  formData: FormData,
): Promise<CustomQuote> {
  const res = await requestJson<CustomQuote>("/quotes", {
    method: "POST",
    token,
    formData,
  });
  return res.data;
}

export async function reviewQuoteRequest(
  token: string | null,
  quoteId: number,
  status: QuoteStatus,
  adminNotes?: string,
): Promise<CustomQuote> {
  const res = await requestJson<CustomQuote>(`/quotes/${quoteId}/review`, {
    method: "PATCH",
    token,
    body: { status, admin_notes: adminNotes },
  });
  return res.data;
}

export async function fetchAdminMetrics(
  token: string | null,
): Promise<LoadResult<DashboardMetrics>> {
  if (!token || token.startsWith("demo_")) {
    return { data: DEMO_METRICS, mode: "demo" };
  }
  try {
    const res = await requestJson<DashboardMetrics>("/admin/metrics", { token });
    return { data: res.data, mode: "live" };
  } catch {
    return { data: DEMO_METRICS, mode: "demo" };
  }
}

export async function adjustFilamentStockRequest(
  token: string | null,
  filamentId: number,
  deltaGrams: number,
  reason: string,
): Promise<Filament> {
  const res = await requestJson<Filament>(`/filaments/${filamentId}/stock`, {
    method: "PATCH",
    token,
    body: { delta_grams: deltaGrams, reason },
  });
  return res.data;
}

export async function createModelRequest(
  token: string | null,
  payload: Record<string, unknown>,
): Promise<Model3D> {
  const res = await requestJson<Model3D>("/models", {
    method: "POST",
    token,
    body: payload,
  });
  return res.data;
}

export async function deleteModelRequest(
  token: string | null,
  modelId: number,
): Promise<void> {
  await requestJson<null>(`/models/${modelId}`, {
    method: "DELETE",
    token,
  });
}
