import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';
import { colors, typography, spacing, radius, animation } from '../theme/tokens';
import { Score } from '../../domain/types';

interface SegmentedSliderProps {
  label: string;
  value: Score;
  onChange: (value: Score) => void;
  lowLabel?: string;
  highLabel?: string;
}

const SEGMENTS = [1, 2, 3, 4, 5] as const;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const SegmentedSlider: React.FC<SegmentedSliderProps> = ({
  label,
  value,
  onChange,
  lowLabel = 'Low',
  highLabel = 'High',
}) => {
  const handlePress = useCallback((segment: Score) => {
    if (segment !== value) {
      // Haptic feedback on selection
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      onChange(segment);
    }
  }, [value, onChange]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.valuePill}>
          <Text style={styles.valueText}>{value}</Text>
        </View>
      </View>

      <View style={styles.segmentsContainer}>
        {SEGMENTS.map((segment) => (
          <SegmentButton
            key={segment}
            segment={segment}
            isSelected={value === segment}
            onPress={() => handlePress(segment)}
          />
        ))}
      </View>

      <View style={styles.labelsRow}>
        <Text style={styles.endLabel}>{lowLabel}</Text>
        <Text style={styles.endLabel}>{highLabel}</Text>
      </View>
    </View>
  );
};

interface SegmentButtonProps {
  segment: Score;
  isSelected: boolean;
  onPress: () => void;
}

const SegmentButton: React.FC<SegmentButtonProps> = ({ segment, isSelected, onPress }) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
      backgroundColor: isSelected ? colors.accent.primary : colors.bg.elevated,
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.9, animation.springBouncy);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, animation.springBouncy);
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.segment, animatedStyle]}
    >
      <Text style={[
        styles.segmentText,
        isSelected && styles.segmentTextSelected,
      ]}>
        {segment}
      </Text>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  label: {
    ...typography.bodyBold,
    color: colors.text.primary,
  },
  valuePill: {
    backgroundColor: colors.accent.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    minWidth: 44,
    alignItems: 'center',
  },
  valueText: {
    ...typography.h2,
    color: colors.text.primary,
  },
  segmentsContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  segment: {
    flex: 1,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  segmentText: {
    ...typography.h2,
    color: colors.text.secondary,
  },
  segmentTextSelected: {
    color: colors.text.primary,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  endLabel: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
});
