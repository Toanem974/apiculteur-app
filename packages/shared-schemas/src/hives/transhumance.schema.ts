import { z } from 'zod';

const transhumanceDateSchema = z.iso.datetime().or(z.date());

const transhumanceApiarySummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
});

export const hiveTranshumanceSchema = z.object({
  id: z.string(),
  hiveId: z.string(),
  apiaryId: z.string().nullable(),
  locationName: z.string(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  arrivedAt: transhumanceDateSchema,
  departedAt: transhumanceDateSchema.nullable(),
  notes: z.string().nullable(),
  createdAt: transhumanceDateSchema,
  updatedAt: transhumanceDateSchema,
  apiary: transhumanceApiarySummarySchema.nullable().optional(),
});

export const createHiveTranshumanceSchema = z.object({
  apiaryId: z.string().nullable().optional(),
  locationName: z.string().trim().min(1).max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  arrivedAt: transhumanceDateSchema,
  departedAt: transhumanceDateSchema.nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const updateHiveTranshumanceSchema = createHiveTranshumanceSchema.partial();

export type HiveTranshumance = z.infer<typeof hiveTranshumanceSchema>;
export type CreateHiveTranshumance = z.infer<
  typeof createHiveTranshumanceSchema
>;
export type UpdateHiveTranshumance = z.infer<
  typeof updateHiveTranshumanceSchema
>;

