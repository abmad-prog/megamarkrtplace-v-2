import type { OrderStatus } from "./status";

export interface SellerDeliveryCompanyView {
  slug: string;
  name: string;
  name_fr: string;
  name_ar: string;
  base_fee_dzd: number;
  estimated_days: string;
  supports_cod: boolean;
  supports_stop_desk: boolean;
  supports_home_delivery: boolean;
  is_active: boolean;
  is_hand_to_hand: boolean;
  courier_supported: boolean;
  required_credentials: Array<string>;
  connected: boolean;
  enabled: boolean;
  verified_at: string | null;
  last_error: string | null;
}

export interface AdDeliveryOption {
  slug: string;
  name: string;
  name_fr: string;
  name_ar: string;
  base_fee_dzd: number;
  supports_home: boolean;
  supports_stop_desk: boolean;
  is_hand_to_hand: boolean;
}

export interface AdOrderInfo {
  ad_id: string;
  ad_title: string;
  ad_price: number;
  ad_images: Array<string>;
  seller_id: string;
  seller_name: string;
  seller_wilaya_code: number;
  payment_options: Array<string>;
  delivery_options: Array<AdDeliveryOption>;
}

export interface DeliveryReference {
  wilayas: Array<{ code: number; nameFr: string; nameAr: string }>;
  communes: Array<{ wilayaCode: number; nameFr: string; nameAr: string }>;
}

export interface ShipmentEvent {
  status: string;
  rawStatus: string;
  timestamp: string;
}

export interface ShipmentView {
  courier: string;
  tracking_number: string;
  status: OrderStatus;
  raw_status: string | null;
  events: Array<ShipmentEvent>;
  last_synced_at: string | null;
}

export interface OrderView {
  id: string;
  ad_id: string;
  ad_title: string;
  ad_image: string | null;
  buyer_id: string;
  buyer_name: string;
  buyer_first_name: string | null;
  buyer_last_name: string | null;
  seller_id: string;
  seller_name: string;
  quantity: number;
  unit_price_dzd: number;
  delivery_company_slug: string;
  delivery_company_name: string;
  delivery_type: "hand_to_hand" | "home" | "stopdesk";
  wilaya_code: number | null;
  commune_name: string | null;
  address: string | null;
  phone: string;
  note: string | null;
  stop_desk_id: string | null;
  stop_desk_name: string | null;
  delivery_fee_dzd: number;
  cod_total_dzd: number;
  status: OrderStatus;
  tracking_number: string | null;
  created_at: string;
  updated_at: string;
  shipment: ShipmentView | null;
}

export interface AdminSellerDeliveryRow {
  seller_id: string;
  seller_name: string;
  company_slug: string;
  is_active: boolean;
  verified_at: string | null;
  last_error: string | null;
  updated_at: string;
}
