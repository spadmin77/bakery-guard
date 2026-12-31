export type UserRole = 'Owner' | 'Manager' | 'Baker' | 'Salesperson';

export interface StoreItem {
  id: string;
  item_name: string;
  tag: string;
  uom: string;
  price: number;
  qty: number;
  version: number;
}

export interface HubMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  sender_avatar_url?: string | null;
  message: string;
  created_at: string;
}
