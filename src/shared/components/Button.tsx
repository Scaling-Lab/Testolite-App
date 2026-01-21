import React, { useCallback } from 'react';
import {
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  Pressable,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors, radius, spacing, typography, animation, shadows } from '../theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'urgency';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  style,
  fullWidth = false,
  icon,
}) => {
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.96, animation.springBouncy);
  }, []);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, animation.springBouncy);
  }, []);

  const handlePress = useCallback(() => {
    if (!disabled && !loading) {
      if (Platform.OS !== 'web') {
        if (variant === 'urgency' || variant === 'primary') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      }
      onPress();
    }
  }, [disabled, loading, onPress, variant]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const buttonStyle = [
    styles.button,
    styles[`${variant}Button`],
    styles[`${size}Size`],
    disabled && styles.disabledButton,
    fullWidth && styles.fullWidth,
    style,
  ];

  const textStyle = [
    styles.text,
    styles[`${size}Text`],
    styles[`${variant}Text`],
    disabled && styles.disabledText,
  ];

  const loaderColor = variant === 'ghost'
    ? colors.accent.primary
    : colors.text.primary;

  return (
    <AnimatedPressable
      style={[buttonStyle, animatedStyle]}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={loaderColor} size="small" />
      ) : (
        <>
          {icon}
          <Text style={textStyle}>{title}</Text>
        </>
      )}
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    gap: spacing.sm,
  },

  // Variants
  primaryButton: {
    backgroundColor: colors.accent.primary,
  },
  secondaryButton: {
    backgroundColor: colors.bg.elevated,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  ghostButton: {
    backgroundColor: 'transparent',
  },
  urgencyButton: {
    backgroundColor: colors.accent.urgency,
    ...shadows.sm,
  },
  disabledButton: {
    backgroundColor: colors.bg.tertiary,
    borderColor: colors.border.default,
  },

  // Sizes
  smSize: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 40,
  },
  mdSize: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 52,
  },
  lgSize: {
    paddingVertical: spacing.lg - 4,
    paddingHorizontal: spacing.xl,
    minHeight: 60,
  },

  // Text
  text: {
    ...typography.bodyBold,
    textAlign: 'center',
  },
  smText: {
    ...typography.smallBold,
  },
  mdText: {
    ...typography.bodyBold,
  },
  lgText: {
    ...typography.h3,
  },

  // Text colors
  primaryText: {
    color: colors.text.primary,
  },
  secondaryText: {
    color: colors.text.primary,
  },
  ghostText: {
    color: colors.accent.primary,
  },
  urgencyText: {
    color: colors.text.primary,
  },
  disabledText: {
    color: colors.text.disabled,
  },

  fullWidth: {
    width: '100%',
  },
});
