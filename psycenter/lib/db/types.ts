export interface QaEntry {
  id: number;
  question: string;
  answer: string;
  keywords: string;
  source: 'admin' | 'ai';
  createdAt: string;
  updatedAt: string;
}

export type MessageSource = 'db' | 'ai' | 'booking' | 'crisis' | 'fallback';

export interface ChatMessage {
  id: number;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  source: MessageSource | null;
  qaId: number | null;
  editedAt: string | null;
  createdAt: string;
}

export interface BookingDraft {
  name?: string;
  phone?: string;
  service?: string;
  asked?: 'name' | 'phone' | 'service';
}

export type BookingStatus = 'new' | 'in_progress' | 'done' | 'cancelled';
export const BOOKING_STATUSES: BookingStatus[] = ['new', 'in_progress', 'done', 'cancelled'];

export interface Booking {
  id: number;
  name: string;
  phone: string;
  service: string;
  comment: string;
  origin: 'form' | 'chat';
  sessionId: string | null;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChatSessionSummary {
  id: string;
  createdAt: string;
  lastAt: string;
  messageCount: number;
  lastMessage: string;
  hasBooking: boolean;
}
