export type UserRole = 'Owner' | 'Manager' | 'Baker' | 'Salesperson';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  pin: string;
}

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

export function managesOperations(role?: string) {
  return role === 'Owner' || role === 'Manager';
}

export function canReviewBatches(user?: { role: UserRole; can_review_batches?: boolean } | null) {
  return user?.role === 'Owner' || (user?.role === 'Manager' && user.can_review_batches !== false);
}
