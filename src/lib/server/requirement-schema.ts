import { MaterialCondition, RequirementStatus } from "@/generated/prisma/client";
import { z } from "zod";

const requirementFields = z.object({
  title: z.string().trim().min(3).max(160),
  targetMaterial: z.string().trim().min(2).max(100),
  acceptedAlternatives: z.array(z.string().trim().min(2).max(100)).max(10).default([]),
  compositionMinPct: z.number().int().min(0).max(100),
  compositionMaxPct: z.number().int().min(0).max(100),
  acceptableCondition: z.nativeEnum(MaterialCondition),
  minQty: z.number().positive(),
  maxQty: z.number().positive(),
  maxPricePrivate: z.number().int().positive(),
  destinationCity: z.string().trim().min(2).max(100),
  deliveryRadiusKm: z.number().int().positive().max(2000),
  processingCapability: z.string().trim().min(2).max(250),
  processingCostPerKg: z.number().int().nonnegative().default(0),
  comparableAlternativeUnitCost: z.number().int().positive().nullable().optional(),
});

export const requirementInput = requirementFields.refine((value) => value.compositionMinPct <= value.compositionMaxPct, { message: "Rentang komposisi tidak valid." }).refine((value) => value.minQty <= value.maxQty, { message: "Rentang volume tidak valid." });

export const requirementPatch = requirementFields.partial().extend({ status: z.nativeEnum(RequirementStatus).optional() });
