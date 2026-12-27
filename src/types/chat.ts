export type MessageRole = 'user' | 'assistant';

export type FeedbackState = 'none' | 'up' | 'down';

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  feedback?: FeedbackState;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export type ThemeMode = 'dark' | 'light';
