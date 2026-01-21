// Comprehensive Habit Library for TESTOLITE
// Categories: Sleep, Energy, Drive, Mood, Consistency

export type HabitCategory = 'sleep' | 'energy' | 'drive' | 'mood' | 'consistency';
export type HabitDifficulty = 'easy' | 'medium' | 'hard';

export interface HabitTemplate {
  id: string;
  category: HabitCategory;
  title: string;
  whyItMatters: string;
  action: string;
  microAction: string; // 2-minute version
  estMinutes: number;
  difficulty: HabitDifficulty;
  followupQuestion: string;
  icon: string;
  isCritical?: boolean; // Can repeat even if shown recently
  triggers: {
    lowSleep?: boolean;
    lowEnergy?: boolean;
    lowDrive?: boolean;
    lowMood?: boolean;
    missedProtocol?: boolean;
    weekendDrop?: boolean;
  };
}

// Full habit library - deterministic selection based on check-in data
export const HABIT_LIBRARY: HabitTemplate[] = [
  // SLEEP HABITS
  {
    id: 'sleep-cutoff',
    category: 'sleep',
    title: 'Set a caffeine cutoff',
    whyItMatters: 'Caffeine has a 6-hour half-life. Late intake disrupts deep sleep.',
    action: 'No caffeine after 2 PM today',
    microAction: 'Move your last coffee 1 hour earlier than usual',
    estMinutes: 1,
    difficulty: 'easy',
    followupQuestion: 'Did you stick to your caffeine cutoff?',
    icon: '☕',
    triggers: { lowSleep: true },
  },
  {
    id: 'sleep-wind-down',
    category: 'sleep',
    title: 'Create a wind-down routine',
    whyItMatters: 'Your brain needs transition time to prepare for sleep.',
    action: 'Start screen-free wind-down 30 min before bed',
    microAction: 'Put phone in another room 10 min before bed',
    estMinutes: 30,
    difficulty: 'medium',
    followupQuestion: 'Did you do your wind-down routine?',
    icon: '🌙',
    triggers: { lowSleep: true },
  },
  {
    id: 'sleep-consistent-wake',
    category: 'sleep',
    title: 'Fix your wake time',
    whyItMatters: 'Consistent wake times regulate your circadian rhythm.',
    action: 'Wake at the same time tomorrow (even if tired)',
    microAction: 'Set alarm for same time as yesterday',
    estMinutes: 1,
    difficulty: 'medium',
    followupQuestion: 'Did you wake at your target time?',
    icon: '⏰',
    isCritical: true,
    triggers: { lowSleep: true, weekendDrop: true },
  },
  {
    id: 'sleep-dark-room',
    category: 'sleep',
    title: 'Optimize sleep environment',
    whyItMatters: 'Light exposure during sleep reduces melatonin production.',
    action: 'Make bedroom completely dark tonight',
    microAction: 'Cover any light sources in your room',
    estMinutes: 5,
    difficulty: 'easy',
    followupQuestion: 'Was your room dark enough?',
    icon: '🌑',
    triggers: { lowSleep: true },
  },
  {
    id: 'sleep-temp',
    category: 'sleep',
    title: 'Cool down your sleep',
    whyItMatters: 'Core body temperature drop signals sleep onset.',
    action: 'Set room to 65-68°F (18-20°C) tonight',
    microAction: 'Open window slightly or adjust AC 2 degrees cooler',
    estMinutes: 2,
    difficulty: 'easy',
    followupQuestion: 'Did you sleep in a cooler room?',
    icon: '❄️',
    triggers: { lowSleep: true },
  },

  // ENERGY HABITS
  {
    id: 'energy-morning-light',
    category: 'energy',
    title: 'Get morning sunlight',
    whyItMatters: 'Early light exposure sets your circadian rhythm and boosts cortisol.',
    action: 'Get 10 min of outdoor light within 1 hour of waking',
    microAction: 'Step outside for 2 minutes right after waking',
    estMinutes: 10,
    difficulty: 'easy',
    followupQuestion: 'Did you get morning sunlight?',
    icon: '☀️',
    isCritical: true,
    triggers: { lowEnergy: true, lowSleep: true },
  },
  {
    id: 'energy-hydration',
    category: 'energy',
    title: 'Front-load hydration',
    whyItMatters: 'Dehydration causes fatigue. Morning hydration jumpstarts metabolism.',
    action: 'Drink 16oz water before any coffee',
    microAction: 'Drink one glass of water right now',
    estMinutes: 2,
    difficulty: 'easy',
    followupQuestion: 'Did you hydrate before coffee?',
    icon: '💧',
    triggers: { lowEnergy: true },
  },
  {
    id: 'energy-movement',
    category: 'energy',
    title: 'Morning movement boost',
    whyItMatters: 'Brief exercise increases blood flow and alertness.',
    action: 'Do 5 minutes of movement within 30 min of waking',
    microAction: 'Do 10 jumping jacks or a 1-min stretch',
    estMinutes: 5,
    difficulty: 'easy',
    followupQuestion: 'Did you move this morning?',
    icon: '🏃',
    triggers: { lowEnergy: true, lowDrive: true },
  },
  {
    id: 'energy-cold-exposure',
    category: 'energy',
    title: 'Cold exposure wake-up',
    whyItMatters: 'Cold triggers adrenaline and increases dopamine for hours.',
    action: 'End shower with 30 seconds of cold water',
    microAction: 'Splash cold water on face and wrists',
    estMinutes: 1,
    difficulty: 'hard',
    followupQuestion: 'Did you do cold exposure?',
    icon: '🚿',
    triggers: { lowEnergy: true, lowDrive: true },
  },
  {
    id: 'energy-protein-breakfast',
    category: 'energy',
    title: 'Protein-first breakfast',
    whyItMatters: 'Protein stabilizes blood sugar and prevents mid-morning crash.',
    action: 'Eat 20g+ protein in your first meal',
    microAction: 'Add eggs, yogurt, or protein shake to breakfast',
    estMinutes: 15,
    difficulty: 'medium',
    followupQuestion: 'Did you have a protein-rich first meal?',
    icon: '🥚',
    triggers: { lowEnergy: true },
  },

  // DRIVE HABITS
  {
    id: 'drive-one-thing',
    category: 'drive',
    title: 'Define your ONE thing',
    whyItMatters: 'Clarity eliminates decision fatigue and builds momentum.',
    action: 'Write down the one most important task for today',
    microAction: 'Name your #1 priority out loud right now',
    estMinutes: 2,
    difficulty: 'easy',
    followupQuestion: 'Did you identify and complete your ONE thing?',
    icon: '🎯',
    isCritical: true,
    triggers: { lowDrive: true },
  },
  {
    id: 'drive-no-phone-am',
    category: 'drive',
    title: 'Phone-free first hour',
    whyItMatters: 'Reactive mode kills proactive energy. Protect your morning.',
    action: 'No phone/social media for first hour after waking',
    microAction: 'Wait 15 minutes before checking phone',
    estMinutes: 60,
    difficulty: 'hard',
    followupQuestion: 'Did you avoid phone in the first hour?',
    icon: '📵',
    triggers: { lowDrive: true, lowMood: true },
  },
  {
    id: 'drive-small-win',
    category: 'drive',
    title: 'Stack an early win',
    whyItMatters: 'Completing tasks releases dopamine, building momentum.',
    action: 'Complete one small task within 30 min of starting work',
    microAction: 'Make your bed or clear your desk right now',
    estMinutes: 5,
    difficulty: 'easy',
    followupQuestion: 'Did you get an early win today?',
    icon: '✅',
    triggers: { lowDrive: true, lowMood: true },
  },
  {
    id: 'drive-time-block',
    category: 'drive',
    title: 'Time-block your peak hours',
    whyItMatters: 'Protecting focus time increases deep work output.',
    action: 'Block 90 minutes for your most important work',
    microAction: 'Set a 25-minute timer and work on one thing',
    estMinutes: 90,
    difficulty: 'medium',
    followupQuestion: 'Did you protect your focus block?',
    icon: '📅',
    triggers: { lowDrive: true },
  },

  // MOOD HABITS
  {
    id: 'mood-gratitude',
    category: 'mood',
    title: 'Gratitude snapshot',
    whyItMatters: 'Gratitude practice rewires the brain toward positivity.',
    action: 'Write 3 things you\'re grateful for today',
    microAction: 'Name one good thing about today out loud',
    estMinutes: 3,
    difficulty: 'easy',
    followupQuestion: 'Did you practice gratitude today?',
    icon: '🙏',
    triggers: { lowMood: true },
  },
  {
    id: 'mood-nature',
    category: 'mood',
    title: 'Green time',
    whyItMatters: 'Time in nature reduces cortisol and improves mood.',
    action: 'Spend 15 minutes outdoors in a green space',
    microAction: 'Step outside and look at trees or sky for 2 min',
    estMinutes: 15,
    difficulty: 'easy',
    followupQuestion: 'Did you get your green time?',
    icon: '🌳',
    triggers: { lowMood: true, lowEnergy: true },
  },
  {
    id: 'mood-connection',
    category: 'mood',
    title: 'Meaningful connection',
    whyItMatters: 'Social connection is a fundamental human need for wellbeing.',
    action: 'Have a genuine conversation with someone today',
    microAction: 'Send a message to someone you care about',
    estMinutes: 10,
    difficulty: 'medium',
    followupQuestion: 'Did you connect with someone today?',
    icon: '💬',
    triggers: { lowMood: true },
  },
  {
    id: 'mood-movement',
    category: 'mood',
    title: 'Mood-boosting movement',
    whyItMatters: 'Exercise releases endorphins that improve mood for hours.',
    action: 'Do 20 minutes of any physical activity',
    microAction: 'Take a 5-minute walk outside',
    estMinutes: 20,
    difficulty: 'medium',
    followupQuestion: 'Did you move your body today?',
    icon: '🚶',
    triggers: { lowMood: true, lowEnergy: true },
  },

  // CONSISTENCY HABITS
  {
    id: 'consistency-same-time',
    category: 'consistency',
    title: 'Lock in protocol time',
    whyItMatters: 'Fixed timing reduces friction and builds automatic habits.',
    action: 'Do your protocol at the exact same time as yesterday',
    microAction: 'Set a specific alarm for your protocol',
    estMinutes: 12,
    difficulty: 'medium',
    followupQuestion: 'Did you do the protocol at the same time?',
    icon: '🔒',
    isCritical: true,
    triggers: { missedProtocol: true },
  },
  {
    id: 'consistency-prep',
    category: 'consistency',
    title: 'Protocol preparation',
    whyItMatters: 'Reducing friction increases follow-through.',
    action: 'Prepare your protocol space the night before',
    microAction: 'Decide right now where you\'ll do tomorrow\'s protocol',
    estMinutes: 5,
    difficulty: 'easy',
    followupQuestion: 'Did you prep for tomorrow\'s protocol?',
    icon: '📋',
    triggers: { missedProtocol: true, weekendDrop: true },
  },
  {
    id: 'consistency-streak-protect',
    category: 'consistency',
    title: 'Protect your streak',
    whyItMatters: 'Streaks create positive pressure and identity reinforcement.',
    action: 'Complete your protocol today, no matter what',
    microAction: 'Do a shortened 5-min version if pressed for time',
    estMinutes: 12,
    difficulty: 'medium',
    followupQuestion: 'Did you protect your streak?',
    icon: '🔥',
    isCritical: true,
    triggers: { missedProtocol: true },
  },
  {
    id: 'consistency-weekend',
    category: 'consistency',
    title: 'Weekend protocol anchor',
    whyItMatters: 'Weekends are when most people break streaks.',
    action: 'Schedule your weekend protocol time right now',
    microAction: 'Put a reminder in your calendar for Saturday/Sunday',
    estMinutes: 2,
    difficulty: 'easy',
    followupQuestion: 'Did you maintain your weekend protocol?',
    icon: '📆',
    triggers: { weekendDrop: true },
  },
];

// Get habits by category
export const getHabitsByCategory = (category: HabitCategory): HabitTemplate[] => {
  return HABIT_LIBRARY.filter(h => h.category === category);
};

// Get habit by ID
export const getHabitById = (id: string): HabitTemplate | undefined => {
  return HABIT_LIBRARY.find(h => h.id === id);
};

// Get critical habits (can repeat)
export const getCriticalHabits = (): HabitTemplate[] => {
  return HABIT_LIBRARY.filter(h => h.isCritical);
};

// Icon mapping for categories
export const CATEGORY_ICONS: Record<HabitCategory, string> = {
  sleep: '😴',
  energy: '⚡',
  drive: '🎯',
  mood: '😊',
  consistency: '🔥',
};

// Color mapping for categories (desaturated for Testolite theme)
export const CATEGORY_COLORS: Record<HabitCategory, string> = {
  sleep: '#8B5CF6', // Purple
  energy: '#E63946', // Red (accent)
  drive: '#00AEEF', // Tech blue
  mood: '#10B981', // Green
  consistency: '#F59E0B', // Amber
};
