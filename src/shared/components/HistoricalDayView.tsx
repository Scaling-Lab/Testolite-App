// HistoricalDayView - Visual report for historical check-in data
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MotiView } from 'moti';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';
import { DailyCheckin, Score, HabitLog } from '../../domain/types';
import { format } from 'date-fns';
import { RingMeter } from '../../components/RingMeter';

interface HistoricalDayViewProps {
  checkin: DailyCheckin | null;
  habitLogs: HabitLog[];
  weekAverage?: {
    energy: number;
    drive: number;
    mood: number;
    motivation: number;
  };
}

// Mini ring for metric visualization
const MetricRing: React.FC<{
  value: Score;
  label: string;
  icon: string;
  color: string;
}> = ({ value, label, icon, color }) => {
  const percentage = (value / 5) * 100;

  return (
    <View style={styles.ringContainer}>
      <View style={styles.ringOuter}>
        {/* Background ring */}
        <View style={styles.ringBackground} />
        {/* Filled arc (simplified as segments) */}
        <View style={[styles.ringFill, { backgroundColor: color, opacity: percentage / 100 }]} />
        {/* Center content */}
        <View style={styles.ringCenter}>
          <Text style={styles.ringIcon}>{icon}</Text>
          <Text style={[styles.ringValue, { color }]}>{value}</Text>
        </View>
      </View>
      <Text style={styles.ringLabel}>{label}</Text>
    </View>
  );
};

// Mini ring for metric visualization (Apple Activity-style)
const MetricRingRow: React.FC<{
  value: Score;
  label: string;
  icon: string;
  color: string;
  avgValue?: number;
}> = ({ value, label, icon, color, avgValue }) => {
  return (
    <View style={styles.ringRowMetric}>
      {/* Ring meter */}
      <View style={styles.ringRowRing}>
        <RingMeter
          value={value}
          min={1}
          max={5}
          size={44}
          strokeWidth={7}
          color={color}
        />
      </View>
      {/* Label and value */}
      <View style={styles.ringRowInfo}>
        <View style={styles.ringRowHeader}>
          <Text style={styles.ringRowIcon}>{icon}</Text>
          <Text style={styles.ringRowLabel}>{label}</Text>
        </View>
        <View style={styles.ringRowValueRow}>
          <Text style={[styles.ringRowValue, { color }]}>{value}</Text>
          <Text style={styles.ringRowMax}>/5</Text>
          {avgValue !== undefined && (
            <Text style={styles.ringRowAvg}>
              (avg: {avgValue.toFixed(1)})
            </Text>
          )}
        </View>
      </View>
    </View>
  );
};

export const HistoricalDayView: React.FC<HistoricalDayViewProps> = ({
  checkin,
  habitLogs,
  weekAverage,
}) => {
  if (!checkin) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📭</Text>
        <Text style={styles.emptyTitle}>No data for this day</Text>
        <Text style={styles.emptySubtext}>
          Check-ins are only available for completed days
        </Text>
      </View>
    );
  }

  const habitsCompleted = habitLogs.filter(h => h.status === 'done').length;
  const habitsSkipped = habitLogs.filter(h => h.status === 'skip').length;

  return (
    <MotiView
      from={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ type: 'timing', duration: 300 }}
    >
      {/* Date header */}
      <View style={styles.dateHeader}>
        <Text style={styles.dateText}>
          {format(new Date(checkin.date), 'EEEE, MMMM d')}
        </Text>
        <View style={styles.historyBadge}>
          <Text style={styles.historyBadgeText}>Historical</Text>
        </View>
      </View>

      {/* Main metrics grid */}
      <View style={styles.metricsCard}>
        <Text style={styles.sectionLabel}>METRICS SNAPSHOT</Text>

        <View style={styles.ringsGrid}>
          <MetricRingRow
            value={checkin.energy}
            label="Energy"
            icon="⚡"
            color={colors.accent.primary}
            avgValue={weekAverage?.energy}
          />
          <MetricRingRow
            value={checkin.drive}
            label="Drive"
            icon="🎯"
            color={colors.tech.blue}
            avgValue={weekAverage?.drive}
          />
          <MetricRingRow
            value={checkin.mood}
            label="Mood"
            icon="😊"
            color={colors.success}
            avgValue={weekAverage?.mood}
          />
          <MetricRingRow
            value={checkin.motivation}
            label="Motivation"
            icon="🔥"
            color={colors.warning}
            avgValue={weekAverage?.motivation}
          />
        </View>
      </View>

      {/* Sleep block */}
      <View style={styles.sleepCard}>
        <Text style={styles.sectionLabel}>SLEEP</Text>
        <View style={styles.sleepContent}>
          <View style={styles.sleepHours}>
            <Text style={styles.sleepHoursValue}>
              {checkin.sleepHours?.toFixed(1) || '—'}
            </Text>
            <Text style={styles.sleepHoursUnit}>hours</Text>
          </View>
          <View style={styles.sleepDivider} />
          <View style={styles.sleepQuality}>
            <Text style={styles.sleepQualityLabel}>Quality</Text>
            <View style={styles.sleepQualityDots}>
              {[1, 2, 3, 4, 5].map((dot) => (
                <View
                  key={dot}
                  style={[
                    styles.qualityDot,
                    dot <= checkin.sleepQuality && styles.qualityDotFilled,
                  ]}
                />
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* Protocol status */}
      <View style={[
        styles.protocolCard,
        checkin.sessionCompleted && styles.protocolCardDone,
      ]}>
        <View style={styles.protocolDot}>
          <View style={[
            styles.protocolDotInner,
            checkin.sessionCompleted && styles.protocolDotDone,
          ]} />
        </View>
        <Text style={styles.protocolText}>
          Protocol {checkin.sessionCompleted ? 'Completed' : 'Not done'}
        </Text>
      </View>

      {/* Habit logs for this day */}
      {habitLogs.length > 0 && (
        <View style={styles.habitsCard}>
          <Text style={styles.sectionLabel}>HABITS THIS DAY</Text>
          <View style={styles.habitsStats}>
            <View style={styles.habitStat}>
              <Text style={styles.habitStatValue}>{habitsCompleted}</Text>
              <Text style={styles.habitStatLabel}>Done</Text>
            </View>
            <View style={styles.habitStat}>
              <Text style={[styles.habitStatValue, styles.habitStatSkip]}>{habitsSkipped}</Text>
              <Text style={styles.habitStatLabel}>Skipped</Text>
            </View>
          </View>
        </View>
      )}

      {/* Note if present */}
      {checkin.note && (
        <View style={styles.noteCard}>
          <Text style={styles.sectionLabel}>NOTE</Text>
          <Text style={styles.noteText}>{checkin.note}</Text>
        </View>
      )}
    </MotiView>
  );
};

const styles = StyleSheet.create({
  emptyContainer: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  emptySubtext: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  dateText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  historyBadge: {
    backgroundColor: colors.bg.elevated,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  historyBadgeText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.text.secondary,
  },
  metricsCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  sectionLabel: {
    fontFamily: fontFamily.semiBold,
    fontSize: 10,
    color: colors.text.tertiary,
    letterSpacing: 1,
    marginBottom: spacing.md,
  },
  ringsGrid: {
    gap: spacing.md,
  },
  // Ring row styles (Apple Activity-style)
  ringRowMetric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  ringRowRing: {
    // Container for the ring meter
  },
  ringRowInfo: {
    flex: 1,
  },
  ringRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  ringRowIcon: {
    fontSize: 14,
    marginRight: spacing.xs,
  },
  ringRowLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.text.secondary,
  },
  ringRowValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  ringRowValue: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
  },
  ringRowMax: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginLeft: 1,
  },
  ringRowAvg: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.text.tertiary,
    marginLeft: spacing.sm,
  },
  // Ring styles (for alternative layout)
  ringContainer: {
    alignItems: 'center',
    width: 70,
  },
  ringOuter: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: spacing.xs,
  },
  ringBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 28,
    borderWidth: 4,
    borderColor: colors.bg.tertiary,
  },
  ringFill: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 28,
  },
  ringCenter: {
    alignItems: 'center',
  },
  ringIcon: {
    fontSize: 14,
  },
  ringValue: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
  },
  ringLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  // Sleep card
  sleepCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  sleepContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sleepHours: {
    flex: 1,
    alignItems: 'center',
  },
  sleepHoursValue: {
    fontFamily: fontFamily.bold,
    fontSize: 32,
    color: colors.text.primary,
  },
  sleepHoursUnit: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  sleepDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border.subtle,
    marginHorizontal: spacing.md,
  },
  sleepQuality: {
    flex: 1,
    alignItems: 'center',
  },
  sleepQualityLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.tertiary,
    marginBottom: spacing.xs,
  },
  sleepQualityDots: {
    flexDirection: 'row',
    gap: 6,
  },
  qualityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.bg.elevated,
  },
  qualityDotFilled: {
    backgroundColor: colors.tech.blue,
  },
  // Protocol
  protocolCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  protocolCardDone: {
    borderColor: colors.success,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  protocolDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  protocolDotInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.text.tertiary,
  },
  protocolDotDone: {
    backgroundColor: colors.success,
  },
  protocolText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.primary,
  },
  // Habits
  habitsCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  habitsStats: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  habitStat: {
    alignItems: 'center',
  },
  habitStatValue: {
    fontFamily: fontFamily.bold,
    fontSize: 24,
    color: colors.success,
  },
  habitStatSkip: {
    color: colors.text.tertiary,
  },
  habitStatLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  // Note
  noteCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  noteText: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.text.secondary,
    fontStyle: 'italic',
  },
});

export default HistoricalDayView;
