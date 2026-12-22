export type UserRole = "client" | "admin";

export type PackageSlug =
  | "identidade-base"
  | "identidade-visual"
  | "branding-completo";

export type OrderStatus =
  | "awaiting_briefing"
  | "ready_to_schedule"
  | "meeting_scheduled"
  | "in_production"
  | "awaiting_review"
  | "completed"
  | "canceled";

export type OrderPhase = "strategy" | "visual";

export type BriefingStatus = "draft" | "submitted";

export type MeetingStatus = "scheduled" | "completed" | "no_show" | "canceled";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface OrderAddonSnapshot {
  slug: string;
  name: string;
  price_cents: number;
  extra_business_days: number;
}

export interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  company_name: string | null;
  tax_id: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  client_id: string;
  package_slug: PackageSlug;
  addons: OrderAddonSnapshot[];
  is_fast_track: boolean;
  base_price_cents: number;
  total_price_cents: number;
  business_days_sla: number;
  status: OrderStatus;
  current_phase: OrderPhase | null;
  revisions_included: number;
  revisions_used: number;
  remaining_business_days: number | null;
  due_date: string | null;
  gateway_payment_id: string | null;
  terms_accepted_at: string | null;
  status_changed_at: string;
  production_started_at: string | null;
  review_started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BriefingRow {
  id: string;
  order_id: string;
  base_answers: Record<string, Json>;
  module_answers: Record<string, Json>;
  references_list: Array<{
    url?: string;
    storage_path?: string;
    justification: string;
  }>;
  status: BriefingStatus;
  reminder_sent_at: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MeetingRow {
  id: string;
  order_id: string;
  cal_booking_uid: string;
  scheduled_at: string;
  meeting_url: string | null;
  status: MeetingStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PresentationRow {
  id: string;
  order_id: string;
  round_number: number;
  stage: OrderPhase;
  pdf_storage_path: string;
  video_url: string | null;
  notes: string | null;
  created_at: string;
}

export interface RevisionRow {
  id: string;
  order_id: string;
  presentation_id: string;
  round_number: number;
  feedback_text: string;
  is_paid_extra: boolean;
  extra_payment_id: string | null;
  created_at: string;
}

export interface FinalDeliverableRow {
  id: string;
  order_id: string;
  zip_storage_path: string;
  brandbook_storage_path: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderStatusEventRow {
  id: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  from_phase: OrderPhase | null;
  to_phase: OrderPhase | null;
  actor_id: string | null;
  source: string;
  idempotency_key: string | null;
  metadata: Record<string, Json>;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow> & Pick<ProfileRow, "id" | "email">;
        Update: Partial<Omit<ProfileRow, "id" | "created_at">>;
      };
      orders: {
        Row: OrderRow;
        Insert: Partial<OrderRow> &
          Pick<
            OrderRow,
            | "client_id"
            | "package_slug"
            | "base_price_cents"
            | "total_price_cents"
            | "business_days_sla"
          >;
        Update: Partial<Omit<OrderRow, "id" | "created_at">>;
      };
      briefings: {
        Row: BriefingRow;
        Insert: Partial<BriefingRow> & Pick<BriefingRow, "order_id">;
        Update: Partial<Omit<BriefingRow, "id" | "order_id" | "created_at">>;
      };
      meetings: {
        Row: MeetingRow;
        Insert: Partial<MeetingRow> &
          Pick<MeetingRow, "order_id" | "cal_booking_uid" | "scheduled_at">;
        Update: Partial<Omit<MeetingRow, "id" | "order_id" | "created_at">>;
      };
      presentations: {
        Row: PresentationRow;
        Insert: Partial<PresentationRow> &
          Pick<PresentationRow, "order_id" | "round_number" | "pdf_storage_path">;
        Update: Partial<Omit<PresentationRow, "id" | "order_id" | "created_at">>;
      };
      revisions: {
        Row: RevisionRow;
        Insert: Partial<RevisionRow> &
          Pick<
            RevisionRow,
            "order_id" | "presentation_id" | "round_number" | "feedback_text"
          >;
        Update: Partial<Omit<RevisionRow, "id" | "order_id" | "created_at">>;
      };
      final_deliverables: {
        Row: FinalDeliverableRow;
        Insert: Partial<FinalDeliverableRow> &
          Pick<FinalDeliverableRow, "order_id" | "zip_storage_path">;
        Update: Partial<
          Omit<FinalDeliverableRow, "id" | "order_id" | "created_at">
        >;
      };
      order_status_events: {
        Row: OrderStatusEventRow;
        Insert: Partial<OrderStatusEventRow> &
          Pick<OrderStatusEventRow, "order_id" | "to_status">;
        Update: never;
      };
    };
  };
}
