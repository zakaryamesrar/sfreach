export type Platform = "tiktok" | "instagram" | "youtube";

export type ApprovalStatus = "pending" | "accepted" | "rejected";

export type BatchStatus = "processing" | "ready" | "error";

export interface Batch {
  id: string;
  batch_reference: string;
  status: BatchStatus;
  total_influencers: number;
  submitted_at: string;
  processed_at: string | null;
}

export interface Influencer {
  id: string;
  batch_id: string;
  username: string;
  platform: Platform;
  profile_url: string;
  profile_picture: string | null;
  followers: number;
  engagement_rate: number;
  niche: string;
  content_description: string | null;
  approval_status: ApprovalStatus;
  created_at: string;
  reviewed_at: string | null;
}

export interface Evaluation {
  id: string;
  influencer_id: string;
  score: number;
  evaluation_summary: string;
  strengths: string[] | null;
  weaknesses: string[] | null;
  relevance_reason: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  influencer_id: string | null;
  batch_id: string | null;
  user_id: string | null;
  action: string;
  previous_status: ApprovalStatus | null;
  new_status: ApprovalStatus | null;
  created_at: string;
}

/** Influencer with its MuseAI evaluation joined. */
export interface InfluencerWithEvaluation extends Influencer {
  evaluation: Evaluation | null;
}

export interface OverviewStats {
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
}

export interface BatchWithProgress extends Batch {
  pending: number;
  accepted: number;
  rejected: number;
}

export interface ActivityEntry extends ActivityLog {
  influencer_username: string | null;
  batch_reference: string | null;
}
