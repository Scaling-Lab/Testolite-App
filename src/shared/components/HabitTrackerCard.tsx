// HabitTrackerCard - Dashboard habit tracking component
import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';
import { HabitTemplate } from '../../domain/habitLibrary';

interface HabitProgress {
  habitId: string;
  template: HabitTemplate;
  weeklyProgress: number; // e.g., 2 out of 4
  weeklyTarget: number;   // e.g., 4
  isDoneToday: boolean;
  isSkippedToday: boolean;
}

interface HabitTrackerCardProps {
  habits: HabitProgress[];
  isToday: boolean;
  onMarkDone: (habitId: string) => Promise<void>;
  onSkip: (habitId: string) => Promise<void>;
}

export const HabitTrackerCard: React.FC<HabitTrackerCardProps> = ({
  habits,
  isToday,
  onMarkDone,
  onSkip,
}) => {
  const [loadingHabitId, setLoadingHabitId] = useState<string | null>(null);
  const [celebratingHabitId, setCelebratingHabitId] = useState<string | null>(null);

  const handleMarkDone = async (habitId: string) => {
    if (!isToday) return;

    setLoadingHabitId(habitId);

    try {
      await onMarkDone(habitId);

      // Trigger celebration
      setCelebratingHabitId(habitId);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      // Clear celebration after animation
      setTimeout(() => setCelebratingHabitId(null), 600);
    } finally {
      setLoadingHabitId(null);
    }
  };

  const handleSkip = async (habitId: string) => {
    if (!isToday) return;

    setLoadingHabitId(habitId);

    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      await onSkip(habitId);
    } finally {
      setLoadingHabitId(null);
    }
  };

  if (habits.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No habits selected for this week</Text>
        <Text style={styles.emptySubtext}>Choose your weekly focus habits in the Habits screen</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {habits.map((habit, index) => {
        const isCelebrating = celebratingHabitId === habit.habitId;
        const isLoading = loadingHabitId === habit.habitId;

        return (
          <MotiView
            key={habit.habitId}
            from={{ opacity: 0, translateX: -10 }}
            animate={{
              opacity: 1,
              translateX: 0,
              scale: isCelebrating ? [1, 1.02, 1] : 1,
            }}
            transition={{
              type: 'timing',
              duration: 200,
              delay: index * 50,
            }}
          >
            <View style={[
              styles.habitRow,
              habit.isDoneToday && styles.habitRowDone,
              habit.isSkippedToday && styles.habitRowSkipped,
            ]}>
              {/* Left side: icon + info */}
              <View style={styles.habitInfo}>
                <Text style={styles.habitIcon}>{habit.template.icon}</Text>
                <View style={styles.habitText}>
                  <Text style={[
                    styles.habitTitle,
                    habit.isDoneToday && styles.habitTitleDone,
                    habit.isSkippedToday && styles.habitTitleSkipped,
                  ]} numberOfLines={1}>
                    {habit.template.title}
                  </Text>
                  <View style={styles.progressRow}>
                    <Text style={styles.progressText}>
                      {habit.weeklyProgress}/{habit.weeklyTarget} this week
                    </Text>
                    {/* Mini progress dots */}
                    <View style={styles.progressDots}>
                      {Array.from({ length: habit.weeklyTarget }).map((_, i) => (
                        <View
                          key={i}
                          style={[
                            styles.progressDot,
                            i < habit.weeklyProgress && styles.progressDotFilled,
                          ]}
                        />
                      ))}
                    </View>
                  </View>
                </View>
              </View>

              {/* Right side: action buttons */}
              {isToday && (
                <View style={styles.actionButtons}>
                  {!habit.isDoneToday && !habit.isSkippedToday && (
                    <>
                      <Pressable
                        style={[styles.actionBtn, styles.skipBtn]}
                        onPress={() => handleSkip(habit.habitId)}
                        disabled={isLoading}
                      >
                        <Text style={styles.skipBtnText}>Skip</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.actionBtn, styles.doneBtn]}
                        onPress={() => handleMarkDone(habit.habitId)}
                        disabled={isLoading}
                      >
                        <Text style={styles.doneBtnText}>Done</Text>
                      </Pressable>
                    </>
                  )}
                  {habit.isDoneToday && (
                    <Pressable
                      style={[styles.actionBtn, styles.completedBtn]}
                      onPress={() => handleMarkDone(habit.habitId)}
                      disabled={isLoading}
                    >
                      <MotiView
                        animate={{ scale: isCelebrating ? [1, 1.3, 1] : 1 }}
                        transition={{ type: 'timing', duration: 300 }}
                      >
                        <Text style={styles.completedBtnText}>✓</Text>
                      </MotiView>
                    </Pressable>
                  )}
                  {habit.isSkippedToday && (
                    <Pressable
                      style={[styles.actionBtn, styles.skippedBtn]}
                      onPress={() => handleMarkDone(habit.habitId)}
                      disabled={isLoading}
                    >
                      <Text style={styles.skippedBtnText}>Skipped</Text>
                    </Pressable>
                  )}
                </View>
              )}

              {/* Historical view - read only status */}
              {!isToday && (
                <View style={styles.historyStatus}>
                  {habit.isDoneToday && (
                    <View style={styles.historyBadgeDone}>
                      <Text style={styles.historyBadgeText}>Done</Text>
                    </View>
                  )}
                  {habit.isSkippedToday && (
                    <View style={styles.historyBadgeSkip}>
                      <Text style={styles.historyBadgeTextSkip}>Skipped</Text>
                    </View>
                  )}
                  {!habit.isDoneToday && !habit.isSkippedToday && (
                    <View style={styles.historyBadgeEmpty}>
                      <Text style={styles.historyBadgeTextEmpty}>-</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </MotiView>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  emptyContainer: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  emptyText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.secondary,
  },
  emptySubtext: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  habitRowDone: {
    borderColor: colors.success,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  habitRowSkipped: {
    opacity: 0.6,
  },
  habitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  habitIcon: {
    fontSize: 20,
    marginRight: spacing.sm,
  },
  habitText: {
    flex: 1,
  },
  habitTitle: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.primary,
    marginBottom: 2,
  },
  habitTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.text.secondary,
  },
  habitTitleSkipped: {
    textDecorationLine: 'line-through',
    color: colors.text.tertiary,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressText: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  progressDots: {
    flexDirection: 'row',
    gap: 3,
  },
  progressDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.bg.elevated,
  },
  progressDotFilled: {
    backgroundColor: colors.success,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    minWidth: 50,
    alignItems: 'center',
  },
  skipBtn: {
    backgroundColor: colors.bg.elevated,
  },
  skipBtnText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.secondary,
  },
  doneBtn: {
    backgroundColor: colors.success,
  },
  doneBtnText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12,
    color: colors.text.primary,
  },
  completedBtn: {
    backgroundColor: colors.success,
    minWidth: 40,
  },
  completedBtnText: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text.primary,
  },
  skippedBtn: {
    backgroundColor: colors.bg.elevated,
  },
  skippedBtnText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  historyStatus: {
    minWidth: 60,
    alignItems: 'flex-end',
  },
  historyBadgeDone: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  historyBadgeText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    color: colors.text.primary,
  },
  historyBadgeSkip: {
    backgroundColor: colors.bg.elevated,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  historyBadgeTextSkip: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  historyBadgeEmpty: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  historyBadgeTextEmpty: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
});

export default HabitTrackerCard;
