import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Screen } from '../../shared/components/Screen';
import { Button } from '../../shared/components/Button';
import { colors, spacing, typography, radius } from '../../shared/theme/tokens';
import { GoalType } from '../../domain/types';
import { UserService } from '../../services/UserService';
import { getDeviceTimezone } from '../../shared/utils/timezone';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const GOALS: { value: GoalType; label: string }[] = [
  { value: 'energy', label: 'Energy' },
  { value: 'drive', label: 'Drive' },
  { value: 'body', label: 'Body' },
  { value: 'confidence', label: 'Confidence' },
  { value: 'performance', label: 'Performance' },
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [selectedGoal, setSelectedGoal] = useState<GoalType>('energy');
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  const userService = new UserService();

  const handleComplete = async () => {
    setLoading(true);
    try {
      await userService.completeOnboarding({
        timezone: getDeviceTimezone(),
        goalPrimary: selectedGoal,
        remindersEnabled,
      });
      onComplete();
    } catch (error) {
      console.error('Onboarding error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scrollable={false}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>TESTOLITE</Text>
          <Text style={styles.subtitle}>Performance Tracker</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Primary Goal</Text>
          <Text style={styles.sectionSubtitle}>
            Choose what you want to optimize
          </Text>

          <View style={styles.goals}>
            {GOALS.map((goal) => (
              <TouchableOpacity
                key={goal.value}
                style={[
                  styles.goalButton,
                  selectedGoal === goal.value && styles.goalButtonActive,
                ]}
                onPress={() => setSelectedGoal(goal.value)}
              >
                <Text
                  style={[
                    styles.goalText,
                    selectedGoal === goal.value && styles.goalTextActive,
                  ]}
                >
                  {goal.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setRemindersEnabled(!remindersEnabled)}
          >
            <Text style={styles.toggleLabel}>Daily Reminders</Text>
            <View
              style={[
                styles.toggle,
                remindersEnabled && styles.toggleActive,
              ]}
            >
              <View
                style={[
                  styles.toggleThumb,
                  remindersEnabled && styles.toggleThumbActive,
                ]}
              />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Button
            title="Begin Protocol"
            onPress={handleComplete}
            loading={loading}
          />
        </View>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop: spacing.xxl,
  },
  title: {
    ...typography.hero,
    color: colors.text.primary,
    letterSpacing: 2,
  },
  subtitle: {
    ...typography.small,
    color: colors.text.secondary,
    marginTop: spacing.xs,
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  goals: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  goalButton: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.bg.secondary,
    borderWidth: 2,
    borderColor: colors.border.default,
  },
  goalButtonActive: {
    borderColor: colors.accent.primary,
    backgroundColor: colors.bg.elevated,
  },
  goalText: {
    ...typography.bodyBold,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  goalTextActive: {
    color: colors.accent.primary,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.md,
  },
  toggleLabel: {
    ...typography.body,
    color: colors.text.primary,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bg.elevated,
    padding: 2,
  },
  toggleActive: {
    backgroundColor: colors.accent.primary,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.text.primary,
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  footer: {
    paddingBottom: spacing.lg,
  },
});
