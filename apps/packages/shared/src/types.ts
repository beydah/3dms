/**
 * Shared Domain Contracts for 3DMS (3D Management System).
 * Synchronized 1:1 with Laravel 13 API Resources and Next.js 16 Storefront.
 */

export type UserRole = "customer" | "staff" | "admin";

export type OrderStatus =
  | "pending"
  | "slicing"
  | "printing"
  | "post_processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export const ORDER_FUNNEL_STAGES: readonly OrderStatus[] = [
  "pending",
  "slicing",
  "printing",
  "post_processing",
  "shipped",
  "delivered",
] as const;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending Review",
  slicing: "Slicing G-Code",
  printing: "Printing Active",
  post_processing: "Post-Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export type QuoteStatus =
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "converted";

export type FilamentMaterial = "PLA" | "PETG" | "ABS" | "TPU" | "RESIN";

export type AssetFormat = "stl" | "3mf" | "glb";

export type FulfillmentType = "physical_print" | "digital_download";

export type PreviewPreset =
  | "precision-gear"
  | "voronoi-lantern"
  | "robot-actuator"
  | "desk-monolith"
  | "turbine-core"
  | "brutalist-pavilion";

export interface DimensionsMm {
  x: number;
  y: number;
  z: number;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
}

export interface Filament {
  id: number;
  name: string;
  material: FilamentMaterial;
  brand: string;
  color_name: string;
  color_hex: string;
  diameter_mm: number;
  price_per_gram_cents: number;
  stock_grams: number;
  low_stock_threshold_grams: number;
  is_low_stock: boolean;
  is_active: boolean;
  created_at?: string;
}

export interface Model3D {
  id: number;
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  asset_format: AssetFormat;
  has_downloadable_asset: boolean;
  asset_size_bytes: number;
  preview_preset: PreviewPreset;
  base_price_cents: number;
  digital_price_cents: number;
  estimated_weight_grams: number;
  estimated_print_minutes: number;
  dimensions_mm: DimensionsMm;
  triangle_count: number;
  is_featured: boolean;
  is_published: boolean;
  downloads_count: number;
  created_at?: string;
}

export interface OrderItem {
  id: number;
  model_3d_id: number | null;
  filament_id: number | null;
  quantity: number;
  scale_percent: number;
  infill_percent: number;
  layer_height_mm: number;
  estimated_weight_grams: number;
  unit_price_cents: number;
  line_total_cents: number;
  model_snapshot: {
    id?: number;
    slug: string;
    title: string;
    category: string;
    asset_format: AssetFormat;
    preview_preset: PreviewPreset;
    base_price_cents: number;
    digital_price_cents?: number;
    estimated_weight_grams: number;
    dimensions_mm: DimensionsMm;
  };
  filament_snapshot: {
    id?: number;
    name: string;
    material: FilamentMaterial;
    brand?: string;
    color_name: string;
    color_hex: string;
    price_per_gram_cents?: number;
  } | null;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  changed_by: string;
  timestamp: string;
}

export interface ShippingAddress {
  recipient: string;
  line1: string;
  city: string;
  country: string;
  postal_code: string;
}

export interface Order {
  id: number;
  order_number: string;
  status: OrderStatus;
  allowed_next_statuses: OrderStatus[];
  fulfillment_type: FulfillmentType;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
  shipping_address: ShippingAddress | null;
  notes: string | null;
  status_history: OrderStatusEvent[];
  customer?: UserProfile;
  items: OrderItem[];
  created_at: string;
  updated_at?: string;
}

export interface CustomQuote {
  id: number;
  quote_number: string;
  customer_name: string;
  customer_email: string;
  project_title: string;
  asset_format: AssetFormat;
  asset_original_name: string | null;
  has_uploaded_file: boolean;
  volume_cm3: number;
  estimated_weight_grams: number;
  infill_percent: number;
  layer_height_mm: number;
  quantity: number;
  estimated_price_cents: number;
  estimated_print_minutes: number;
  status: QuoteStatus;
  notes: string | null;
  admin_notes: string | null;
  filament?: Filament;
  created_at: string;
}

export interface DashboardMetrics {
  total_revenue_cents: number;
  total_orders: number;
  active_production_orders: number;
  published_models: number;
  low_stock_filaments: number;
  total_filament_stock_grams: number;
  pending_quotes: number;
  funnel: Record<OrderStatus, number>;
}

export interface SignedDownloadPayload {
  download_url: string;
  expires_at: string;
  filename: string;
  sha256: string | null;
  size_bytes: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
  meta: Record<string, unknown>;
}
