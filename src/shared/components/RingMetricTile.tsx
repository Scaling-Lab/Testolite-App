import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, fontFamily, animation } from '../theme/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface RingMetricTileProps {
  label: string;
  value: number;
  maxValue?: number;
  color: string;
  icon?: string;
  onIncrement?: () => void;
  onDecrement?: () => void;
  readonly?: boolean;
  unit?: string;
}

export const RingMetricTile: React.FC<RingMetricTileProps> = ({
  label,
  value,
  maxValue = 5,
  color,
  icon,
  onIncrement,
  onDecrement,
  readonly = false,
  unit,
}) => {
  const size = 100;
  const strokeWidth = 8;
  const center = size / 2;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;

  const progress = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    const targetProgress = (value / maxValue) * circumference;
    progress.value = withSpring(targetProgress, {
      damping: 15,
      stiffness: 100,
    });
  }, [value, maxValue]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference - progress.value,
  }));

  const handleIncrement = () => {
    if (value < maxValue && onIncrement) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      onIncrement();
    }
  };

  const handleDecrement = () => {
    if (value > 1 && onDecrement) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      onDecrement();
    }
  };

  return (
    <View style={styles.container}>
      {/* Header with icon and label */}
      <View style={styles.header}>
        {icon && <Text style={styles.icon}>{icon}</Text>}
        <Text style={styles.label}>{label}</Text>
      </View>

      {/* Ring Progress */}
      <View style={styles.ringContainer}>
        <Svg width={size} height={size} style={styles.svg}>
          <Defs>
            <LinearGradient id={`grad-${label}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={color} stopOpacity="1" />
              <Stop offset="100%" stopColor={color} stopOpacity="0.6" />
            </LinearGradient>
          </Defs>
          {/* Background circle */}
          <Circle
            cx={center}
            cy={center}
            r={r}
            stroke={colors.bg.elevated}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress circle */}
          <AnimatedCircle
            cx={center}
            cy={center}
            r={r}
            stroke={`url(#grad-${label})`}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            animatedProps={animatedProps}
            rotation="-90"
            origin={`${center}, ${center}`}
          />
        </Svg>

        {/* Center value */}
        <View style={styles.centerValue}>
          <Text style={[styles.valueText, { color }]}>{value}</Text>
          <Text style={styles.maxText}>/{maxValue}</Text>
          {unit && <Text style={styles.unitText}>{unit}</Text>}
        </View>
      </View>

      {/* +/- Controls */}
      {!readonly && (
        <View style={styles.controls}>
          <Pressable
            onPress={handleDecrement}
            style={[styles.controlButton, value <= 1 && styles.controlButtonDisabled]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[styles.controlText, value <= 1 && styles.controlTextDisabled]}>
              -
            </Text>
          </Pressable>
          <View style={styles.controlDivider} />
          <Pressable
            onPress={handleIncrement}
            style={[styles.controlButton, value >= maxValue && styles.controlButtonDisabled]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[styles.controlText, value >= maxValue && styles.controlTextDisabled]}>
              +
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.md,
    alignItems: 'center',
    flex: 1,
    minWidth: 140,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  icon: {
    fontSize: 16,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.primary,
  },
  ringContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    transform: [{ rotate: '0deg' }],
  },
  centerValue: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    lineHeight: 32,
  },
  maxText: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.text.tertiary,
    marginTop: -4,
  },
  unitText: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.full,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  controlButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  controlButtonDisabled: {
    opacity: 0.3,
  },
  controlText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    color: colors.text.primary,
  },
  controlTextDisabled: {
    color: colors.text.tertiary,
  },
  controlDivider: {
    width: 1,
    height: 20,
    backgroundColor: colors.border.subtle,
  },
});
