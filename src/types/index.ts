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

export function managesOperations(role?: string) {
  return role === 'Owner' || role === 'Manager';
}

// Matches the database rule: managers cannot approve a batch they submitted.
export function canApproveBatch(user: { id: string; role: UserRole } | null, batch: { submitted_by?: string | null }) {
  return user?.role !== 'Manager' || batch.submitted_by !== user.id;
}

export function canReviewBatches(user?: { role: UserRole; can_review_batches?: boolean } | null) {
  return user?.role === 'Owner' || (user?.role === 'Manager' && user.can_review_batches !== false);
}
