/**
 * Tipe database. Setelah projek Supabase dibuat, file ini bisa dibuat ulang:
 *   npx supabase gen types typescript --project-id <PROJECT_ID> > src/lib/supabase/database.types.ts
 * Sampai saat itu, tipe ditulis manual sesuai supabase/migrations.
 */
export type UserRole = "user" | "admin";
export type OrderStatus = "pending" | "paid" | "failed" | "expired" | "cancelled" | "refunded";
export type OrderKind = "new" | "extend";
export type PromoType = "percent" | "fixed";
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Insert: kolom ber-default (K) opsional, sisanya wajib. */
type InsertOf<Row, K extends keyof Row> = Omit<Row, K> & Partial<Pick<Row, K>>;
type TableOf<Row, K extends keyof Row> = {
  Row: Row;
  Insert: InsertOf<Row, K>;
  Update: Partial<Row>;
  Relationships: [];
};

export type PackageRow = {
  id: string;
  code: string;
  name: string;
  duration_days: number | null;
  is_lifetime: boolean;
  discount_percent: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};
export type CustomDurationRulesRow = {
  id: boolean;
  is_active: boolean;
  min_days: number;
  max_days: number | null;
  discount_percent: number;
  updated_at: string;
};
export type PromoCodeRow = {
  id: string;
  code: string;
  type: PromoType;
  value: number;
  min_amount: number;
  max_uses: number | null;
  max_uses_per_user: number;
  used_count: number;
  valid_from: string | null;
  valid_until: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
export type ProjectRow = {
  id: string;
  user_id: string;
  template_id: string;
  title: string;
  slug: string | null;
  draft_slug: string | null;
  draft_data: Json;
  published_data: Json | null;
  qr_config: Json;
  pending_days: number;
  publish_deadline: string | null;
  first_published_at: string | null;
  last_published_at: string | null;
  active_until: string | null;
  is_lifetime: boolean;
  purge_after: string | null;
  retention_days: number;
  purge_notice_at: string | null;
  media_purged_at: string | null;
  disabled_at: string | null;
  disabled_reason: string | null;
  is_free_claim: boolean;
  created_at: string;
  updated_at: string;
};
export type OrderRow = {
  id: string;
  order_code: string;
  user_id: string;
  project_id: string;
  kind: OrderKind;
  package_id: string | null;
  package_name: string;
  is_lifetime: boolean;
  days: number | null;
  price_per_day: number;
  subtotal: number;
  package_discount: number;
  promo_discount: number;
  promo_code_id: string | null;
  gross_amount: number;
  status: OrderStatus;
  snap_token: string | null;
  snap_redirect_url: string | null;
  midtrans_transaction_id: string | null;
  payment_type: string | null;
  paid_at: string | null;
  expires_at: string;
  retention_days: number;
  payment_channels: string[] | null;
  payment_method: string | null;
  created_at: string;
  updated_at: string;
};
export type PaymentNotificationRow = {
  id: number;
  order_code: string;
  transaction_id: string;
  transaction_status: string;
  fraud_status: string | null;
  status_code: string;
  gross_amount: string;
  signature_valid: boolean;
  amount_valid: boolean;
  raw: Json;
  processed_at: string | null;
  received_at: string;
};
export type PromoRedemptionRow = { id: string; promo_code_id: string; user_id: string; order_id: string; created_at: string };

export type ProjectImageRow = {
  id: string;
  project_id: string;
  user_id: string;
  path: string;
  bytes: number;
  width: number;
  height: number;
  created_at: string;
};

/** Rekaman suara milik projek (bucket publik project-audio). */
export type ProjectAudioRow = {
  id: string;
  project_id: string;
  user_id: string;
  path: string;
  bytes: number;
  seconds: number;
  created_at: string;
};

/** Strip photobooth kiriman penerima kado (bucket privat booth-strips). */
export type BoothStripRow = {
  id: string;
  project_id: string;
  path: string;
  bytes: number;
  width: number;
  height: number;
  created_at: string;
};

export type JanjiResponseRow = {
  id: string;
  project_id: string;
  kind: "signature" | "wish";
  path: string | null;
  text: string | null;
  created_at: string;
};

export type MusicTrackRow = {
  id: string;
  title: string;
  artist: string | null;
  file_path: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ProjectSlugHistoryRow = { old_slug: string; project_id: string; replaced_at: string };
export type ProjectDailyViewsRow = { project_id: string; day: string; views: number };
/** Hasil list_media_purge: projek berakhir yang fotonya masih tersimpan. */
export type MediaPurgeRow = {
  project_id: string;
  user_id: string;
  template_id: string;
  title: string;
  expired_at: string;
  purge_at: string;
  notice_at: string | null;
  awaiting_payment: boolean;
  files: number;
  bytes: number;
};

export type AdminAuditLogRow = {
  id: number;
  admin_id: string | null;
  action: string;
  target_table: string;
  target_id: string | null;
  payload: Json;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["categories"]["Insert"]>;
        Relationships: [];
      };
      templates: {
        Row: {
          id: string;
          slug: string;
          component_key: string;
          category_id: string;
          name: string;
          tagline: string | null;
          description: string | null;
          thumbnail_path: string | null;
          price_per_day: number;
          lifetime_price: number | null;
          promo_percent: number;
          promo_until: string | null;
          is_visible: boolean;
          is_featured: boolean;
          is_free: boolean;
          free_days: number | null;
          demo_music_id: string | null;
          demo_spotify: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          component_key: string;
          category_id: string;
          name: string;
          tagline?: string | null;
          description?: string | null;
          thumbnail_path?: string | null;
          price_per_day: number;
          lifetime_price?: number | null;
          promo_percent?: number;
          promo_until?: string | null;
          is_visible?: boolean;
          is_featured?: boolean;
          is_free?: boolean;
          free_days?: number | null;
          demo_music_id?: string | null;
          demo_spotify?: string | null;
          sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["templates"]["Insert"]>;
        Relationships: [];
      };
      packages: TableOf<PackageRow, "id" | "is_lifetime" | "discount_percent" | "is_active" | "sort_order" | "created_at" | "updated_at">;
      custom_duration_rules: TableOf<CustomDurationRulesRow, "id" | "is_active" | "min_days" | "max_days" | "discount_percent" | "updated_at">;
      promo_codes: TableOf<
        PromoCodeRow,
        "id" | "min_amount" | "max_uses" | "max_uses_per_user" | "used_count" | "valid_from" | "valid_until" | "is_active" | "created_at" | "updated_at"
      >;
      projects: TableOf<
        ProjectRow,
        | "id"
        | "slug"
        | "draft_slug"
        | "draft_data"
        | "published_data"
        | "qr_config"
        | "pending_days"
        | "publish_deadline"
        | "first_published_at"
        | "last_published_at"
        | "active_until"
        | "is_lifetime"
        | "is_free_claim"
        | "purge_after"
        | "retention_days"
        | "purge_notice_at"
        | "media_purged_at"
        | "disabled_at"
        | "disabled_reason"
        | "created_at"
        | "updated_at"
      >;
      orders: TableOf<
        OrderRow,
        | "id"
        | "package_id"
        | "is_lifetime"
        | "package_discount"
        | "promo_discount"
        | "promo_code_id"
        | "status"
        | "snap_token"
        | "snap_redirect_url"
        | "midtrans_transaction_id"
        | "payment_type"
        | "paid_at"
        | "payment_channels"
        | "payment_method"
        | "retention_days"
        | "created_at"
        | "updated_at"
      >;
      payment_notifications: TableOf<PaymentNotificationRow, "id" | "fraud_status" | "processed_at" | "received_at">;
      promo_redemptions: TableOf<PromoRedemptionRow, "id" | "created_at">;
      project_images: TableOf<ProjectImageRow, "id" | "created_at">;
      project_audio: TableOf<ProjectAudioRow, "id" | "created_at">;
      booth_strips: TableOf<BoothStripRow, "id" | "created_at">;
      janji_responses: TableOf<JanjiResponseRow, "id" | "created_at">;
      project_slug_history: TableOf<ProjectSlugHistoryRow, "replaced_at">;
      project_daily_views: TableOf<ProjectDailyViewsRow, "views">;
      admin_audit_logs: TableOf<AdminAuditLogRow, "id" | "admin_id" | "target_id" | "payload" | "created_at">;
      music_tracks: TableOf<MusicTrackRow, "id" | "artist" | "is_active" | "sort_order" | "created_at" | "updated_at">;
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      apply_paid_order: {
        Args: { p_order_code: string; p_transaction_id: string; p_payment_type: string; p_paid_at?: string };
        Returns: boolean;
      };
      publish_project: {
        Args: { p_project_id: string; p_user_id: string; p_slug: string; p_data: Json };
        Returns: { slug: string; active_until: string | null; is_lifetime: boolean; first_publish: boolean }[];
      };
      resolve_slug: { Args: { p_slug: string }; Returns: string | null };
      increment_view: { Args: { p_project_id: string }; Returns: undefined };
      assert_admin: { Args: { p_admin_id: string }; Returns: undefined };
      admin_set_project_disabled: {
        Args: { p_admin_id: string; p_project_id: string; p_disabled: boolean; p_reason?: string | null };
        Returns: undefined;
      };
      admin_extend_project: {
        Args: { p_admin_id: string; p_project_id: string; p_days: number | null; p_lifetime: boolean; p_note?: string | null };
        Returns: undefined;
      };
      claim_free_template: { Args: { p_user_id: string; p_template_id: string; p_title: string; p_draft: Json }; Returns: string };
      list_media_purge: { Args: { p_limit?: number }; Returns: MediaPurgeRow[] };
      claim_media_purge: { Args: { p_project_id: string }; Returns: boolean };
      list_purged_files: { Args: { p_limit?: number }; Returns: { bucket: string; id: string; path: string }[] };
      admin_stats: { Args: { p_from: string; p_to: string }; Returns: Json };
      project_editable: {
        Args: { p_is_lifetime: boolean; p_active_until: string | null; p_pending_days: number; p_publish_deadline: string | null };
        Returns: boolean;
      };
    };
    Enums: { user_role: UserRole; order_status: OrderStatus; order_kind: OrderKind; promo_type: PromoType };
    CompositeTypes: Record<string, never>;
  };
};
