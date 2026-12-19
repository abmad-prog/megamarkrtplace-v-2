export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      ad_views: {
        Row: {
          ad_id: string;
          id: string;
          viewed_at: string;
          viewer_id: string | null;
          visitor_key: string;
        };
        ComputedFields: never;
        Insert: {
          ad_id: string;
          id?: string;
          viewed_at?: string;
          viewer_id?: string | null;
          visitor_key: string;
        };
        Update: {
          ad_id?: string;
          id?: string;
          viewed_at?: string;
          viewer_id?: string | null;
          visitor_key?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ad_views_ad_id_fkey";
            columns: ["ad_id"];
            isOneToOne: false;
            referencedRelation: "ads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ad_views_viewer_id_fkey";
            columns: ["viewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ad_views_viewer_id_fkey";
            columns: ["viewer_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
          id?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
          id?: string;
        };
        Relationships: [];
      };
      seller_reviews: {
        Row: {
          ad_id: string | null;
          buyer_id: string;
          comment: string | null;
          created_at: string;
          id: string;
          rating: number;
          seller_account_id: string | null;
          seller_id: string;
        };
        ComputedFields: never;
        Insert: {
          ad_id?: string | null;
          buyer_id: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          rating: number;
          seller_account_id?: string | null;
          seller_id: string;
        };
        Update: {
          ad_id?: string | null;
          buyer_id?: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          rating?: number;
          seller_account_id?: string | null;
          seller_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "seller_reviews_seller_account_id_fkey";
            columns: ["seller_account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      ads: {
        Row: {
          account_id: string | null;
          attributes: NonNullable<Json>;
          category_id: string;
          commune: string;
          condition: Database["public"]["Enums"]["ad_condition"];
          created_at: string;
          deactivated_by_deletion: boolean;
          delivery_options: string[];
          description: string;
          id: string;
          images: string[];
          is_featured: boolean;
          legacy_id: string | null;
          likes_count: number;
          negotiable: boolean;
          payment_options: string[];
          phone: string | null;
          price: number;
          status: Database["public"]["Enums"]["ad_status"];
          title: string;
          updated_at: string;
          user_id: string;
          views: number;
          whatsapp: string | null;
          wilaya: string;
        };
        ComputedFields: never;
        Insert: {
          account_id?: string | null;
          attributes?: NonNullable<Json>;
          category_id: string;
          commune?: string;
          condition?: Database["public"]["Enums"]["ad_condition"];
          created_at?: string;
          deactivated_by_deletion?: boolean;
          delivery_options?: string[];
          description: string;
          id?: string;
          images?: string[];
          is_featured?: boolean;
          legacy_id?: string | null;
          likes_count?: number;
          negotiable?: boolean;
          payment_options?: string[];
          phone?: string | null;
          price?: number;
          status?: Database["public"]["Enums"]["ad_status"];
          title: string;
          updated_at?: string;
          user_id: string;
          views?: number;
          whatsapp?: string | null;
          wilaya: string;
        };
        Update: {
          account_id?: string | null;
          attributes?: NonNullable<Json>;
          category_id?: string;
          commune?: string;
          condition?: Database["public"]["Enums"]["ad_condition"];
          created_at?: string;
          deactivated_by_deletion?: boolean;
          delivery_options?: string[];
          description?: string;
          id?: string;
          images?: string[];
          is_featured?: boolean;
          legacy_id?: string | null;
          likes_count?: number;
          negotiable?: boolean;
          payment_options?: string[];
          phone?: string | null;
          price?: number;
          status?: Database["public"]["Enums"]["ad_status"];
          title?: string;
          updated_at?: string;
          user_id?: string;
          views?: number;
          whatsapp?: string | null;
          wilaya?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ads_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ads_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          description: string | null;
          description_en: string | null;
          description_fr: string | null;
          icon: string;
          id: string;
          image: string | null;
          is_active: boolean;
          name: string;
          name_ar: string;
          name_en: string;
          name_fr: string;
          order_index: number;
          parent_id: string | null;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          description_en?: string | null;
          description_fr?: string | null;
          icon?: string;
          id?: string;
          image?: string | null;
          is_active?: boolean;
          name: string;
          name_ar: string;
          name_fr: string;
          parent_id?: string | null;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          description_en?: string | null;
          description_fr?: string | null;
          icon?: string;
          id?: string;
          image?: string | null;
          is_active?: boolean;
          name?: string;
          name_ar?: string;
          name_fr?: string;
          parent_id?: string | null;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      category_fields: {
        Row: {
          category_id: string;
          field_type: string;
          id: string;
          is_active: boolean;
          key: string;
          max_value: number | null;
          min_value: number | null;
          name: string;
          name_ar: string;
          name_fr: string;
          options: string[];
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          field_type: string;
          id?: string;
          is_active?: boolean;
          key: string;
          max_value?: number | null;
          min_value?: number | null;
          name: string;
          name_ar: string;
          name_fr: string;
          options?: string[];
          sort_order?: number;
        };
        Update: {
          category_id?: string;
          field_type?: string;
          id?: string;
          is_active?: boolean;
          key?: string;
          max_value?: number | null;
          min_value?: number | null;
          name?: string;
          name_ar?: string;
          name_fr?: string;
          options?: string[];
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "category_fields_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      contact_messages: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          message: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          message: string;
          name: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          message?: string;
          name?: string;
        };
        Relationships: [];
      };
      conversation_participants: {
        Row: {
          cleared_at: string | null;
          conversation_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cleared_at?: string | null;
          conversation_id: string;
          user_id: string;
        };
        Update: {
          cleared_at?: string | null;
          conversation_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          ad_id: string | null;
          created_at: string;
          id: string;
          seller_account_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ad_id?: string | null;
          created_at?: string;
          id?: string;
          seller_account_id?: string | null;
          updated_at?: string;
        };
        Update: {
          ad_id?: string | null;
          created_at?: string;
          id?: string;
          seller_account_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_seller_account_id_fkey";
            columns: ["seller_account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_ad_id_fkey";
            columns: ["ad_id"];
            isOneToOne: false;
            referencedRelation: "ads";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_companies: {
        Row: {
          base_fee_dzd: number;
          commission_notes: string | null;
          created_at: string;
          estimated_days: string;
          id: string;
          is_active: boolean;
          name: string;
          name_ar: string;
          name_fr: string;
          phone: string | null;
          slug: string;
          sort_order: number;
          supports_cod: boolean;
          supports_home_delivery: boolean;
          supports_stop_desk: boolean;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          base_fee_dzd?: number;
          commission_notes?: string | null;
          created_at?: string;
          estimated_days?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          name_ar: string;
          name_fr: string;
          phone?: string | null;
          slug: string;
          sort_order?: number;
          supports_cod?: boolean;
          supports_home_delivery?: boolean;
          supports_stop_desk?: boolean;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          base_fee_dzd?: number;
          commission_notes?: string | null;
          created_at?: string;
          estimated_days?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          name_ar?: string;
          name_fr?: string;
          phone?: string | null;
          slug?: string;
          sort_order?: number;
          supports_cod?: boolean;
          supports_home_delivery?: boolean;
          supports_stop_desk?: boolean;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      seller_delivery_accounts: {
        Row: {
          company_slug: string;
          created_at: string;
          credentials_encrypted: string | null;
          id: string;
          is_active: boolean;
          last_error: string | null;
          seller_id: string;
          updated_at: string;
          verified_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          company_slug: string;
          created_at?: string;
          credentials_encrypted?: string | null;
          id?: string;
          is_active?: boolean;
          last_error?: string | null;
          seller_id: string;
          updated_at?: string;
          verified_at?: string | null;
        };
        Update: {
          company_slug?: string;
          created_at?: string;
          credentials_encrypted?: string | null;
          id?: string;
          is_active?: boolean;
          last_error?: string | null;
          seller_id?: string;
          updated_at?: string;
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "seller_delivery_accounts_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          address: string | null;
          ad_id: string;
          buyer_first_name: string | null;
          buyer_id: string;
          buyer_last_name: string | null;
          cod_total_dzd: number;
          commune_name: string | null;
          created_at: string;
          delivery_company_slug: string;
          delivery_fee_dzd: number;
          delivery_type: string;
          id: string;
          note: string | null;
          phone: string;
          quantity: number;
          seller_id: string;
          status: string;
          stop_desk_id: string | null;
          stop_desk_name: string | null;
          tracking_number: string | null;
          unit_price_dzd: number;
          updated_at: string;
          wilaya_code: number | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          ad_id: string;
          buyer_first_name?: string | null;
          buyer_id: string;
          buyer_last_name?: string | null;
          cod_total_dzd?: number;
          commune_name?: string | null;
          created_at?: string;
          delivery_company_slug?: string;
          delivery_fee_dzd?: number;
          delivery_type?: string;
          id?: string;
          note?: string | null;
          phone: string;
          quantity?: number;
          seller_id: string;
          status?: string;
          stop_desk_id?: string | null;
          stop_desk_name?: string | null;
          tracking_number?: string | null;
          unit_price_dzd?: number;
          updated_at?: string;
          wilaya_code?: number | null;
        };
        Update: {
          address?: string | null;
          ad_id?: string;
          buyer_first_name?: string | null;
          buyer_id?: string;
          buyer_last_name?: string | null;
          cod_total_dzd?: number;
          commune_name?: string | null;
          created_at?: string;
          delivery_company_slug?: string;
          delivery_fee_dzd?: number;
          delivery_type?: string;
          id?: string;
          note?: string | null;
          phone?: string;
          quantity?: number;
          seller_id?: string;
          status?: string;
          stop_desk_id?: string | null;
          stop_desk_name?: string | null;
          tracking_number?: string | null;
          unit_price_dzd?: number;
          updated_at?: string;
          wilaya_code?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_ad_id_fkey";
            columns: ["ad_id"];
            isOneToOne: false;
            referencedRelation: "ads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      shipments: {
        Row: {
          courier: string;
          created_at: string;
          events: Json;
          id: string;
          last_synced_at: string | null;
          order_id: string;
          raw_status: string | null;
          seller_id: string;
          status: string;
          tracking_number: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          courier: string;
          created_at?: string;
          events?: Json;
          id?: string;
          last_synced_at?: string | null;
          order_id: string;
          raw_status?: string | null;
          seller_id: string;
          status?: string;
          tracking_number: string;
          updated_at?: string;
        };
        Update: {
          courier?: string;
          created_at?: string;
          events?: Json;
          id?: string;
          last_synced_at?: string | null;
          order_id?: string;
          raw_status?: string | null;
          seller_id?: string;
          status?: string;
          tracking_number?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shipments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: true;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shipments_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_reference_cache: {
        Row: {
          cache_key: string;
          payload: Json;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cache_key: string;
          payload: Json;
          updated_at?: string;
        };
        Update: {
          cache_key?: string;
          payload?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      favorites: {
        Row: {
          ad_id: string;
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          ad_id: string;
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          ad_id?: string;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorites_ad_id_fkey";
            columns: ["ad_id"];
            isOneToOne: false;
            referencedRelation: "ads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      follows: {
        Row: {
          account_id: string | null;
          created_at: string;
          follower_id: string;
          following_id: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          account_id?: string | null;
          created_at?: string;
          follower_id: string;
          following_id: string;
          id?: string;
        };
        Update: {
          account_id?: string | null;
          created_at?: string;
          follower_id?: string;
          following_id?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "follows_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "follows_follower_id_fkey";
            columns: ["follower_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "follows_following_id_fkey";
            columns: ["following_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      legacy_user_imports: {
        Row: {
          avatar: string | null;
          bio: string | null;
          claimed_at: string | null;
          claimed_by_auth_id: string | null;
          commune: string | null;
          cover_image: string | null;
          created_at: string;
          email: string;
          id: string;
          legacy_id: string;
          name: string;
          phone: string | null;
          role: Database["public"]["Enums"]["app_role"];
          status: Database["public"]["Enums"]["user_status"];
          wilaya: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar?: string | null;
          bio?: string | null;
          claimed_at?: string | null;
          claimed_by_auth_id?: string | null;
          commune?: string | null;
          cover_image?: string | null;
          created_at?: string;
          email: string;
          id?: string;
          legacy_id: string;
          name: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          status?: Database["public"]["Enums"]["user_status"];
          wilaya?: string | null;
        };
        Update: {
          avatar?: string | null;
          bio?: string | null;
          claimed_at?: string | null;
          claimed_by_auth_id?: string | null;
          commune?: string | null;
          cover_image?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          legacy_id?: string;
          name?: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          status?: Database["public"]["Enums"]["user_status"];
          wilaya?: string | null;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          content: string | null;
          conversation_id: string;
          created_at: string;
          id: string;
          is_read: boolean;
          media_type: Database["public"]["Enums"]["media_type"] | null;
          media_url: string | null;
          recipient_id: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          content?: string | null;
          conversation_id: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          media_type?: Database["public"]["Enums"]["media_type"] | null;
          media_url?: string | null;
          recipient_id?: string | null;
          sender_id: string;
        };
        Update: {
          content?: string | null;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          media_type?: Database["public"]["Enums"]["media_type"] | null;
          media_url?: string | null;
          recipient_id?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          account_id: string | null;
          body: string;
          created_at: string;
          id: string;
          is_read: boolean;
          metadata: Json | null;
          title: string;
          type: Database["public"]["Enums"]["notification_type"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_id?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          metadata?: Json | null;
          title: string;
          type?: Database["public"]["Enums"]["notification_type"];
          user_id: string;
        };
        Update: {
          account_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          metadata?: Json | null;
          title?: string;
          type?: Database["public"]["Enums"]["notification_type"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_settings: {
        Row: {
          announcement_banner: string | null;
          facebook_url: string | null;
          id: number;
          instagram_url: string | null;
          tiktok_url: string | null;
          youtube_url: string | null;
          maintenance_mode: boolean;
          max_images_per_ad: number;
          require_ad_approval: boolean;
          site_name: string;
          support_email: string | null;
          support_phone: string | null;
          support_whatsapp: string | null;
          tagline_ar: string;
          tagline_en: string;
          tagline_fr: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          announcement_banner?: string | null;
          facebook_url?: string | null;
          id?: number;
          instagram_url?: string | null;
          tiktok_url?: string | null;
          youtube_url?: string | null;
          maintenance_mode?: boolean;
          max_images_per_ad?: number;
          require_ad_approval?: boolean;
          site_name?: string;
          support_email?: string | null;
          support_phone?: string | null;
          support_whatsapp?: string | null;
          tagline_ar?: string;
          tagline_en?: string;
          tagline_fr?: string;
          updated_at?: string;
        };
        Update: {
          announcement_banner?: string | null;
          facebook_url?: string | null;
          id?: number;
          instagram_url?: string | null;
          tiktok_url?: string | null;
          youtube_url?: string | null;
          maintenance_mode?: boolean;
          max_images_per_ad?: number;
          require_ad_approval?: boolean;
          site_name?: string;
          support_email?: string | null;
          support_phone?: string | null;
          support_whatsapp?: string | null;
          tagline_ar?: string;
          tagline_en?: string;
          tagline_fr?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      phone_verifications: {
        Row: {
          attempts: number;
          created_at: string;
          expires_at: string;
          id: string;
          otp_code: string;
          phone: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          created_at?: string;
          expires_at: string;
          id?: string;
          otp_code: string;
          phone: string;
          user_id: string;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          expires_at?: string;
          id?: string;
          otp_code?: string;
          phone?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          account_type: string | null;
          avatar: string | null;
          bio: string | null;
          commune: string | null;
          cover_image: string | null;
          created_at: string;
          deletion_completed_at: string | null;
          deletion_requested_at: string | null;
          delivery_options: string[];
          email: string;
          email_verified: boolean;
          email_verified_at: string | null;
          favorite_categories: string[];
          id: string;
          is_verified: boolean;
          last_seen_at: string | null;
          legacy_user_id: string | null;
          name: string;
          onboarding_completed: boolean;
          payment_options: string[];
          phone: string | null;
          phone_verified: boolean;
          phone_verified_at: string | null;
          scheduled_deletion_at: string | null;
          show_phone: boolean;
          status: Database["public"]["Enums"]["user_status"];
          updated_at: string;
          whatsapp: string | null;
          wilaya: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_type?: string | null;
          avatar?: string | null;
          bio?: string | null;
          commune?: string | null;
          cover_image?: string | null;
          created_at?: string;
          deletion_completed_at?: string | null;
          deletion_requested_at?: string | null;
          delivery_options?: string[];
          email: string;
          email_verified?: boolean;
          email_verified_at?: string | null;
          favorite_categories?: string[];
          id: string;
          is_verified?: boolean;
          last_seen_at?: string | null;
          legacy_user_id?: string | null;
          name: string;
          onboarding_completed?: boolean;
          payment_options?: string[];
          phone?: string | null;
          phone_verified?: boolean;
          phone_verified_at?: string | null;
          scheduled_deletion_at?: string | null;
          show_phone?: boolean;
          status?: Database["public"]["Enums"]["user_status"];
          updated_at?: string;
          whatsapp?: string | null;
          wilaya?: string | null;
        };
        Update: {
          account_type?: string | null;
          avatar?: string | null;
          bio?: string | null;
          commune?: string | null;
          cover_image?: string | null;
          created_at?: string;
          deletion_completed_at?: string | null;
          deletion_requested_at?: string | null;
          delivery_options?: string[];
          email?: string;
          email_verified?: boolean;
          email_verified_at?: string | null;
          favorite_categories?: string[];
          id?: string;
          is_verified?: boolean;
          last_seen_at?: string | null;
          legacy_user_id?: string | null;
          name?: string;
          onboarding_completed?: boolean;
          payment_options?: string[];
          phone?: string | null;
          phone_verified?: boolean;
          phone_verified_at?: string | null;
          scheduled_deletion_at?: string | null;
          show_phone?: boolean;
          status?: Database["public"]["Enums"]["user_status"];
          updated_at?: string;
          whatsapp?: string | null;
          wilaya?: string | null;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          ad_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          priority: Database["public"]["Enums"]["report_priority"];
          reason: Database["public"]["Enums"]["report_reason"];
          reported_by_id: string;
          reported_user_id: string | null;
          status: Database["public"]["Enums"]["report_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ad_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          priority?: Database["public"]["Enums"]["report_priority"];
          reason: Database["public"]["Enums"]["report_reason"];
          reported_by_id: string;
          reported_user_id?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          updated_at?: string;
        };
        Update: {
          ad_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          priority?: Database["public"]["Enums"]["report_priority"];
          reason?: Database["public"]["Enums"]["report_reason"];
          reported_by_id?: string;
          reported_user_id?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_ad_id_fkey";
            columns: ["ad_id"];
            isOneToOne: false;
            referencedRelation: "ads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reported_by_id_fkey";
            columns: ["reported_by_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reported_by_id_fkey";
            columns: ["reported_by_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_searches: {
        Row: {
          category_slug: string | null;
          commune: string | null;
          condition: string | null;
          created_at: string;
          id: string;
          max_price: number | null;
          min_price: number | null;
          name: string;
          query: string | null;
          user_id: string;
          wilaya: string | null;
        };
        ComputedFields: never;
        Insert: {
          category_slug?: string | null;
          commune?: string | null;
          condition?: string | null;
          created_at?: string;
          id?: string;
          max_price?: number | null;
          min_price?: number | null;
          name: string;
          query?: string | null;
          user_id: string;
          wilaya?: string | null;
        };
        Update: {
          category_slug?: string | null;
          commune?: string | null;
          condition?: string | null;
          created_at?: string;
          id?: string;
          max_price?: number | null;
          min_price?: number | null;
          name?: string;
          query?: string | null;
          user_id?: string;
          wilaya?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "saved_searches_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_searches_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      account_deletion_requests: {
        Row: {
          account_type: string | null;
          attempts: number;
          cancelled_at: string | null;
          completed_at: string | null;
          created_at: string;
          deleted_account_ids: string[];
          failure_reason: string | null;
          id: string;
          last_attempt_at: string | null;
          legal_hold: boolean;
          legal_hold_at: string | null;
          legal_hold_by: string | null;
          legal_hold_reason: string | null;
          reason: string | null;
          requested_at: string;
          scheduled_deletion_at: string;
          status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED";
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_type?: string | null;
          attempts?: number;
          cancelled_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          deleted_account_ids?: string[];
          failure_reason?: string | null;
          id?: string;
          last_attempt_at?: string | null;
          legal_hold?: boolean;
          legal_hold_at?: string | null;
          legal_hold_by?: string | null;
          legal_hold_reason?: string | null;
          reason?: string | null;
          requested_at?: string;
          scheduled_deletion_at: string;
          status?: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED";
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          account_type?: string | null;
          attempts?: number;
          cancelled_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          deleted_account_ids?: string[];
          failure_reason?: string | null;
          id?: string;
          last_attempt_at?: string | null;
          legal_hold?: boolean;
          legal_hold_at?: string | null;
          legal_hold_by?: string | null;
          legal_hold_reason?: string | null;
          reason?: string | null;
          requested_at?: string;
          scheduled_deletion_at?: string;
          status?: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED";
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "account_deletion_requests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      account_deletion_audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          details: Json;
          id: string;
          request_id: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          details?: Json;
          id?: string;
          request_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          details?: Json;
          id?: string;
          request_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "account_deletion_audit_log_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "account_deletion_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      accounts: {
        Row: {
          account_type: string;
          avatar: string | null;
          bio: string | null;
          commune: string | null;
          cover_image: string | null;
          closed_by_owner_deletion: boolean;
          created_at: string;
          delivery_options: string[];
          display_name: string;
          id: string;
          is_verified: boolean;
          onboarding_completed: boolean;
          owner_user_id: string;
          payment_options: string[];
          phone: string | null;
          slug: string | null;
          status: Database["public"]["Enums"]["user_status"];
          updated_at: string;
          whatsapp: string | null;
          wilaya: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_type: string;
          avatar?: string | null;
          bio?: string | null;
          commune?: string | null;
          closed_by_owner_deletion?: boolean;
          cover_image?: string | null;
          created_at?: string;
          delivery_options?: string[];
          display_name: string;
          id?: string;
          is_verified?: boolean;
          onboarding_completed?: boolean;
          owner_user_id: string;
          payment_options?: string[];
          phone?: string | null;
          slug?: string | null;
          status?: Database["public"]["Enums"]["user_status"];
          updated_at?: string;
          whatsapp?: string | null;
          wilaya?: string | null;
        };
        Update: {
          account_type?: string;
          avatar?: string | null;
          bio?: string | null;
          commune?: string | null;
          closed_by_owner_deletion?: boolean;
          cover_image?: string | null;
          created_at?: string;
          delivery_options?: string[];
          display_name?: string;
          id?: string;
          is_verified?: boolean;
          onboarding_completed?: boolean;
          owner_user_id?: string;
          payment_options?: string[];
          phone?: string | null;
          slug?: string | null;
          status?: Database["public"]["Enums"]["user_status"];
          updated_at?: string;
          whatsapp?: string | null;
          wilaya?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "accounts_owner_user_id_fkey";
            columns: ["owner_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "accounts_owner_user_id_fkey";
            columns: ["owner_user_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      account_members: {
        Row: {
          account_id: string;
          created_at: string;
          id: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          created_at?: string;
          id?: string;
          role?: string;
          user_id: string;
        };
        Update: {
          account_id?: string;
          created_at?: string;
          id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "account_members_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "account_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "account_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      account_verification_documents: {
        Row: {
          account_id: string;
          article_number: string | null;
          created_at: string;
          document_type: string;
          file_url: string;
          id: string;
          nif_number: string | null;
          nis_number: string | null;
          rc_number: string | null;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          article_number?: string | null;
          created_at?: string;
          document_type: string;
          file_url: string;
          id?: string;
          nif_number?: string | null;
          nis_number?: string | null;
          rc_number?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          account_id?: string;
          article_number?: string | null;
          created_at?: string;
          document_type?: string;
          file_url?: string;
          id?: string;
          nif_number?: string | null;
          nis_number?: string | null;
          rc_number?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "account_verification_documents_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "account_verification_documents_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "account_verification_documents_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "public_seller_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      companies: {
        Row: {
          account_id: string;
          address: string | null;
          article_number: string | null;
          business_sector: string | null;
          company_name: string;
          created_at: string;
          legal_form: string | null;
          nif_number: string | null;
          nis_number: string | null;
          opening_hours: Json | null;
          rc_number: string | null;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          address?: string | null;
          article_number?: string | null;
          business_sector?: string | null;
          company_name: string;
          created_at?: string;
          legal_form?: string | null;
          nif_number?: string | null;
          nis_number?: string | null;
          opening_hours?: Json | null;
          rc_number?: string | null;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          account_id?: string;
          address?: string | null;
          article_number?: string | null;
          business_sector?: string | null;
          company_name?: string;
          created_at?: string;
          legal_form?: string | null;
          nif_number?: string | null;
          nis_number?: string | null;
          opening_hours?: Json | null;
          rc_number?: string | null;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "companies_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: true;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      invoices: {
        Row: {
          account_id: string;
          client_address: string | null;
          client_email: string | null;
          client_name: string;
          client_phone: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          invoice_number: string;
          issue_date: string;
          notes: string | null;
          stamp_duty: number;
          status: string;
          subtotal_ht: number;
          total_ttc: number;
          tva_amount: number;
          tva_rate: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          client_address?: string | null;
          client_email?: string | null;
          client_name: string;
          client_phone?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          invoice_number: string;
          issue_date?: string;
          notes?: string | null;
          stamp_duty?: number;
          status?: string;
          subtotal_ht?: number;
          total_ttc?: number;
          tva_amount?: number;
          tva_rate?: number;
          updated_at?: string;
        };
        Update: {
          account_id?: string;
          client_address?: string | null;
          client_email?: string | null;
          client_name?: string;
          client_phone?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          invoice_number?: string;
          issue_date?: string;
          notes?: string | null;
          stamp_duty?: number;
          status?: string;
          subtotal_ht?: number;
          total_ttc?: number;
          tva_amount?: number;
          tva_rate?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      invoice_items: {
        Row: {
          description: string;
          id: string;
          invoice_id: string;
          line_total: number;
          position: number;
          quantity: number;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          description: string;
          id?: string;
          invoice_id: string;
          line_total?: number;
          position?: number;
          quantity?: number;
          unit_price?: number;
        };
        Update: {
          description?: string;
          id?: string;
          invoice_id?: string;
          line_total?: number;
          position?: number;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
        ];
      };
      agencies: {
        Row: {
          account_id: string;
          address: string | null;
          agency_name: string;
          created_at: string;
          license_number: string | null;
          service_areas: string[];
          specialization: string | null;
          team_size: number | null;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          address?: string | null;
          agency_name: string;
          created_at?: string;
          license_number?: string | null;
          service_areas?: string[];
          specialization?: string | null;
          team_size?: number | null;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          account_id?: string;
          address?: string | null;
          agency_name?: string;
          created_at?: string;
          license_number?: string | null;
          service_areas?: string[];
          specialization?: string | null;
          team_size?: number | null;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "agencies_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: true;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      individual_accounts: {
        Row: {
          account_id: string;
          created_at: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          account_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "individual_accounts_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: true;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      service_providers: {
        Row: {
          account_id: string;
          availability: Json | null;
          created_at: string;
          hourly_rate: number | null;
          portfolio_urls: string[];
          profession: string;
          service_radius_km: number | null;
          skills: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          availability?: Json | null;
          created_at?: string;
          hourly_rate?: number | null;
          portfolio_urls?: string[];
          profession: string;
          service_radius_km?: number | null;
          skills?: string[];
          updated_at?: string;
        };
        Update: {
          account_id?: string;
          availability?: Json | null;
          created_at?: string;
          hourly_rate?: number | null;
          portfolio_urls?: string[];
          profession?: string;
          service_radius_km?: number | null;
          skills?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_providers_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: true;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      stores: {
        Row: {
          account_id: string;
          address: string | null;
          business_sector: string | null;
          commercial_register: string | null;
          created_at: string;
          opening_hours: Json | null;
          store_name: string;
          tax_id: string | null;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          address?: string | null;
          business_sector?: string | null;
          commercial_register?: string | null;
          created_at?: string;
          opening_hours?: Json | null;
          store_name: string;
          tax_id?: string | null;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          account_id?: string;
          address?: string | null;
          business_sector?: string | null;
          commercial_register?: string | null;
          created_at?: string;
          opening_hours?: Json | null;
          store_name?: string;
          tax_id?: string | null;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "stores_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: true;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      public_seller_profiles: {
        Row: {
          account_type: string | null;
          avatar: string | null;
          bio: string | null;
          commune: string | null;
          cover_image: string | null;
          created_at: string | null;
          delivery_options: string[] | null;
          email_verified: boolean | null;
          onboarding_completed: boolean | null;
          id: string | null;
          is_verified: boolean | null;
          name: string | null;
          payment_options: string[] | null;
          phone: string | null;
          phone_verified: boolean | null;
          wilaya: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_type?: string | null;
          avatar?: string | null;
          bio?: string | null;
          commune?: string | null;
          cover_image?: string | null;
          created_at?: string | null;
          delivery_options?: string[] | null;
          email_verified?: boolean | null;
          onboarding_completed?: boolean | null;
          id?: string | null;
          is_verified?: boolean | null;
          name?: string | null;
          payment_options?: string[] | null;
          phone?: string | null;
          phone_verified?: boolean | null;
          wilaya?: string | null;
        };
        Update: {
          account_type?: string | null;
          avatar?: string | null;
          bio?: string | null;
          commune?: string | null;
          cover_image?: string | null;
          created_at?: string | null;
          delivery_options?: string[] | null;
          email_verified?: boolean | null;
          onboarding_completed?: boolean | null;
          id?: string | null;
          is_verified?: boolean | null;
          name?: string | null;
          payment_options?: string[] | null;
          phone?: string | null;
          phone_verified?: boolean | null;
          wilaya?: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      broadcast_platform_announcement: {
        Args: { _body: string; _metadata?: Json; _title: string };
        Returns: number;
      };
      get_public_seller_account: {
        Args: { _owner_id: string };
        Returns: Array<{
          account_type: string;
          agency_name: string | null;
          address: string | null;
          avatar: string | null;
          bio: string | null;
          commune: string | null;
          cover_image: string | null;
          delivery_options: string[];
          display_name: string;
          is_verified: boolean;
          license_number: string | null;
          payment_options: string[];
          phone: string | null;
          service_areas: string[];
          specialization: string | null;
          team_size: number | null;
          website: string | null;
          whatsapp: string | null;
          wilaya: string | null;
        }>;
      };
      get_active_ad_counts_by_category: {
        Args: Record<PropertyKey, never>;
        Returns: {
          ad_count: number;
          category_id: string;
        }[];
      };
      get_chat_peer_last_seen: {
        Args: { _peer_id: string };
        Returns: string | null;
      };
      request_phone_otp: {
        Args: { _phone: string };
        Returns: Json;
      };
      verify_phone_otp: {
        Args: { _phone: string; _code: string };
        Returns: string;
      };
      get_public_platform_settings: {
        Args: Record<PropertyKey, never>;
        Returns: {
          announcement_banner: string;
          facebook_url: string | null;
          id: number;
          instagram_url: string | null;
          maintenance_mode: boolean;
          max_images_per_ad: number;
          require_ad_approval: boolean;
          site_name: string;
          tagline_ar: string;
          tagline_en: string;
          tagline_fr: string;
          tiktok_url: string | null;
          youtube_url: string | null;
          updated_at: string;
        }[];
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      get_seller_stats: {
        Args: { p_seller_id: string };
        Returns: {
          avg_rating: number | null;
          followers_count: number;
          is_following: boolean;
          listings_count: number;
          response_rate: number;
          reviews_count: number;
        }[];
      };
      get_public_seller_profiles: {
        Args: { _ids: string[] };
        Returns: Array<{
          id: string;
          name: string | null;
          avatar: string | null;
          is_verified: boolean | null;
          wilaya: string | null;
          commune: string | null;
          created_at: string | null;
          bio: string | null;
          cover_image: string | null;
          phone: string | null;
          delivery_options: string[];
          payment_options: string[];
          account_type: string | null;
          onboarding_completed: boolean | null;
          email_verified: boolean | null;
          phone_verified: boolean | null;
        }>;
      };
      increment_ad_views: {
        Args: { _ad_id: string; _visitor_key?: string };
        Returns: undefined;
      };
      is_active_user: { Args: { _user_id: string }; Returns: boolean };
      is_admin: { Args: { _user_id: string }; Returns: boolean };
      is_conversation_participant: {
        Args: { _conversation_id: string; _user_id: string };
        Returns: boolean;
      };
      is_super_admin: { Args: { _user_id: string }; Returns: boolean };
      has_blocked: { Args: { _blocker: string; _blocked: string }; Returns: boolean };
      start_or_get_conversation: {
        Args: { _ad_id?: string; _other_user_id: string };
        Returns: string;
      };
      has_account_access: {
        Args: { _account_id: string; _user_id: string };
        Returns: boolean;
      };
      is_account_member: {
        Args: { _account_id: string; _user_id: string };
        Returns: boolean;
      };
      is_account_owner: {
        Args: { _account_id: string; _user_id: string };
        Returns: boolean;
      };
      request_account_deletion: {
        Args: { p_reason?: string | null };
        Returns: Json;
      };
      cancel_account_deletion: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      process_pending_deletions: {
        Args: { p_limit?: number };
        Returns: Json;
      };
      retry_account_deletion: {
        Args: { p_request_id: string };
        Returns: Json;
      };
      set_account_deletion_legal_hold: {
        Args: { p_request_id: string; p_hold: boolean; p_reason?: string | null };
        Returns: Json;
      };
      export_my_account_data: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
    };
    Enums: {
      ad_condition: "NEW" | "USED" | "REFURBISHED";
      ad_status: "ACTIVE" | "SOLD" | "DEACTIVATED" | "PENDING";
      app_role: "user" | "admin" | "super_admin";
      media_type: "IMAGE" | "VIDEO" | "AUDIO" | "VOICE_NOTE";
      notification_type:
        | "MESSAGE"
        | "FAVORITE"
        | "LISTING_UPDATE"
        | "ADMIN_ANNOUNCEMENT"
        | "FOLLOW"
        | "ACCOUNT";
      report_priority: "LOW" | "MEDIUM" | "HIGH";
      report_reason: "SPAM" | "FRAUD" | "INAPPROPRIATE" | "FAKE_LISTING" | "HARASSMENT" | "OTHER";
      report_status: "PENDING" | "UNDER_REVIEW" | "RESOLVED" | "DISMISSED";
      user_status: "ACTIVE" | "BANNED" | "PENDING" | "PENDING_DELETION" | "DELETED";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      ad_condition: ["NEW", "USED", "REFURBISHED"],
      ad_status: ["ACTIVE", "SOLD", "DEACTIVATED", "PENDING"],
      app_role: ["user", "admin", "super_admin"],
      media_type: ["IMAGE", "VIDEO", "AUDIO", "VOICE_NOTE"],
      notification_type: ["MESSAGE", "FAVORITE", "LISTING_UPDATE", "ADMIN_ANNOUNCEMENT", "FOLLOW", "ACCOUNT"],
      report_priority: ["LOW", "MEDIUM", "HIGH"],
      report_reason: ["SPAM", "FRAUD", "INAPPROPRIATE", "FAKE_LISTING", "HARASSMENT", "OTHER"],
      report_status: ["PENDING", "UNDER_REVIEW", "RESOLVED", "DISMISSED"],
      user_status: ["ACTIVE", "BANNED", "PENDING", "PENDING_DELETION", "DELETED"],
    },
  },
} as const;
