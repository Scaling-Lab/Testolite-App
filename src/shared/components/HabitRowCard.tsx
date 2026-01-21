import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { MotiView } from 'moti';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors, spacing, radius, fontFamily, animation } from '../theme/tokens';

interface HabitRowCardProps {
  title: string;
  icon?: string;
  isCompleted: boolean;
  onToggle: () => void;
  onPress?: () => void;
  subtitle?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  estMinutes?: number;
  delay?: number;
}

const CheckIcon: React.FC<{ isCompleted: boolean }> = ({ isCompleted }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24">
    <Circle
      cx={12}
      cy={12}
      r={10}
      fill={isCompleted ? colors.success : 'transparent'}
      stroke={isCompleted ? colors.success : colors.border.default}
      strokeWidth={2}
    />
    {isCompleted && (
      <Path
        d="M8 12l2.5 2.5L16 9"
        stroke={colors.text.primary}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    )}
  </Svg>
);

export const HabitRowCard: React.FC<HabitRowCardProps> = ({
  title,
  icon,
  isCompleted,
  onToggle,
  onPress,
  subtitle,
  difficulty,
  estMinutes,
  delay = 0,
}) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, animation.springBouncy);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, animation.springBouncy);
  };

  const handleToggle = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(
        isCompleted
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success
      );
    }
    onToggle();
  };

  const getDifficultyColor = () => {
    switch (difficulty) {
      case 'easy':
        return colors.success;
      case 'medium':
        return colors.warning;
      case 'hard':
        return colors.accent.primary;
      default:
        return colors.text.tertiary;
    }
  };

  return (
    <MotiView
      from={{ opacity: 0, translateX: -20 }}
      animate={{ opacity: 1, translateX: 0 }}
      transition={{ type: 'timing', duration: 300, delay }}
    >
      <Animated.View style={animatedStyle}>
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={[styles.container, isCompleted && styles.containerCompleted]}
        >
          {/* Left: Icon */}
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>{icon || '📋'}</Text>
          </View>

          {/* Center: Content */}
          <View style={styles.content}>
            <Text
              style={[styles.title, isCompleted && styles.titleCompleted]}
              numberOfLines={1}
            >
              {title}
            </Text>
            {(subtitle || difficulty || estMinutes) && (
              <View style={styles.meta}>
                {subtitle && (
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {subtitle}
                  </Text>
                )}
                {difficulty && (
                  <View style={[styles.badge, { borderColor: getDifficultyColor() }]}>
                    <Text style={[styles.badgeText, { color: getDifficultyColor() }]}>
                      {difficulty}
                    </Text>
                  </View>
                )}
                {estMinutes && (
                  <Text style={styles.time}>{estMinutes}m</Text>
                )}
              </View>
            )}
          </View>

          {/* Right: Check button */}
          <Pressable
            onPress={handleToggle}
            style={styles.checkButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <CheckIcon isCompleted={isCompleted} />
          </Pressable>
        </Pressable>
      </Animated.View>
    </MotiView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  containerCompleted: {
    opacity: 0.7,
    backgroundColor: colors.bg.tertiary,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  icon: {
    fontSize: 20,
  },
  content: {
    flex: 1,
    marginRight: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: 2,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.text.tertiary,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    flex: 1,
  },
  badge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  time: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  checkButton: {
    padding: spacing.xs,
  },
});
