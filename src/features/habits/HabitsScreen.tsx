import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from '@react-navigation/native';
import { Screen } from '../../shared/components/Screen';
import { Card } from '../../shared/components/Card';
import { HabitRowCard } from '../../shared/components/HabitRowCard';
import { colors, spacing, radius, fontFamily, typography } from '../../shared/theme/tokens';
import { HabitService, TodayHabit, WeeklyHabitProgress } from '../../services/HabitService';
import { HABIT_LIBRARY, HabitTemplate, CATEGORY_COLORS, HabitCategory } from '../../domain/habitLibrary';
import { format, subDays, isSameDay } from 'date-fns';

interface HabitsScreenProps {
  navigation: any;
}

export const HabitsScreen: React.FC<HabitsScreenProps> = ({ navigation }) => {
  const habitService = new HabitService();

  // State
  const [todayHabits, setTodayHabits] = useState<TodayHabit[]>([]);
  const [weeklyProgress, setWeeklyProgress] = useState<WeeklyHabitProgress[]>([]);
  const [calendar, setCalendar] = useState<{ date: string; completedCount: number }[]>([]);
  const [coreHabits, setCoreHabits] = useState<string[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<HabitCategory | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const habits = await habitService.getTodayHabits();
      setTodayHabits(habits);

      const progress = await habitService.getCoreWeeklyProgress();
      setWeeklyProgress(progress);

      const cal = await habitService.getHabitCalendar();
      setCalendar(cal);

      const core = await habitService.getCoreWeeklyHabits();
      setCoreHabits(core);
    } catch (error) {
      console.error('Error loading habits:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const handleHabitToggle = async (habit: TodayHabit) => {
    try {
      const newStatus = habit.isCompleted ? 'uncomplete' : 'complete';
      await habitService.updateHabitStatus(habit.habitId, newStatus);

      if (Platform.OS !== 'web' && !habit.isCompleted) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      const newHabits = await habitService.regenerateIfNeeded(
        newStatus === 'complete' ? 'complete' : 'skip'
      );
      setTodayHabits(newHabits);
    } catch (error) {
      console.error('Error updating habit:', error);
    }
  };

  const handleAddCoreHabit = async (habitId: string) => {
    if (coreHabits.includes(habitId)) {
      // Remove from core
      const newCore = coreHabits.filter(id => id !== habitId);
      await habitService.setCoreWeeklyHabits(newCore);
      setCoreHabits(newCore);
    } else if (coreHabits.length < 3) {
      // Add to core
      const newCore = [...coreHabits, habitId];
      await habitService.setCoreWeeklyHabits(newCore);
      setCoreHabits(newCore);
    } else {
      Alert.alert('Limit Reached', 'You can only select 3 core habits per week.');
    }

    const progress = await habitService.getCoreWeeklyProgress();
    setWeeklyProgress(progress);
  };

  // Calendar strip data (last 14 days)
  const calendarDays = Array.from({ length: 14 }, (_, i) => {
    const date = subDays(new Date(), 13 - i);
    const dateStr = format(date, 'yyyy-MM-dd');
    const calEntry = calendar.find(c => c.date === dateStr);
    return {
      date,
      dateStr,
      count: calEntry?.completedCount || 0,
      isToday: isSameDay(date, new Date()),
    };
  });

  // Group habits by category
  const habitsByCategory: Record<HabitCategory, HabitTemplate[]> = {
    sleep: HABIT_LIBRARY.filter(h => h.category === 'sleep'),
    energy: HABIT_LIBRARY.filter(h => h.category === 'energy'),
    drive: HABIT_LIBRARY.filter(h => h.category === 'drive'),
    mood: HABIT_LIBRARY.filter(h => h.category === 'mood'),
    consistency: HABIT_LIBRARY.filter(h => h.category === 'consistency'),
  };

  const categories: HabitCategory[] = ['sleep', 'energy', 'drive', 'mood', 'consistency'];
  const categoryLabels: Record<HabitCategory, string> = {
    sleep: 'Sleep',
    energy: 'Energy',
    drive: 'Drive',
    mood: 'Mood',
    consistency: 'Consistency',
  };

  return (
    <Screen edges={['bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent.primary}
          />
        }
      >
        {/* Header */}
        <MotiView
          from={{ opacity: 0, translateY: -10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300 }}
        >
          <Text style={styles.title}>HABITS</Text>
          <Text style={styles.subtitle}>Build your daily routines</Text>
        </MotiView>

        {/* Calendar Strip */}
        <Card delay={50}>
          <Text style={styles.sectionLabel}>14-DAY ACTIVITY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.calendarStrip}>
              {calendarDays.map((day, i) => (
                <View key={day.dateStr} style={styles.calendarDay}>
                  <Text style={styles.calendarDayName}>
                    {format(day.date, 'EEE').charAt(0)}
                  </Text>
                  <View
                    style={[
                      styles.calendarDot,
                      day.count > 0 && styles.calendarDotActive,
                      day.count >= 2 && styles.calendarDotHigh,
                      day.count >= 3 && styles.calendarDotFull,
                      day.isToday && styles.calendarDotToday,
                    ]}
                  >
                    {day.count > 0 && (
                      <Text style={styles.calendarDotText}>{day.count}</Text>
                    )}
                  </View>
                  {day.isToday && <View style={styles.todayIndicator} />}
                </View>
              ))}
            </View>
          </ScrollView>
        </Card>

        {/* Today's Habits */}
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 100 }}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's Habits</Text>
            <View style={styles.countChip}>
              <Text style={styles.countText}>
                {todayHabits.filter(h => h.isCompleted).length}/{todayHabits.length}
              </Text>
            </View>
          </View>

          {todayHabits.map((habit, index) => (
            <HabitRowCard
              key={habit.id}
              title={habit.template.title}
              icon={habit.template.icon}
              isCompleted={habit.isCompleted}
              onToggle={() => handleHabitToggle(habit)}
              onPress={() => {
                Alert.alert(
                  habit.template.title,
                  `${habit.template.whyItMatters}\n\nAction: ${habit.template.action}\n\n2-Min Version: ${habit.template.microAction}`,
                  [{ text: 'OK' }]
                );
              }}
              subtitle={habit.template.action}
              difficulty={habit.template.difficulty}
              estMinutes={habit.template.estMinutes}
              delay={index * 50}
            />
          ))}

          {todayHabits.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No habits yet. Check in to get started!</Text>
            </View>
          )}
        </MotiView>

        {/* Core Weekly Habits */}
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 200 }}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Weekly Focus</Text>
            <Pressable onPress={() => setShowLibrary(!showLibrary)}>
              <Text style={styles.editText}>{showLibrary ? 'Done' : 'Edit'}</Text>
            </Pressable>
          </View>

          {weeklyProgress.length > 0 ? (
            weeklyProgress.map((progress, i) => (
              <Card key={progress.habitId} delay={250 + i * 50}>
                <View style={styles.coreHabitRow}>
                  <View style={styles.coreHabitInfo}>
                    <Text style={styles.coreHabitIcon}>{progress.template.icon}</Text>
                    <View style={styles.coreHabitText}>
                      <Text style={styles.coreHabitTitle}>{progress.template.title}</Text>
                      <Text style={styles.coreHabitProgress}>
                        {progress.completions}/{progress.target} this week
                      </Text>
                    </View>
                  </View>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.min((progress.completions / progress.target) * 100, 100)}%` },
                      ]}
                    />
                  </View>
                </View>
              </Card>
            ))
          ) : (
            <Card delay={250}>
              <Text style={styles.emptyCore}>
                Choose 3 core habits to focus on this week.
              </Text>
              <Pressable
                style={styles.chooseButton}
                onPress={() => setShowLibrary(true)}
              >
                <Text style={styles.chooseButtonText}>Choose Habits</Text>
              </Pressable>
            </Card>
          )}
        </MotiView>

        {/* Habit Library */}
        {showLibrary && (
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 300 }}
          >
            <Text style={styles.libraryTitle}>Habit Library</Text>

            {/* Category tabs */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoryTabs}
            >
              {categories.map((cat) => (
                <Pressable
                  key={cat}
                  style={[
                    styles.categoryTab,
                    selectedCategory === cat && {
                      backgroundColor: CATEGORY_COLORS[cat],
                    },
                  ]}
                  onPress={() =>
                    setSelectedCategory(selectedCategory === cat ? null : cat)
                  }
                >
                  <Text
                    style={[
                      styles.categoryTabText,
                      selectedCategory === cat && styles.categoryTabTextActive,
                    ]}
                  >
                    {categoryLabels[cat]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Habits list */}
            {(selectedCategory ? [selectedCategory] : categories).map((cat) => (
              <View key={cat}>
                {!selectedCategory && (
                  <Text style={[styles.categoryHeader, { color: CATEGORY_COLORS[cat] }]}>
                    {categoryLabels[cat]}
                  </Text>
                )}
                {habitsByCategory[cat].map((habit) => {
                  const isCore = coreHabits.includes(habit.id);
                  return (
                    <Pressable
                      key={habit.id}
                      style={[styles.libraryItem, isCore && styles.libraryItemSelected]}
                      onPress={() => handleAddCoreHabit(habit.id)}
                    >
                      <Text style={styles.libraryIcon}>{habit.icon}</Text>
                      <View style={styles.libraryContent}>
                        <Text style={styles.libraryTitle2}>{habit.title}</Text>
                        <Text style={styles.libraryAction}>{habit.action}</Text>
                      </View>
                      <View
                        style={[
                          styles.libraryCheck,
                          isCore && styles.libraryCheckActive,
                        ]}
                      >
                        {isCore && <Text style={styles.libraryCheckText}>✓</Text>}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </MotiView>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 26,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    ...typography.label,
    color: colors.text.tertiary,
    marginBottom: spacing.sm,
  },
  calendarStrip: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  calendarDay: {
    alignItems: 'center',
    width: 36,
  },
  calendarDayName: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    color: colors.text.tertiary,
    marginBottom: 4,
  },
  calendarDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDotActive: {
    backgroundColor: `${colors.success}40`,
  },
  calendarDotHigh: {
    backgroundColor: `${colors.success}70`,
  },
  calendarDotFull: {
    backgroundColor: colors.success,
  },
  calendarDotToday: {
    borderWidth: 2,
    borderColor: colors.accent.primary,
  },
  calendarDotText: {
    fontFamily: fontFamily.bold,
    fontSize: 11,
    color: colors.text.primary,
  },
  todayIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent.primary,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    color: colors.text.primary,
  },
  countChip: {
    backgroundColor: colors.bg.elevated,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  countText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  editText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.accent.primary,
  },
  emptyState: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    ...typography.small,
    color: colors.text.tertiary,
  },
  coreHabitRow: {
    gap: spacing.sm,
  },
  coreHabitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  coreHabitIcon: {
    fontSize: 24,
  },
  coreHabitText: {
    flex: 1,
  },
  coreHabitTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    color: colors.text.primary,
  },
  coreHabitProgress: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.bg.elevated,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: 3,
  },
  emptyCore: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  chooseButton: {
    backgroundColor: colors.accent.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignSelf: 'center',
  },
  chooseButtonText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  libraryTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  categoryTabs: {
    marginBottom: spacing.md,
  },
  categoryTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.bg.secondary,
    marginRight: spacing.sm,
  },
  categoryTabText: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.text.tertiary,
  },
  categoryTabTextActive: {
    color: colors.text.primary,
  },
  categoryHeader: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  libraryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  libraryItemSelected: {
    borderColor: colors.success,
  },
  libraryIcon: {
    fontSize: 20,
    marginRight: spacing.md,
  },
  libraryContent: {
    flex: 1,
  },
  libraryTitle2: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.primary,
    marginBottom: 2,
  },
  libraryAction: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  libraryCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  libraryCheckActive: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  libraryCheckText: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.text.primary,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});
