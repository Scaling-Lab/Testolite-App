// Daily performance quotes - 30 quotes that rotate daily
export const DAILY_QUOTES: string[] = [
  "Discipline is the signal. Results are the echo.",
  "Do the protocol. Keep the edge.",
  "Small daily wins build unstoppable momentum.",
  "You don't need hype. You need consistency.",
  "What you repeat becomes your baseline.",
  "Show up tired. Leave sharper.",
  "Momentum beats motivation.",
  "Your future self is built in quiet minutes.",
  "Strength is a habit, not a mood.",
  "When you feel nothing, you're still building.",
  "One clean action today changes the week.",
  "The system responds to what you do, not what you want.",
  "Be hard to break.",
  "Make your routine non-negotiable.",
  "Control the basics. The rest follows.",
  "You don't rise to goals. You fall to habits.",
  "Keep promises to yourself.",
  "Consistency is confidence.",
  "Train the signal, not the story.",
  "Win the morning, own the day.",
  "Focus on inputs. Outputs follow.",
  "Energy is earned.",
  "The edge is built in repetition.",
  "You're not stuck. You're uncalibrated.",
  "Make progress obvious.",
  "You only need one lever today.",
  "The plan works when you do.",
  "Stay steady. Stay dangerous.",
  "Stack the basics. Results compound.",
  "Trust the process. Own the outcome.",
];

// Get quote index for a specific date (deterministic)
export const getQuoteIndexForDate = (date: Date): number => {
  // Use days since epoch to get consistent daily index
  const daysSinceEpoch = Math.floor(date.getTime() / (1000 * 60 * 60 * 24));
  return daysSinceEpoch % DAILY_QUOTES.length;
};

// Get today's quote
export const getTodayQuote = (): string => {
  const index = getQuoteIndexForDate(new Date());
  return DAILY_QUOTES[index];
};

// Get quote for a specific date
export const getQuoteForDate = (date: Date): string => {
  const index = getQuoteIndexForDate(date);
  return DAILY_QUOTES[index];
};
