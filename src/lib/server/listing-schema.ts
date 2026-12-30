import { MaterialCondition } from "@/generated/prisma/client";
import { z } from "zod";

const listingFields = z.object({
  title: z.string().trim().min(3).max(160),
  materialType: z.string().trim().min(2).max(100),
  composition: z.string().trim().min(3).max(160),
  primaryFiberPct: z.number().int().min(0).max(100).nullable().optional(),
  quantity: z.number().positive().max(100000),
  condition: z.nativeEnum(MaterialCondition),
  dimensionsForm: z.string().trim().min(2).max(200),
  contamination: z.string().trim().min(2).max(200),
  availabilityDate: z.coerce.date(),
  originCity: z.string().trim().min(2).max(100),
  askingPricePrivate: z.number().int().nonnegative(),
  initialOfferPrice: z.number().int().positive(),
  preparationCost: z.number().int().nonnegative().default(0),
  disposalCostSaved: z.number().int().nonnegative().default(0),
});

export const listingInput = listingFields.refine((value) => value.askingPricePrivate <= value.initialOfferPrice, { message: "Harga awal harus di atas batas privat Producer." });
export const listingPatch = listingFields.partial().refine((value) => Object.keys(value).length > 0, { message: "Tidak ada field listing yang diubah." });
