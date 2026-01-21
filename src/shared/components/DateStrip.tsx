// DateStrip - 7-day calendar strip with check-in and protocol dots
import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';
import { format, subDays, isSameDay } from 'date-fns';
import { getMultipleDaysStatus } from '../../data/sqlite-database';

interface DayStatusData {
  hasCheckin: boolean;
  hasProtocol: boolean;
}

interface DateStripProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  daysToShow?: number;
  refreshTrigger?: number; // Increment to refresh status
}

export const DateStrip: React.FC<DateStripProps> = ({
  selectedDate,
  onSelectDate,
  daysToShow = 7,
  refreshTrigger = 0,
}) => {
  const scrollRef = useRef<ScrollView>(null);
  const today = new Date();
  const [dayStatuses, setDayStatuses] = useState<Record<string, DayStatusData>>({});

  // Generate dates array (last N days including today)
  const dates = Array.from({ length: daysToShow }, (_, i) =>
    subDays(today, daysToShow - 1 - i)
  );

  // Load day statuses from database
  useEffect(() => {
    const loadStatuses = async () => {
      try {
        const dateStrings = dates.map(d => format(d, 'yyyy-MM-dd'));
        const statuses = await getMultipleDaysStatus(dateStrings);
        setDayStatuses(statuses);
      } catch (error) {
        console.error('Error loading day statuses:', error);
      }
    };
    loadStatuses();
  }, [refreshTrigger]);

  const handleSelectDate = (date: Date) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onSelectDate(date);
  };

  useEffect(() => {
    // Scroll to end (today) on mount
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: false });
    }, 100);
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      snapToInterval={56}
      decelerationRate="fast"
    >
      {dates.map((date, index) => {
        const dateStr = format(date, 'yyyy-MM-dd');
        const isSelected = isSameDay(date, selectedDate);
        const isToday = isSameDay(date, today);
        const status = dayStatuses[dateStr] || { hasCheckin: false, hasProtocol: false };

        return (
          <MotiView
            key={dateStr}
            from={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'timing', duration: 200, delay: index * 25 }}
          >
            <Pressable
              onPress={() => handleSelectDate(date)}
              style={[
                styles.dateCard,
                isSelected && styles.dateCardSelected,
                !status.hasCheckin && !isToday && styles.dateCardNoData,
              ]}
            >
              {/* Weekday */}
              <Text style={[
                styles.dayName,
                isSelected && styles.textSelected,
              ]}>
                {format(date, 'EEE').toUpperCase()}
              </Text>

              {/* Date number */}
              <Text style={[
                styles.dayNumber,
                isSelected && styles.textSelected,
              ]}>
                {format(date, 'd')}
              </Text>

              {/* Status dots row */}
              <View style={styles.dotsRow}>
                {/* Check-in dot */}
                <View style={[
                  styles.statusDot,
                  status.hasCheckin ? styles.dotCheckin : styles.dotEmpty,
                  isSelected && status.hasCheckin && styles.dotSelectedActive,
                ]} />

                {/* Protocol dot */}
                <View style={[
                  styles.statusDot,
                  status.hasProtocol ? styles.dotProtocol : styles.dotEmpty,
                  isSelected && status.hasProtocol && styles.dotSelectedActive,
                ]} />
              </View>

              {/* Today indicator (ring around card) */}
              {isToday && !isSelected && (
                <View style={styles.todayRing} />
              )}
            </Pressable>
          </MotiView>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  dateCard: {
    width: 52,
    height: 76,
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    position: 'relative',
  },
  dateCardSelected: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
  },
  dateCardNoData: {
    opacity: 0.5,
  },
  dayName: {
    fontFamily: fontFamily.semiBold,
    fontSize: 10,
    color: colors.text.tertiary,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  dayNumber: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
    marginBottom: 4,
  },
  textSelected: {
    color: colors.text.primary,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotEmpty: {
    backgroundColor: colors.bg.elevated,
  },
  dotCheckin: {
    backgroundColor: colors.tech.blue, // Cyan for check-in
  },
  dotProtocol: {
    backgroundColor: colors.success, // Green for protocol done
  },
  dotSelectedActive: {
    backgroundColor: colors.text.primary, // White when on red background
  },
  todayRing: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: radius.lg + 2,
    borderWidth: 2,
    borderColor: colors.accent.primary,
  },
});
