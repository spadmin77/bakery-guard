export type UserRole = 'Owner' | 'Baker' | 'Salesperson';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  pin: string;
}

export interface StoreItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  tag: 'Ingredient' | 'Packaging' | 'Other';
  unitPrice: number;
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
