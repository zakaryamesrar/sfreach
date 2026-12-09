import { z } from "zod";

/**
 * URL pubblici: solo schema http/https. z.string().url() da solo accetterebbe
 * anche "javascript:" e "data:", che finirebbero in <a href> / <img src>.
 */
const httpUrl = z
  .string()
  .url()
  .refine((value) => /^https?:\/\//i.test(value), {
    message: "Sono ammessi solo URL http/https",
  });

/** Schema del payload inviato da MuseAI a POST /api/batches. */

export const museInfluencerSchema = z.object({
  username: z.string().min(1).max(80),
  platform: z.enum(["tiktok", "instagram", "youtube"]),
  profile_url: httpUrl,
  profile_picture: httpUrl.nullish(),
  followers: z.number().int().nonnegative(),
  engagement_rate: z.number().nonnegative().max(100),
  niche: z.string().min(1).max(60),
  content_description: z.string().max(2000).nullish(),
  evaluation: z.object({
    score: z.number().int().min(0).max(100),
    evaluation_summary: z.string().min(1).max(4000),
    strengths: z.array(z.string().max(300)).max(10).nullish(),
    weaknesses: z.array(z.string().max(300)).max(10).nullish(),
    relevance_reason: z.string().max(2000).nullish(),
  }),
});

export const museBatchSchema = z.object({
  batch_reference: z.string().min(1).max(120),
  influencers: z.array(museInfluencerSchema).min(1).max(200),
});

export type MuseBatchPayload = z.infer<typeof museBatchSchema>;
export type MuseInfluencer = z.infer<typeof museInfluencerSchema>;
