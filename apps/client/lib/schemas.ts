import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
    email: z.string().trim().email("Enter a valid email address.").max(160),
    password: z.string().min(8, "Password must be at least 8 characters.").max(128),
    password_confirmation: z.string().min(8),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match.",
    path: ["password_confirmation"],
  });

export const shippingAddressSchema = z.object({
  recipient: z.string().trim().min(2, "Recipient name is required.").max(120),
  line1: z.string().trim().min(4, "Street address is required.").max(180),
  city: z.string().trim().min(2, "City is required.").max(80),
  country: z.string().trim().min(2, "Country code is required.").max(80),
  postal_code: z.string().trim().min(3, "Postal code is required.").max(32),
});

export const customQuoteSchema = z.object({
  customer_name: z.string().trim().min(2, "Name is required.").max(120),
  customer_email: z.string().trim().email("Enter a valid email.").max(160),
  project_title: z.string().trim().min(3, "Project title is required.").max(180),
  filament_id: z.number().int().positive("Select a filament material."),
  volume_cm3: z.number().min(1, "Volume must be at least 1 cm³.").max(50000),
  infill_percent: z.number().int().min(10).max(100),
  layer_height_mm: z.number().min(0.08).max(0.32),
  quantity: z.number().int().min(1).max(500),
  notes: z.string().max(2000).optional(),
});

export const createModelSchema = z.object({
  title: z.string().trim().min(3).max(180),
  summary: z.string().trim().min(10).max(280),
  description: z.string().trim().min(20).max(5000),
  category: z.string().trim().min(2).max(60),
  asset_format: z.enum(["stl", "3mf", "glb"]),
  preview_preset: z.enum([
    "precision-gear",
    "voronoi-lantern",
    "robot-actuator",
    "desk-monolith",
    "turbine-core",
    "brutalist-pavilion",
  ]),
  base_price_cents: z.number().int().min(100),
  digital_price_cents: z.number().int().min(0),
  estimated_weight_grams: z.number().int().min(1),
  estimated_print_minutes: z.number().int().min(5),
  dimensions_x_mm: z.number().min(1),
  dimensions_y_mm: z.number().min(1),
  dimensions_z_mm: z.number().min(1),
});
