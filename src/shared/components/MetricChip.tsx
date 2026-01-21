import React, { memo } from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { MotiView } from 'moti';
import { colors, typography, spacing, radius, shadows } from '../theme/tokens';

interface MetricChipProps {
  label: string;
  value: string | number;
  sublabel?: string;
  color?: string;
  variant?: 'default' | 'highlight' | 'subtle';
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  delay?: number;
}

export const MetricChip: React.FC<MetricChipProps> = memo(({
  label,
  value,
  sublabel,
  color = colors.accent.primary,
  variant = 'default',
  size = 'md',
  style,
  delay = 0,
}) => {
  const containerStyle = [
    styles.container,
    variant === 'highlight' && styles.highlightContainer,
    variant === 'subtle' && styles.subtleContainer,
    size === 'sm' && styles.containerSm,
    size === 'lg' && styles.containerLg,
    style,
  ];

  const valueStyle = [
    styles.value,
    size === 'sm' && styles.valueSm,
    size === 'lg' && styles.valueLg,
    { color: variant === 'highlight' ? color : colors.text.primary },
  ];

  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{
        type: 'timing',
        duration: 400,
        delay,
      }}
      style={containerStyle}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={valueStyle}>{value}</Text>
      {sublabel && <Text style={styles.sublabel}>{sublabel}</Text>}

      {variant === 'highlight' && (
        <View style={[styles.indicator, { backgroundColor: color }]} />
      )}
    </MotiView>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    minWidth: 90,
  },
  highlightContainer: {
    backgroundColor: colors.bg.tertiary,
    borderColor: colors.border.default,
  },
  subtleContainer: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  containerSm: {
    padding: spacing.sm,
    minWidth: 70,
  },
  containerLg: {
    padding: spacing.lg,
    minWidth: 110,
  },
  label: {
    ...typography.label,
    color: colors.text.tertiary,
    marginBottom: spacing.xs,
  },
  value: {
    ...typography.metric,
    color: colors.text.primary,
  },
  valueSm: {
    fontSize: 24,
    lineHeight: 28,
  },
  valueLg: {
    fontSize: 42,
    lineHeight: 46,
  },
  sublabel: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  indicator: {
    position: 'absolute',
    bottom: 0,
    left: spacing.md,
    right: spacing.md,
    height: 3,
    borderRadius: 2,
  },
});

MetricChip.displayName = 'MetricChip';
