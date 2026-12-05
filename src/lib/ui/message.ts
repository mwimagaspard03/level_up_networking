export type FeedbackTone = 'info' | 'success' | 'error';

export type FeedbackMessage = {
  text: string;
  tone: FeedbackTone;
};

export function feedbackText(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}
