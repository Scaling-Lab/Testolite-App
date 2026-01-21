// RingMeter - Apple Activity-style circular progress ring
// Compact, reusable ring meter for metric visualization

import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withSpring,
} from 'react-native-reanimated';
import { colors, fontFamily, animation } from '../shared/theme/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface RingMeterProps {
  value: number;
  min?: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor?: string;
  showCenterText?: boolean;
  centerText?: string;
}

export const RingMeter: React.FC<RingMeterProps> = ({
  value,
  min = 1,
  max = 5,
  size = 44,
  strokeWidth = 7,
  color,
  trackColor = colors.bg.elevated,
  showCenterText = false,
  centerText,
}) => {
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Animated progress value
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    // Calculate progress (0 to 1)
    const progress = Math.max(0, Math.min(1, (value - min) / (max - min)));
    const targetOffset = circumference * (1 - progress);

    animatedProgress.value = withSpring(targetOffset, {
      damping: animation.spring.damping,
      stiffness: animation.spring.stiffness,
      mass: animation.spring.mass,
    });
  }, [value, min, max, circumference]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: animatedProgress.value,
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {/* Background track circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Animated progress circle */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          rotation={-90}
          origin={`${center}, ${center}`}
        />
      </Svg>

      {/* Optional center text */}
      {showCenterText && (
        <View style={styles.centerTextContainer}>
          <Text style={[styles.centerText, { color, fontSize: size * 0.32 }]}>
            {centerText ?? value}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTextContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    fontFamily: fontFamily.bold,
    textAlign: 'center',
  },
});

export default RingMeter;
