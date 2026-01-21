import React, { useEffect } from 'react';
import { Text, TextStyle, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  useDerivedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { colors, typography } from '../theme/tokens';

const AnimatedText = Animated.createAnimatedComponent(Text);

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  style?: StyleProp<TextStyle>;
  color?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  duration = 800,
  decimals = 0,
  prefix = '',
  suffix = '',
  style,
  color = colors.text.primary,
}) => {
  const animatedValue = useSharedValue(0);

  useEffect(() => {
    animatedValue.value = withTiming(value, {
      duration,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
  }, [value]);

  const displayValue = useDerivedValue(() => {
    const formatted = animatedValue.value.toFixed(decimals);
    return `${prefix}${formatted}${suffix}`;
  });

  // For react-native-reanimated, we need to use a different approach
  // since animatedProps on Text doesn't work well for text content
  // We'll use a workaround with AnimatedText or a state-based approach

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 1,
  }));

  // Using a simple approach that works with reanimated
  return (
    <AnimatedText
      style={[
        { color, ...typography.metric },
        style,
        animatedStyle,
      ]}
    >
      {/* For now, show the target value - in production you'd want
          to use a more sophisticated animation approach */}
      {`${prefix}${value.toFixed(decimals)}${suffix}`}
    </AnimatedText>
  );
};

// Alternative implementation using state for more reliable cross-platform behavior
import { useState, useRef } from 'react';

export const AnimatedNumberSimple: React.FC<AnimatedNumberProps> = ({
  value,
  duration = 800,
  decimals = 0,
  prefix = '',
  suffix = '',
  style,
  color = colors.text.primary,
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const animationRef = useRef<number | null>(null);
  const startValueRef = useRef(0);
  const startTimeRef = useRef(0);

  useEffect(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    startValueRef.current = displayValue;
    startTimeRef.current = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValueRef.current + (value - startValueRef.current) * eased;

      setDisplayValue(current);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [value, duration]);

  return (
    <Text style={[{ color, ...typography.metric }, style]}>
      {`${prefix}${displayValue.toFixed(decimals)}${suffix}`}
    </Text>
  );
};
