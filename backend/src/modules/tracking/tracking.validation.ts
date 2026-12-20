import { z } from "zod";

export const palletCodeSchema = z.object({
  palletCode: z.string().trim().min(1).max(100)
});

export const trackingListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export type PalletCodeInput = z.infer<typeof palletCodeSchema>;
export type TrackingListInput = z.infer<typeof trackingListSchema>;