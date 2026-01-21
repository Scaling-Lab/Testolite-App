import React, { memo } from 'react';
import { View, StyleSheet, ViewStyle, Pressable, Platform } from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { colors, radius, spacing, shadows } from '../theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'accent' | 'glass';
  onPress?: () => void;
  delay?: number;
  animate?: boolean;
}

export const Card: React.FC<CardProps> = memo(({
  children,
  style,
  variant = 'default',
  onPress,
  delay = 0,
  animate = true,
}) => {
  const handlePress = () => {
    if (onPress) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      onPress();
    }
  };

  const cardStyles = [
    styles.card,
    variant === 'elevated' && styles.elevated,
    variant === 'accent' && styles.accent,
    variant === 'glass' && styles.glass,
    style,
  ];

  const content = (
    <View style={cardStyles}>
      {children}
    </View>
  );

  if (!animate) {
    if (onPress) {
      return (
        <Pressable onPress={handlePress} style={styles.pressable}>
          {({ pressed }) => (
            <View style={[cardStyles, pressed && styles.pressed]}>
              {children}
            </View>
          )}
        </Pressable>
      );
    }
    return content;
  }

  if (onPress) {
    return (
      <MotiView
        from={{ opacity: 0, translateY: 15, scale: 0.98 }}
        animate={{ opacity: 1, translateY: 0, scale: 1 }}
        transition={{
          type: 'timing',
          duration: 350,
          delay,
        }}
      >
        <Pressable onPress={handlePress} style={styles.pressable}>
          {({ pressed }) => (
            <View style={[cardStyles, pressed && styles.pressed]}>
              {children}
            </View>
          )}
        </Pressable>
      </MotiView>
    );
  }

  return (
    <MotiView
      from={{ opacity: 0, translateY: 15, scale: 0.98 }}
      animate={{ opacity: 1, translateY: 0, scale: 1 }}
      transition={{
        type: 'timing',
        duration: 350,
        delay,
      }}
      style={cardStyles}
    >
      {children}
    </MotiView>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginBottom: spacing.md,
  },
  elevated: {
    backgroundColor: colors.bg.tertiary,
    borderColor: colors.border.default,
    ...shadows.md,
  },
  accent: {
    backgroundColor: colors.bg.tertiary,
    borderColor: colors.accent.primary,
    borderWidth: 1,
  },
  glass: {
    backgroundColor: 'rgba(19, 19, 22, 0.8)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  pressable: {
    marginBottom: spacing.md,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});

Card.displayName = 'Card';
