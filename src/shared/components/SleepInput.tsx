// SleepInput - Sleep hours stepper + quality selector
import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';
import { Score } from '../../domain/types';

interface SleepInputProps {
  sleepHours: number;
  sleepQuality: Score;
  onHoursChange: (hours: number) => void;
  onQualityChange: (quality: Score) => void;
}

const QUALITY_LABELS: Record<Score, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Okay',
  4: 'Good',
  5: 'Great',
};

export const SleepInput: React.FC<SleepInputProps> = ({
  sleepHours,
  sleepQuality,
  onHoursChange,
  onQualityChange,
}) => {
  const handleHoursChange = (delta: number) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const newValue = Math.max(0, Math.min(12, sleepHours + delta));
    onHoursChange(newValue);
  };

  const handleQualitySelect = (quality: Score) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onQualityChange(quality);
  };

  return (
    <View style={styles.container}>
      {/* Sleep Hours Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>HOURS SLEPT</Text>
        <View style={styles.hoursRow}>
          <Pressable
            onPress={() => handleHoursChange(-0.5)}
            style={({ pressed }) => [
              styles.stepperButton,
              pressed && styles.stepperButtonPressed,
            ]}
          >
            <Text style={styles.stepperButtonText}>-</Text>
          </Pressable>

          <View style={styles.hoursDisplay}>
            <Text style={styles.hoursValue}>{sleepHours.toFixed(1)}</Text>
            <Text style={styles.hoursUnit}>h</Text>
          </View>

          <Pressable
            onPress={() => handleHoursChange(0.5)}
            style={({ pressed }) => [
              styles.stepperButton,
              pressed && styles.stepperButtonPressed,
            ]}
          >
            <Text style={styles.stepperButtonText}>+</Text>
          </Pressable>
        </View>
      </View>

      {/* Sleep Quality Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>SLEEP QUALITY</Text>
        <View style={styles.qualityRow}>
          {([1, 2, 3, 4, 5] as Score[]).map((q) => (
            <Pressable
              key={q}
              onPress={() => handleQualitySelect(q)}
              style={[
                styles.qualityButton,
                sleepQuality === q && styles.qualityButtonActive,
              ]}
            >
              <Text style={[
                styles.qualityNumber,
                sleepQuality === q && styles.qualityNumberActive,
              ]}>
                {q}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.qualityLabel}>{QUALITY_LABELS[sleepQuality]}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionLabel: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    color: colors.text.tertiary,
    letterSpacing: 1,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  stepperButtonPressed: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
  },
  stepperButtonText: {
    fontFamily: fontFamily.bold,
    fontSize: 24,
    color: colors.text.primary,
    lineHeight: 28,
  },
  hoursDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    minWidth: 80,
    justifyContent: 'center',
  },
  hoursValue: {
    fontFamily: fontFamily.bold,
    fontSize: 36,
    color: colors.text.primary,
  },
  hoursUnit: {
    fontFamily: fontFamily.medium,
    fontSize: 18,
    color: colors.text.secondary,
    marginLeft: 2,
  },
  qualityRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  qualityButton: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  qualityButtonActive: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
  },
  qualityNumber: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.secondary,
  },
  qualityNumberActive: {
    color: colors.text.primary,
  },
  qualityLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.text.tertiary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
