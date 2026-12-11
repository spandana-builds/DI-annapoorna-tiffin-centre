import { z } from 'zod';

const optionalPhone = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? undefined : value),
  z.string().trim().regex(/^\d{10,15}$/, 'Enter a phone number with 10 to 15 digits').optional(),
);

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email').max(255).transform((value) => value.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
  phone: optionalPhone,
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email').max(255).transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Password is required').max(72),
});

const imageUrl = z.string().trim().min(1).max(500).refine(
  (value) => value.startsWith('/') || /^https?:\/\//.test(value),
  'Image must be a site path or an http(s) URL',
);

const price = z.union([z.string(), z.number()]).transform((value, ctx) => {
  const raw = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Enter a price greater than 0 with at most 2 decimal places',
    });
    return z.NEVER;
  }
  const [whole, fraction = ''] = raw.split('.');
  const normalized = Number(`${Number(whole)}.${(fraction + '00').slice(0, 2)}`);
  if (normalized <= 0 || normalized > 10000) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Price must be greater than 0 and at most 10000',
    });
    return z.NEVER;
  }
  return normalized;
});

export const menuSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(4).max(500),
  price,
  imageUrl,
  category: z.string().trim().min(2).max(80),
  dietaryType: z.enum(['veg','non-veg']).optional(),
  isAvailable: z.boolean().optional(),
});

export const cartItemSchema = z.object({
  menuItemId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(20, 'Quantity cannot exceed 20'),
});

export const cartQuantitySchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(20, 'Quantity cannot exceed 20'),
});

export const checkoutSchema = z.object({
  notes: z.string().trim().max(300).optional(),
});

export const ORDER_STATUSES = ['placed', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];

export const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const availabilitySchema = z.object({isAvailable:z.boolean()}).strict();
