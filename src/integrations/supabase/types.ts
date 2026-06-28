export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      cached_news: {
        Row: {
          articles: Json
          cache_key: string
          created_at: string
          expires_at: string
          id: string
        }
        Insert: {
          articles?: Json
          cache_key: string
          created_at?: string
          expires_at?: string
          id?: string
        }
        Update: {
          articles?: Json
          cache_key?: string
          created_at?: string
          expires_at?: string
          id?: string
        }
        Relationships: []
      }
      cached_news_articles: {
        Row: {
          article_data: Json
          category: string
          created_at: string
          expires_at: string
          id: string
          slug: string
          title: string
        }
        Insert: {
          article_data?: Json
          category: string
          created_at?: string
          expires_at?: string
          id?: string
          slug: string
          title: string
        }
        Update: {
          article_data?: Json
          category?: string
          created_at?: string
          expires_at?: string
          id?: string
          slug?: string
          title?: string
        }
        Relationships: []
      }
      candles: {
        Row: {
          c: string
          closed: boolean
          created_at: string
          h: string
          id: string
          l: string
          market_type: string
          o: string
          source: string
          symbol: string
          t: number
          timeframe: string
          updated_at: string
          v: string
        }
        Insert: {
          c: string
          closed?: boolean
          created_at?: string
          h: string
          id?: string
          l: string
          market_type?: string
          o: string
          source?: string
          symbol: string
          t: number
          timeframe: string
          updated_at?: string
          v?: string
        }
        Update: {
          c?: string
          closed?: boolean
          created_at?: string
          h?: string
          id?: string
          l?: string
          market_type?: string
          o?: string
          source?: string
          symbol?: string
          t?: number
          timeframe?: string
          updated_at?: string
          v?: string
        }
        Relationships: []
      }
      copy_investments: {
        Row: {
          admin_forced_result: string | null
          amount: number
          completed_at: string | null
          created_at: string
          ends_at: string
          id: string
          is_demo: boolean | null
          plan_id: string
          profit: number | null
          profit_percentage: number | null
          started_at: string
          status: string
          user_id: string
        }
        Insert: {
          admin_forced_result?: string | null
          amount: number
          completed_at?: string | null
          created_at?: string
          ends_at: string
          id?: string
          is_demo?: boolean | null
          plan_id: string
          profit?: number | null
          profit_percentage?: number | null
          started_at?: string
          status?: string
          user_id: string
        }
        Update: {
          admin_forced_result?: string | null
          amount?: number
          completed_at?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          is_demo?: boolean | null
          plan_id?: string
          profit?: number | null
          profit_percentage?: number | null
          started_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "copy_investments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "copy_trading_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      copy_signal_plans: {
        Row: {
          created_at: string
          duration_days: number
          id: string
          is_active: boolean
          name: string
          price: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          duration_days?: number
          id?: string
          is_active?: boolean
          name: string
          price?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_days?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          updated_at?: string
        }
        Relationships: []
      }
      copy_signal_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          is_active: boolean
          plan_id: string
          starts_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          is_active?: boolean
          plan_id: string
          starts_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          plan_id?: string
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "copy_signal_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "copy_signal_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      copy_signals: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          expected_profit_max: number
          expected_profit_min: number
          expected_result: string
          expire_minutes: number
          id: string
          is_active: boolean
          plan_id: string
          signal_time: string
          trader_name: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          expected_profit_max?: number
          expected_profit_min?: number
          expected_result?: string
          expire_minutes?: number
          id?: string
          is_active?: boolean
          plan_id: string
          signal_time?: string
          trader_name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          expected_profit_max?: number
          expected_profit_min?: number
          expected_result?: string
          expire_minutes?: number
          id?: string
          is_active?: boolean
          plan_id?: string
          signal_time?: string
          trader_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "copy_signals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "copy_trading_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      copy_trading_plans: {
        Row: {
          allow_loss: boolean | null
          allowed_durations: number[] | null
          aum: number | null
          country_code: string | null
          created_at: string
          duration_seconds: number
          fixed_profit_percentage: number | null
          followers_count: number | null
          id: string
          is_active: boolean | null
          loss_percentage_max: number | null
          max_investment: number
          mdd_percentage: number | null
          min_investment: number
          performance_data: Json | null
          pnl_7d: number | null
          profile_image_url: string | null
          profit_type: string
          random_profit_max: number | null
          random_profit_min: number | null
          risk_level: string
          roi_percentage: number | null
          sharpe_ratio: number | null
          trader_id: string
          trader_name: string
          updated_at: string
        }
        Insert: {
          allow_loss?: boolean | null
          allowed_durations?: number[] | null
          aum?: number | null
          country_code?: string | null
          created_at?: string
          duration_seconds?: number
          fixed_profit_percentage?: number | null
          followers_count?: number | null
          id?: string
          is_active?: boolean | null
          loss_percentage_max?: number | null
          max_investment?: number
          mdd_percentage?: number | null
          min_investment?: number
          performance_data?: Json | null
          pnl_7d?: number | null
          profile_image_url?: string | null
          profit_type?: string
          random_profit_max?: number | null
          random_profit_min?: number | null
          risk_level?: string
          roi_percentage?: number | null
          sharpe_ratio?: number | null
          trader_id: string
          trader_name: string
          updated_at?: string
        }
        Update: {
          allow_loss?: boolean | null
          allowed_durations?: number[] | null
          aum?: number | null
          country_code?: string | null
          created_at?: string
          duration_seconds?: number
          fixed_profit_percentage?: number | null
          followers_count?: number | null
          id?: string
          is_active?: boolean | null
          loss_percentage_max?: number | null
          max_investment?: number
          mdd_percentage?: number | null
          min_investment?: number
          performance_data?: Json | null
          pnl_7d?: number | null
          profile_image_url?: string | null
          profit_type?: string
          random_profit_max?: number | null
          random_profit_min?: number | null
          risk_level?: string
          roi_percentage?: number | null
          sharpe_ratio?: number | null
          trader_id?: string
          trader_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_verification_otps: {
        Row: {
          created_at: string | null
          email: string
          expires_at: string
          id: string
          otp_code: string
          used: boolean | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          email: string
          expires_at: string
          id?: string
          otp_code: string
          used?: boolean | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          otp_code?: string
          used?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      kyc_submissions: {
        Row: {
          address: string | null
          admin_note: string | null
          back_image_url: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          document_number: string
          document_type: string
          front_image_url: string
          full_name: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_url: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          admin_note?: string | null
          back_image_url?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          document_number: string
          document_type: string
          front_image_url: string
          full_name: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_url?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          admin_note?: string | null
          back_image_url?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          document_number?: string
          document_type?: string
          front_image_url?: string
          full_name?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_url?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      leaderboard_entries: {
        Row: {
          avatar_initials: string
          avatar_url: string | null
          copy_trades_count: number
          country_code: string | null
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          period: string
          profit: number
          trades_count: number
          updated_at: string
          user_id: string | null
          username: string
          win_rate: number
        }
        Insert: {
          avatar_initials?: string
          avatar_url?: string | null
          copy_trades_count?: number
          country_code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          period?: string
          profit?: number
          trades_count?: number
          updated_at?: string
          user_id?: string | null
          username: string
          win_rate?: number
        }
        Update: {
          avatar_initials?: string
          avatar_url?: string | null
          copy_trades_count?: number
          country_code?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          period?: string
          profit?: number
          trades_count?: number
          updated_at?: string
          user_id?: string | null
          username?: string
          win_rate?: number
        }
        Relationships: []
      }
      markets: {
        Row: {
          change_24h: number | null
          created_at: string | null
          current_price: number | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          profit_percentage: number | null
          symbol: string
          type: Database["public"]["Enums"]["market_type"]
          updated_at: string | null
        }
        Insert: {
          change_24h?: number | null
          created_at?: string | null
          current_price?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          profit_percentage?: number | null
          symbol: string
          type: Database["public"]["Enums"]["market_type"]
          updated_at?: string | null
        }
        Update: {
          change_24h?: number | null
          created_at?: string | null
          current_price?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          profit_percentage?: number | null
          symbol?: string
          type?: Database["public"]["Enums"]["market_type"]
          updated_at?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          link_text: string | null
          link_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          link_text?: string | null
          link_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          link_text?: string | null
          link_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      otc_engine_uptime: {
        Row: {
          checked_at: string
          id: string
          is_online: boolean
          response_time: number
          server_time: number | null
        }
        Insert: {
          checked_at?: string
          id?: string
          is_online: boolean
          response_time: number
          server_time?: number | null
        }
        Update: {
          checked_at?: string
          id?: string
          is_online?: boolean
          response_time?: number
          server_time?: number | null
        }
        Relationships: []
      }
      otc_market_config: {
        Row: {
          base_volatility_percent: number
          bias_percent: number
          mode: string
          spike_probability_percent: number
          spike_strength_percent: number
          symbol: string
          trend_strength_percent: number
          updated_at: string
        }
        Insert: {
          base_volatility_percent?: number
          bias_percent?: number
          mode?: string
          spike_probability_percent?: number
          spike_strength_percent?: number
          symbol: string
          trend_strength_percent?: number
          updated_at?: string
        }
        Update: {
          base_volatility_percent?: number
          bias_percent?: number
          mode?: string
          spike_probability_percent?: number
          spike_strength_percent?: number
          symbol?: string
          trend_strength_percent?: number
          updated_at?: string
        }
        Relationships: []
      }
      platform_content: {
        Row: {
          content: string
          id: string
          key: string
          title: string
          updated_at: string
        }
        Insert: {
          content: string
          id?: string
          key: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          id?: string
          key?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          id: string
          is_public: boolean
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          id?: string
          is_public?: boolean
          key: string
          updated_at?: string | null
          value?: Json
        }
        Update: {
          id?: string
          is_public?: boolean
          key?: string
          updated_at?: string | null
          value?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          country_code: string | null
          created_at: string | null
          email: string | null
          email_verified: boolean | null
          full_name: string | null
          id: string
          is_blocked: boolean | null
          kyc_status: Database["public"]["Enums"]["kyc_status"] | null
          nickname: string | null
          phone_number: string | null
          phone_verified: boolean | null
          two_fa_enabled: boolean | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          country_code?: string | null
          created_at?: string | null
          email?: string | null
          email_verified?: boolean | null
          full_name?: string | null
          id: string
          is_blocked?: boolean | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          nickname?: string | null
          phone_number?: string | null
          phone_verified?: boolean | null
          two_fa_enabled?: boolean | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          country_code?: string | null
          created_at?: string | null
          email?: string | null
          email_verified?: boolean | null
          full_name?: string | null
          id?: string
          is_blocked?: boolean | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          nickname?: string | null
          phone_number?: string | null
          phone_verified?: boolean | null
          two_fa_enabled?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      rate_limit_counters: {
        Row: {
          created_at: string
          id: string
          key: string
          request_count: number
          updated_at: string
          window_start: string
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          request_count?: number
          updated_at?: string
          window_start?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          request_count?: number
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      rate_limit_logs: {
        Row: {
          blocked_at: string
          endpoint: string
          id: string
          ip_address: string | null
          limit_threshold: number
          metadata: Json | null
          request_count: number
          user_agent: string | null
          user_id: string | null
          window_seconds: number
        }
        Insert: {
          blocked_at?: string
          endpoint: string
          id?: string
          ip_address?: string | null
          limit_threshold: number
          metadata?: Json | null
          request_count: number
          user_agent?: string | null
          user_id?: string | null
          window_seconds: number
        }
        Update: {
          blocked_at?: string
          endpoint?: string
          id?: string
          ip_address?: string | null
          limit_threshold?: number
          metadata?: Json | null
          request_count?: number
          user_agent?: string | null
          user_id?: string | null
          window_seconds?: number
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_commissions: {
        Row: {
          commission_amount: number
          commission_percentage: number
          commission_type: string
          created_at: string
          from_user_id: string
          id: string
          level: number
          reference_amount: number
          reference_id: string
          user_id: string
        }
        Insert: {
          commission_amount: number
          commission_percentage: number
          commission_type: string
          created_at?: string
          from_user_id: string
          id?: string
          level: number
          reference_amount: number
          reference_id: string
          user_id: string
        }
        Update: {
          commission_amount?: number
          commission_percentage?: number
          commission_type?: string
          created_at?: string
          from_user_id?: string
          id?: string
          level?: number
          reference_amount?: number
          reference_id?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_relationships: {
        Row: {
          created_at: string
          id: string
          level: number
          referred_id: string
          referrer_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          level?: number
          referred_id: string
          referrer_id: string
        }
        Update: {
          created_at?: string
          id?: string
          level?: number
          referred_id?: string
          referrer_id?: string
        }
        Relationships: []
      }
      referral_settings: {
        Row: {
          commission_type: string
          id: string
          is_enabled: boolean
          levels: Json
          updated_at: string
        }
        Insert: {
          commission_type: string
          id?: string
          is_enabled?: boolean
          levels?: Json
          updated_at?: string
        }
        Update: {
          commission_type?: string
          id?: string
          is_enabled?: boolean
          levels?: Json
          updated_at?: string
        }
        Relationships: []
      }
      referral_transfers: {
        Row: {
          amount: number
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_wallets: {
        Row: {
          balance: number
          created_at: string
          id: string
          total_copy_trade_commission: number | null
          total_deposit_commission: number
          total_trade_commission: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          total_copy_trade_commission?: number | null
          total_deposit_commission?: number
          total_trade_commission?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          total_copy_trade_commission?: number | null
          total_deposit_commission?: number
          total_trade_commission?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      signals: {
        Row: {
          asset_symbol: string
          confidence: number
          created_at: string | null
          created_by: string | null
          direction: string
          expires_at: string
          expiry_minutes: number
          id: string
          is_active: boolean | null
          is_pro_only: boolean | null
        }
        Insert: {
          asset_symbol: string
          confidence?: number
          created_at?: string | null
          created_by?: string | null
          direction: string
          expires_at: string
          expiry_minutes?: number
          id?: string
          is_active?: boolean | null
          is_pro_only?: boolean | null
        }
        Update: {
          asset_symbol?: string
          confidence?: number
          created_at?: string | null
          created_by?: string | null
          direction?: string
          expires_at?: string
          expiry_minutes?: number
          id?: string
          is_active?: boolean | null
          is_pro_only?: boolean | null
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          attachment_name: string | null
          attachment_url: string | null
          created_at: string
          id: string
          message: string
          priority: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attachment_name?: string | null
          attachment_url?: string | null
          created_at?: string
          id?: string
          message: string
          priority?: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_url?: string | null
          created_at?: string
          id?: string
          message?: string
          priority?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      telegram_users: {
        Row: {
          created_at: string
          first_name: string | null
          id: string
          is_premium: boolean | null
          language_code: string | null
          last_name: string | null
          photo_url: string | null
          telegram_id: number
          updated_at: string
          user_id: string
          username: string | null
        }
        Insert: {
          created_at?: string
          first_name?: string | null
          id?: string
          is_premium?: boolean | null
          language_code?: string | null
          last_name?: string | null
          photo_url?: string | null
          telegram_id: number
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          created_at?: string
          first_name?: string | null
          id?: string
          is_premium?: boolean | null
          language_code?: string | null
          last_name?: string | null
          photo_url?: string | null
          telegram_id?: number
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          avatar_initials: string
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean | null
          location: string
          name: string
          rating: number
          review: string
          role: string
          updated_at: string
        }
        Insert: {
          avatar_initials?: string
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          location?: string
          name: string
          rating?: number
          review: string
          role?: string
          updated_at?: string
        }
        Update: {
          avatar_initials?: string
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          location?: string
          name?: string
          rating?: number
          review?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      ticket_replies: {
        Row: {
          attachment_name: string | null
          attachment_url: string | null
          created_at: string
          id: string
          is_admin_reply: boolean
          message: string
          ticket_id: string
          user_id: string
        }
        Insert: {
          attachment_name?: string | null
          attachment_url?: string | null
          created_at?: string
          id?: string
          is_admin_reply?: boolean
          message: string
          ticket_id: string
          user_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_url?: string | null
          created_at?: string
          id?: string
          is_admin_reply?: boolean
          message?: string
          ticket_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_replies_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_participants: {
        Row: {
          current_rank: number | null
          disqualification_reason: string | null
          final_rank: number | null
          id: string
          initial_balance: number
          is_disqualified: boolean
          joined_at: string
          last_trade_at: string | null
          losing_trades: number
          prize_credited: boolean | null
          prize_credited_at: string | null
          prize_won: number | null
          rebuy_count: number
          total_profit: number
          total_trades: number
          tournament_balance: number
          tournament_id: string
          user_id: string
          winning_trades: number
        }
        Insert: {
          current_rank?: number | null
          disqualification_reason?: string | null
          final_rank?: number | null
          id?: string
          initial_balance?: number
          is_disqualified?: boolean
          joined_at?: string
          last_trade_at?: string | null
          losing_trades?: number
          prize_credited?: boolean | null
          prize_credited_at?: string | null
          prize_won?: number | null
          rebuy_count?: number
          total_profit?: number
          total_trades?: number
          tournament_balance?: number
          tournament_id: string
          user_id: string
          winning_trades?: number
        }
        Update: {
          current_rank?: number | null
          disqualification_reason?: string | null
          final_rank?: number | null
          id?: string
          initial_balance?: number
          is_disqualified?: boolean
          joined_at?: string
          last_trade_at?: string | null
          losing_trades?: number
          prize_credited?: boolean | null
          prize_credited_at?: string | null
          prize_won?: number | null
          rebuy_count?: number
          total_profit?: number
          total_trades?: number
          tournament_balance?: number
          tournament_id?: string
          user_id?: string
          winning_trades?: number
        }
        Relationships: [
          {
            foreignKeyName: "tournament_participants_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_prizes: {
        Row: {
          created_at: string
          id: string
          prize_amount: number
          prize_type: string
          rank_from: number
          rank_to: number
          tournament_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          prize_amount: number
          prize_type?: string
          rank_from: number
          rank_to: number
          tournament_id: string
        }
        Update: {
          created_at?: string
          id?: string
          prize_amount?: number
          prize_type?: string
          rank_from?: number
          rank_to?: number
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_prizes_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_trades: {
        Row: {
          amount: number
          closed_at: string | null
          created_at: string
          direction: Database["public"]["Enums"]["trade_direction"]
          entry_price: number
          exit_price: number | null
          expiry_time: number
          id: string
          market_symbol: string
          participant_id: string
          profit: number | null
          status: Database["public"]["Enums"]["trade_status"]
          tournament_id: string
          user_id: string
        }
        Insert: {
          amount: number
          closed_at?: string | null
          created_at?: string
          direction: Database["public"]["Enums"]["trade_direction"]
          entry_price: number
          exit_price?: number | null
          expiry_time: number
          id?: string
          market_symbol: string
          participant_id: string
          profit?: number | null
          status?: Database["public"]["Enums"]["trade_status"]
          tournament_id: string
          user_id: string
        }
        Update: {
          amount?: number
          closed_at?: string | null
          created_at?: string
          direction?: Database["public"]["Enums"]["trade_direction"]
          entry_price?: number
          exit_price?: number | null
          expiry_time?: number
          id?: string
          market_symbol?: string
          participant_id?: string
          profit?: number | null
          status?: Database["public"]["Enums"]["trade_status"]
          tournament_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_trades_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "tournament_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_trades_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          allowed_assets: string[] | null
          allowed_expiry_times: number[] | null
          created_at: string
          created_by: string | null
          description: string | null
          end_time: string
          entry_fee: number
          fixed_payout_percentage: number
          hide_usernames: boolean
          id: string
          initial_balance: number
          is_free: boolean | null
          is_visible: boolean
          max_participants: number | null
          min_trades_required: number | null
          name: string
          prize_pool: number
          registration_deadline: string | null
          show_leaderboard: boolean
          start_time: string
          status: Database["public"]["Enums"]["tournament_status"]
          updated_at: string
        }
        Insert: {
          allowed_assets?: string[] | null
          allowed_expiry_times?: number[] | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_time: string
          entry_fee?: number
          fixed_payout_percentage?: number
          hide_usernames?: boolean
          id?: string
          initial_balance?: number
          is_free?: boolean | null
          is_visible?: boolean
          max_participants?: number | null
          min_trades_required?: number | null
          name: string
          prize_pool?: number
          registration_deadline?: string | null
          show_leaderboard?: boolean
          start_time: string
          status?: Database["public"]["Enums"]["tournament_status"]
          updated_at?: string
        }
        Update: {
          allowed_assets?: string[] | null
          allowed_expiry_times?: number[] | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_time?: string
          entry_fee?: number
          fixed_payout_percentage?: number
          hide_usernames?: boolean
          id?: string
          initial_balance?: number
          is_free?: boolean | null
          is_visible?: boolean
          max_participants?: number | null
          min_trades_required?: number | null
          name?: string
          prize_pool?: number
          registration_deadline?: string | null
          show_leaderboard?: boolean
          start_time?: string
          status?: Database["public"]["Enums"]["tournament_status"]
          updated_at?: string
        }
        Relationships: []
      }
      trades: {
        Row: {
          amount: number
          closed_at: string | null
          created_at: string | null
          direction: Database["public"]["Enums"]["trade_direction"]
          entry_price: number
          exit_price: number | null
          expiry_time: number
          id: string
          is_demo: boolean | null
          market_id: string
          market_symbol: string
          profit: number | null
          status: Database["public"]["Enums"]["trade_status"] | null
          user_id: string
        }
        Insert: {
          amount: number
          closed_at?: string | null
          created_at?: string | null
          direction: Database["public"]["Enums"]["trade_direction"]
          entry_price: number
          exit_price?: number | null
          expiry_time: number
          id?: string
          is_demo?: boolean | null
          market_id: string
          market_symbol: string
          profit?: number | null
          status?: Database["public"]["Enums"]["trade_status"] | null
          user_id: string
        }
        Update: {
          amount?: number
          closed_at?: string | null
          created_at?: string | null
          direction?: Database["public"]["Enums"]["trade_direction"]
          entry_price?: number
          exit_price?: number | null
          expiry_time?: number
          id?: string
          is_demo?: boolean | null
          market_id?: string
          market_symbol?: string
          profit?: number | null
          status?: Database["public"]["Enums"]["trade_status"] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trades_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string | null
          external_transaction_id: string | null
          id: string
          network: string | null
          payment_method: string | null
          processed_at: string | null
          processed_by: string | null
          status: Database["public"]["Enums"]["transaction_status"] | null
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
          wallet_address: string | null
        }
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string | null
          external_transaction_id?: string | null
          id?: string
          network?: string | null
          payment_method?: string | null
          processed_at?: string | null
          processed_by?: string | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
          wallet_address?: string | null
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string | null
          external_transaction_id?: string | null
          id?: string
          network?: string | null
          payment_method?: string | null
          processed_at?: string | null
          processed_by?: string | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          type?: Database["public"]["Enums"]["transaction_type"]
          user_id?: string
          wallet_address?: string | null
        }
        Relationships: []
      }
      user_notification_reads: {
        Row: {
          id: string
          notification_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          id?: string
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          created_at: string | null
          demo_balance: number | null
          id: string
          real_balance: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          demo_balance?: number | null
          id?: string
          real_balance?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          demo_balance?: number | null
          id?: string
          real_balance?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_rate_limit: {
        Args: { p_key: string; p_max_requests: number; p_window_ms: number }
        Returns: Json
      }
      cleanup_expired_otps: { Args: never; Returns: undefined }
      cleanup_old_candles: { Args: never; Returns: undefined }
      cleanup_old_rate_limit_counters: { Args: never; Returns: undefined }
      cleanup_old_rate_limit_logs: { Args: never; Returns: undefined }
      cleanup_old_uptime_records: { Args: never; Returns: undefined }
      close_expired_trades: { Args: never; Returns: undefined }
      close_tournament_trade: {
        Args: { p_exit_price: number; p_trade_id: string }
        Returns: undefined
      }
      create_copy_investment: {
        Args: {
          p_amount: number
          p_ends_at: string
          p_is_demo: boolean
          p_plan_id: string
          p_user_id: string
        }
        Returns: string
      }
      create_referral_code_for_user: {
        Args: { p_user_id: string }
        Returns: string
      }
      deduct_trade_balance: {
        Args: { p_amount: number; p_is_demo: boolean; p_user_id: string }
        Returns: number
      }
      finalize_tournament: {
        Args: { p_tournament_id: string }
        Returns: undefined
      }
      generate_referral_code: { Args: never; Returns: string }
      get_combined_leaderboard: {
        Args: { p_period?: string }
        Returns: {
          avatar_initials: string
          avatar_url: string
          copy_trades: number
          country_code: string
          id: string
          is_default: boolean
          profit: number
          regular_trades: number
          trades_count: number
          username: string
          win_rate: number
        }[]
      }
      get_my_leaderboard_position: {
        Args: { p_period?: string; p_user_id: string }
        Returns: Json
      }
      get_my_referral_commissions: {
        Args: { p_limit?: number; p_user_id: string }
        Returns: {
          commission_amount: number
          commission_percentage: number
          commission_type: string
          created_at: string
          from_user_email: string
          from_user_id: string
          from_user_name: string
          id: string
          level: number
          reference_amount: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_wallet_balance: {
        Args: { p_amount: number; p_column: string; p_user_id: string }
        Returns: undefined
      }
      is_admin: { Args: never; Returns: boolean }
      is_tournament_participant: {
        Args: { p_tournament_id: string }
        Returns: boolean
      }
      join_tournament: {
        Args: { p_tournament_id: string; p_user_id: string }
        Returns: string
      }
      place_tournament_trade: {
        Args: {
          p_amount: number
          p_direction: Database["public"]["Enums"]["trade_direction"]
          p_entry_price: number
          p_expiry_time: number
          p_market_symbol: string
          p_tournament_id: string
          p_user_id: string
        }
        Returns: string
      }
      process_copy_investment_completion: { Args: never; Returns: undefined }
      process_copy_trade_commission: {
        Args: {
          p_investment_id: string
          p_profit_amount: number
          p_user_id: string
        }
        Returns: undefined
      }
      process_deposit_commission: {
        Args: {
          p_deposit_amount: number
          p_transaction_id: string
          p_user_id: string
        }
        Returns: undefined
      }
      process_trade_commission: {
        Args: { p_profit_amount: number; p_trade_id: string; p_user_id: string }
        Returns: undefined
      }
      rebuy_tournament: {
        Args: { p_tournament_id: string; p_user_id: string }
        Returns: undefined
      }
      subscribe_copy_signals: {
        Args: { p_plan_id: string; p_user_id: string }
        Returns: string
      }
      transfer_referral_to_wallet: {
        Args: { p_amount: number; p_user_id: string }
        Returns: boolean
      }
      validate_referral_code: { Args: { p_code: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
      kyc_status: "none" | "pending" | "verified" | "rejected"
      market_type: "forex" | "crypto" | "otc"
      tournament_status:
        | "draft"
        | "upcoming"
        | "active"
        | "finished"
        | "cancelled"
      trade_direction: "call" | "put"
      trade_status: "open" | "won" | "lost" | "refund"
      transaction_status: "pending" | "approved" | "rejected"
      transaction_type: "deposit" | "withdrawal"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      kyc_status: ["none", "pending", "verified", "rejected"],
      market_type: ["forex", "crypto", "otc"],
      tournament_status: [
        "draft",
        "upcoming",
        "active",
        "finished",
        "cancelled",
      ],
      trade_direction: ["call", "put"],
      trade_status: ["open", "won", "lost", "refund"],
      transaction_status: ["pending", "approved", "rejected"],
      transaction_type: ["deposit", "withdrawal"],
    },
  },
} as const
