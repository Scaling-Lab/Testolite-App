// SmileRow - Visual mood indicator based on daily metrics
import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';
import { format, subDays, isSameDay } from 'date-fns';

// Faces from negative to positive
const FACES = ['😠', '😕', '😐', '🙂', '😄'];

interface DaySignal {
  date: Date;
  score: number | null; // 1-5 average or null if no data
}

interface SmileRowProps {
  signals: DaySignal[];
  selectedDate: Date;
  onSelectDate?: (date: Date) => void;
}

// Map score (1-5) to face index (0-4)
const scoreToFaceIndex = (score: number): number => {
  // score 1 = index 0 (😠), score 5 = index 4 (😄)
  return Math.max(0, Math.min(4, Math.round(score) - 1));
};

export const SmileRow: React.FC<SmileRowProps> = ({
  signals,
  selectedDate,
  onSelectDate,
}) => {
  const handlePress = (date: Date) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onSelectDate?.(date);
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {signals.map((signal, index) => {
          const isSelected = isSameDay(signal.date, selectedDate);
          const faceIndex = signal.score !== null ? scoreToFaceIndex(signal.score) : 2; // Default to neutral
          const hasData = signal.score !== null;

          return (
            <MotiView
              key={format(signal.date, 'yyyy-MM-dd')}
              from={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'timing', duration: 200, delay: index * 30 }}
            >
              <Pressable
                style={[
                  styles.faceContainer,
                  isSelected && styles.faceContainerSelected,
                  !hasData && styles.faceContainerNoData,
                ]}
                onPress={() => handlePress(signal.date)}
              >
                <Text
                  style={[
                    styles.face,
                    !isSelected && styles.faceDimmed,
                    !hasData && styles.faceNoData,
                  ]}
                >
                  {hasData ? FACES[faceIndex] : '○'}
                </Text>
                <Text style={[
                  styles.dayLabel,
                  isSelected && styles.dayLabelSelected,
                ]}>
                  {format(signal.date, 'EEE').charAt(0)}
                </Text>
              </Pressable>
            </MotiView>
          );
        })}
      </View>
    </View>
  );
};

// Helper function to compute signal score from check-in data
export const computeSignalScore = (checkin: {
  energy: number;
  drive: number;
  mood: number;
  motivation: number;
} | null): number | null => {
  if (!checkin) return null;

  // Average of energy, drive, mood, and motivation
  const avg = (checkin.energy + checkin.drive + checkin.mood + checkin.motivation) / 4;
  return avg;
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  faceContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    minWidth: 40,
  },
  faceContainerSelected: {
    backgroundColor: colors.bg.elevated,
  },
  faceContainerNoData: {
    opacity: 0.4,
  },
  face: {
    fontSize: 24,
  },
  faceDimmed: {
    opacity: 0.5,
  },
  faceNoData: {
    fontSize: 20,
    color: colors.text.tertiary,
  },
  dayLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  dayLabelSelected: {
    color: colors.text.primary,
  },
});

export default SmileRow;
