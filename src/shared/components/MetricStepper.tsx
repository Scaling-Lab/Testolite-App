// MetricStepper - Compteur (+/-) control for metrics with Apple-style ring meter
import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';
import { Score } from '../../domain/types';
import { RingMeter } from '../../components/RingMeter';

interface MetricStepperProps {
  label: string;
  icon: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  accentColor?: string;
  onChange: (value: number) => void;
  disabled?: boolean;
  showRing?: boolean; // Show Apple-style ring meter (default: true)
}

export const MetricStepper: React.FC<MetricStepperProps> = ({
  label,
  icon,
  value,
  min = 1,
  max = 5,
  step = 1,
  unit = '',
  accentColor = colors.accent.primary,
  onChange,
  disabled = false,
  showRing = true,
}) => {
  const handleDecrement = () => {
    if (disabled || value <= min) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const newValue = Math.max(min, value - step);
    onChange(Math.round(newValue * 10) / 10); // Handle decimals
  };

  const handleIncrement = () => {
    if (disabled || value >= max) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const newValue = Math.min(max, value + step);
    onChange(Math.round(newValue * 10) / 10);
  };

  // Format display value
  const displayValue = step < 1 ? value.toFixed(1) : value.toString();

  return (
    <View style={[styles.container, disabled && styles.containerDisabled]}>
      {/* Left: Icon + Label */}
      <View style={styles.labelSection}>
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.label}>{label}</Text>
      </View>

      {/* Center: Apple-style ring meter (optional) */}
      {showRing && (
        <View style={styles.ringContainer}>
          <RingMeter
            value={value}
            min={min}
            max={max}
            size={40}
            strokeWidth={6}
            color={accentColor}
          />
        </View>
      )}

      {/* Right: Stepper controls */}
      <View style={styles.stepperSection}>
        <Pressable
          style={[
            styles.stepButton,
            value <= min && styles.stepButtonDisabled,
          ]}
          onPress={handleDecrement}
          disabled={disabled || value <= min}
        >
          <Text style={[
            styles.stepButtonText,
            value <= min && styles.stepButtonTextDisabled,
          ]}>
            -
          </Text>
        </Pressable>

        <View style={styles.valueContainer}>
          <Text style={styles.value}>{displayValue}</Text>
          {unit && <Text style={styles.unit}>{unit}</Text>}
        </View>

        <Pressable
          style={[
            styles.stepButton,
            value >= max && styles.stepButtonDisabled,
          ]}
          onPress={handleIncrement}
          disabled={disabled || value >= max}
        >
          <Text style={[
            styles.stepButtonText,
            value >= max && styles.stepButtonTextDisabled,
          ]}>
            +
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

// Compact version for sleep hours
export const SleepHoursStepper: React.FC<{
  hours: number;
  quality: Score;
  onHoursChange: (value: number) => void;
  onQualityChange: (value: Score) => void;
  disabled?: boolean;
}> = ({ hours, quality, onHoursChange, onQualityChange, disabled }) => {
  return (
    <View style={styles.sleepContainer}>
      <View style={styles.sleepHeader}>
        <Text style={styles.sleepIcon}>😴</Text>
        <Text style={styles.sleepTitle}>Sleep</Text>
      </View>

      <View style={styles.sleepRow}>
        {/* Hours */}
        <View style={styles.sleepMetric}>
          <Text style={styles.sleepLabel}>Hours</Text>
          <View style={styles.compactStepper}>
            <Pressable
              style={styles.compactStepBtn}
              onPress={() => {
                if (hours > 0) {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onHoursChange(Math.max(0, hours - 0.5));
                }
              }}
              disabled={disabled || hours <= 0}
            >
              <Text style={styles.compactStepText}>-</Text>
            </Pressable>
            <Text style={styles.sleepValue}>{hours.toFixed(1)}h</Text>
            <Pressable
              style={styles.compactStepBtn}
              onPress={() => {
                if (hours < 12) {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onHoursChange(Math.min(12, hours + 0.5));
                }
              }}
              disabled={disabled || hours >= 12}
            >
              <Text style={styles.compactStepText}>+</Text>
            </Pressable>
          </View>
        </View>

        {/* Quality */}
        <View style={styles.sleepMetric}>
          <Text style={styles.sleepLabel}>Quality</Text>
          <View style={styles.compactStepper}>
            <Pressable
              style={styles.compactStepBtn}
              onPress={() => {
                if (quality > 1) {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onQualityChange((quality - 1) as Score);
                }
              }}
              disabled={disabled || quality <= 1}
            >
              <Text style={styles.compactStepText}>-</Text>
            </Pressable>
            <Text style={styles.sleepValue}>{quality}/5</Text>
            <Pressable
              style={styles.compactStepBtn}
              onPress={() => {
                if (quality < 5) {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onQualityChange((quality + 1) as Score);
                }
              }}
              disabled={disabled || quality >= 5}
            >
              <Text style={styles.compactStepText}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginBottom: spacing.sm,
  },
  containerDisabled: {
    opacity: 0.6,
  },
  labelSection: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 100,
  },
  icon: {
    fontSize: 18,
    marginRight: spacing.sm,
  },
  label: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  ringContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.sm,
  },
  stepperSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  stepButton: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonDisabled: {
    opacity: 0.3,
  },
  stepButtonText: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
  },
  stepButtonTextDisabled: {
    color: colors.text.tertiary,
  },
  valueContainer: {
    minWidth: 40,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  value: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
  },
  unit: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginLeft: 2,
  },
  // Sleep compound component styles
  sleepContainer: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginBottom: spacing.sm,
  },
  sleepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sleepIcon: {
    fontSize: 20,
    marginRight: spacing.sm,
  },
  sleepTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  sleepRow: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  sleepMetric: {
    flex: 1,
  },
  sleepLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.tertiary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  compactStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  compactStepBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactStepText: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
  },
  sleepValue: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.text.primary,
    minWidth: 50,
    textAlign: 'center',
  },
});

export default MetricStepper;
