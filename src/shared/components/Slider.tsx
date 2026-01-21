import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import RNSlider from '@react-native-community/slider';
import { colors, spacing, typography } from '../theme/tokens';
import { Score } from '../../domain/types';

interface SliderProps {
  label: string;
  value: Score;
  onChange: (value: Score) => void;
}

export const Slider: React.FC<SliderProps> = ({ label, value, onChange }) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
      <RNSlider
        style={styles.slider}
        minimumValue={1}
        maximumValue={5}
        step={1}
        value={value}
        onValueChange={(v) => onChange(v as Score)}
        minimumTrackTintColor={colors.accent.primary}
        maximumTrackTintColor={colors.bg.elevated}
        thumbTintColor={colors.accent.primary}
      />
      <View style={styles.labels}>
        <Text style={styles.labelText}>Low</Text>
        <Text style={styles.labelText}>High</Text>
      </View>
    </View>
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
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.bodyBold,
    color: colors.text.primary,
  },
  value: {
    ...typography.h3,
    color: colors.accent.primary,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  labelText: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
});
