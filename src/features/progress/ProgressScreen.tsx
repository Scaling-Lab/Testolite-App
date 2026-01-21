import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { MotiView } from 'moti';
import { Screen } from '../../shared/components/Screen';
import { Card } from '../../shared/components/Card';
import { LineMiniChart, CompletionBarChart } from '../../shared/components/LineMiniChart';
import { colors, spacing, typography, radius, fontFamily } from '../../shared/theme/tokens';
import { CheckinService } from '../../services/CheckinService';
import { MilestoneService } from '../../services/MilestoneService';
import { DailyCheckin } from '../../domain/types';
import { formatDate } from '../../domain/validation';
import {
  getWeekStart,
  shiftWeek,
  getWeekDateStrings,
  formatWeekRange,
  isCurrentWeek,
  getWeekDates,
} from '../../shared/utils/weekUtils';

type TimeRange = 'WEEKLY' | '7D' | '30D';

interface ChartDataPoint {
  value: number;
  label?: string;
  date?: string;
  protocolDone?: boolean;
}

interface ProtocolData {
  completed: boolean;
  date: string;
}

export const ProgressScreen: React.FC = () => {
  const [timeRange, setTimeRange] = useState<TimeRange>('WEEKLY');
  const [weekOffset, setWeekOffset] = useState(0); // 0 = this week, -1 = last week, etc.
  const [checkins, setCheckins] = useState<DailyCheckin[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [streak, setStreak] = useState(0);

  const checkinService = new CheckinService();
  const milestoneService = new MilestoneService();

  // Calculate current week start based on offset
  const currentWeekStart = useMemo(() => {
    const today = new Date();
    const thisWeekStart = getWeekStart(today);
    return shiftWeek(thisWeekStart, weekOffset);
  }, [weekOffset]);

  // Check if we can navigate forward (not into future)
  const canGoForward = useMemo(() => {
    return weekOffset < 0;
  }, [weekOffset]);

  useEffect(() => {
    loadData();
  }, [timeRange, weekOffset]);

  const loadData = async () => {
    try {
      let data: DailyCheckin[];

      if (timeRange === 'WEEKLY') {
        const { startStr, endStr } = getWeekDateStrings(currentWeekStart);
        data = await checkinService.getCheckinsBetweenDates(startStr, endStr);
      } else {
        const days = timeRange === '7D' ? 7 : 30;
        data = await checkinService.getRecentCheckins(days);
      }

      setCheckins(data);

      const currentStreak = await milestoneService.getProtocolStreak();
      setStreak(currentStreak);
    } catch (error) {
      console.error('Error loading progress data:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [timeRange, weekOffset]);

  // Navigate weeks
  const handlePreviousWeek = () => {
    setWeekOffset(prev => prev - 1);
  };

  const handleNextWeek = () => {
    if (canGoForward) {
      setWeekOffset(prev => prev + 1);
    }
  };

  // Transform checkin data to chart format
  // For WEEKLY mode, fill in all 7 days even if no data
  const getWeeklyChartData = (accessor: (c: DailyCheckin) => number): ChartDataPoint[] => {
    const weekDates = getWeekDates(currentWeekStart);
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return weekDates.map((date, index) => {
      const dateStr = formatDate(date);
      const checkin = checkins.find(c => c.date === dateStr);

      return {
        value: checkin ? accessor(checkin) : 0, // 0 for missing days
        label: dayNames[index],
        date: dateStr,
        protocolDone: checkin?.sessionCompleted ?? false,
        hasData: !!checkin,
      };
    });
  };

  const getRollingChartData = (accessor: (c: DailyCheckin) => number): ChartDataPoint[] => {
    return checkins.map(c => ({
      value: accessor(c),
      label: c.date.slice(-5), // MM-DD
      date: c.date,
      protocolDone: c.sessionCompleted,
    })).reverse();
  };

  const getEnergyData = (): ChartDataPoint[] => {
    if (timeRange === 'WEEKLY') {
      return getWeeklyChartData(c => c.energy);
    }
    return getRollingChartData(c => c.energy);
  };

  const getDriveData = (): ChartDataPoint[] => {
    if (timeRange === 'WEEKLY') {
      return getWeeklyChartData(c => c.drive);
    }
    return getRollingChartData(c => c.drive);
  };

  const getSleepQualityData = (): ChartDataPoint[] => {
    if (timeRange === 'WEEKLY') {
      return getWeeklyChartData(c => c.sleepQuality);
    }
    return getRollingChartData(c => c.sleepQuality);
  };

  const getSleepHoursData = (): ChartDataPoint[] => {
    const accessor = (c: DailyCheckin) =>
      c.sleepHours ?? (c.sleepQuality === 5 ? 8 : c.sleepQuality === 4 ? 7.5 : c.sleepQuality === 3 ? 7 : c.sleepQuality === 2 ? 6 : 5.5);

    if (timeRange === 'WEEKLY') {
      return getWeeklyChartData(accessor);
    }
    return getRollingChartData(accessor);
  };

  const getMoodData = (): ChartDataPoint[] => {
    if (timeRange === 'WEEKLY') {
      return getWeeklyChartData(c => c.mood);
    }
    return getRollingChartData(c => c.mood);
  };

  const getProtocolData = (): ProtocolData[] => {
    if (timeRange === 'WEEKLY') {
      const weekDates = getWeekDates(currentWeekStart);
      return weekDates.map(date => {
        const dateStr = formatDate(date);
        const checkin = checkins.find(c => c.date === dateStr);
        return {
          completed: checkin?.sessionCompleted ?? false,
          date: dateStr,
        };
      });
    }
    return checkins.map(c => ({
      completed: c.sessionCompleted,
      date: c.date,
    })).reverse();
  };

  // Generate insights
  const getEnergyInsight = (): string => {
    if (checkins.length < 3) return '';
    const recent = checkins.slice(0, 3);
    const avgRecent = recent.reduce((s, c) => s + c.energy, 0) / recent.length;
    const avgAll = stats.avgEnergy;
    if (avgRecent > avgAll + 0.5) return 'Energy trending up compared to your average.';
    if (avgRecent < avgAll - 0.5) return 'Energy has been lower recently. Check sleep and hydration.';
    return 'Energy levels are stable.';
  };

  const getDriveInsight = (): string => {
    if (checkins.length < 3) return '';
    const recent = checkins.slice(0, 3);
    const protocolDays = recent.filter(c => c.sessionCompleted).length;
    if (protocolDays >= 2 && stats.avgDrive >= 3.5) return 'Protocol consistency is boosting your drive.';
    if (stats.avgDrive < 3) return 'Drive is below average. Morning movement may help.';
    return 'Drive levels are steady.';
  };

  const getSleepInsight = (): string => {
    if (checkins.length < 3) return '';
    const avgHours = checkins.reduce((s, c) => s + (c.sleepHours ?? 7), 0) / checkins.length;
    if (avgHours < 6.5) return 'Sleep duration is low. Aim for 7-8 hours.';
    if (stats.avgSleep >= 4) return 'Sleep quality is strong. This supports energy and drive.';
    if (stats.avgSleep < 3) return 'Sleep quality needs attention. Consider wind-down routine.';
    return 'Sleep patterns are consistent.';
  };

  // Calculate summary stats
  const getSummaryStats = () => {
    if (checkins.length === 0) {
      return {
        avgEnergy: 0,
        avgDrive: 0,
        avgSleep: 0,
        avgMood: 0,
        completionRate: 0,
        totalSessions: 0,
        protocolDaysCount: 0,
      };
    }

    const avgEnergy = checkins.reduce((sum, c) => sum + c.energy, 0) / checkins.length;
    const avgDrive = checkins.reduce((sum, c) => sum + c.drive, 0) / checkins.length;
    const avgSleep = checkins.reduce((sum, c) => sum + c.sleepQuality, 0) / checkins.length;
    const avgMood = checkins.reduce((sum, c) => sum + c.mood, 0) / checkins.length;
    const totalSessions = checkins.filter(c => c.sessionCompleted).length;

    // For weekly mode, completion rate is based on 7 days
    // For rolling modes, it's based on checkins count
    let completionRate: number;
    if (timeRange === 'WEEKLY') {
      completionRate = (totalSessions / 7) * 100;
    } else {
      completionRate = checkins.length > 0 ? (totalSessions / checkins.length) * 100 : 0;
    }

    return {
      avgEnergy,
      avgDrive,
      avgSleep,
      avgMood,
      completionRate,
      totalSessions,
      protocolDaysCount: totalSessions,
    };
  };

  const stats = getSummaryStats();

  // Determine chart range prop for LineMiniChart
  const chartRange = timeRange === 'WEEKLY' ? '7D' : timeRange;

  return (
    <Screen edges={['bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent.primary}
          />
        }
      >
        {/* Header */}
        <MotiView
          from={{ opacity: 0, translateY: -10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300 }}
        >
          <Text style={styles.title}>PROGRESS</Text>
          <Text style={styles.subtitle}>
            Track your performance trends
          </Text>
        </MotiView>

        {/* 3-Way Range Toggle */}
        <View style={styles.rangeToggleContainer}>
          <Pressable
            style={[styles.rangeToggle, timeRange === 'WEEKLY' && styles.rangeToggleActive]}
            onPress={() => {
              setTimeRange('WEEKLY');
              setWeekOffset(0);
            }}
          >
            <Text style={[styles.rangeToggleText, timeRange === 'WEEKLY' && styles.rangeToggleTextActive]}>
              Weekly
            </Text>
          </Pressable>
          <Pressable
            style={[styles.rangeToggle, timeRange === '7D' && styles.rangeToggleActive]}
            onPress={() => setTimeRange('7D')}
          >
            <Text style={[styles.rangeToggleText, timeRange === '7D' && styles.rangeToggleTextActive]}>
              7 Days
            </Text>
          </Pressable>
          <Pressable
            style={[styles.rangeToggle, timeRange === '30D' && styles.rangeToggleActive]}
            onPress={() => setTimeRange('30D')}
          >
            <Text style={[styles.rangeToggleText, timeRange === '30D' && styles.rangeToggleTextActive]}>
              30 Days
            </Text>
          </Pressable>
        </View>

        {/* Week Navigator (only shown in WEEKLY mode) */}
        {timeRange === 'WEEKLY' && (
          <View style={styles.weekNavigator}>
            <Pressable
              style={styles.weekNavButton}
              onPress={handlePreviousWeek}
            >
              <Text style={styles.weekNavArrow}>{'<'}</Text>
            </Pressable>
            <View style={styles.weekLabelContainer}>
              <Text style={styles.weekLabel}>
                {formatWeekRange(currentWeekStart)}
              </Text>
              {isCurrentWeek(currentWeekStart) && (
                <View style={styles.currentWeekBadge}>
                  <Text style={styles.currentWeekBadgeText}>This Week</Text>
                </View>
              )}
            </View>
            <Pressable
              style={[styles.weekNavButton, !canGoForward && styles.weekNavButtonDisabled]}
              onPress={handleNextWeek}
              disabled={!canGoForward}
            >
              <Text style={[styles.weekNavArrow, !canGoForward && styles.weekNavArrowDisabled]}>{'>'}</Text>
            </Pressable>
          </View>
        )}

        {/* Summary Stats Card */}
        <Card delay={50}>
          <Text style={styles.cardTitle}>OVERVIEW</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.avgEnergy.toFixed(1)}</Text>
              <Text style={styles.statLabel}>Avg Energy</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.avgDrive.toFixed(1)}</Text>
              <Text style={styles.statLabel}>Avg Drive</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.avgSleep.toFixed(1)}</Text>
              <Text style={styles.statLabel}>Avg Sleep</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: colors.success }]}>
                {Math.round(stats.completionRate)}%
              </Text>
              <Text style={styles.statLabel}>Protocol Rate</Text>
            </View>
          </View>

          {/* Streak or Weekly Protocol Count */}
          {timeRange === 'WEEKLY' ? (
            <View style={styles.streakBanner}>
              <Text style={styles.streakText}>
                {stats.protocolDaysCount}/7 protocol days this week
              </Text>
            </View>
          ) : streak > 0 ? (
            <View style={styles.streakBanner}>
              <Text style={styles.streakText}>
                {streak} day protocol streak
              </Text>
            </View>
          ) : null}
        </Card>

        {/* Empty State for Weekly Mode */}
        {timeRange === 'WEEKLY' && checkins.length === 0 && (
          <Card delay={100}>
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyTitle}>No Check-ins This Week</Text>
              <Text style={styles.emptyText}>
                {isCurrentWeek(currentWeekStart)
                  ? "Log today's check-in to start tracking this week."
                  : 'No data was logged during this week.'}
              </Text>
            </View>
          </Card>
        )}

        {/* Only show charts if we have data (or in rolling modes) */}
        {(checkins.length > 0 || timeRange !== 'WEEKLY') && (
          <>
            {/* Energy Chart */}
            <MotiView
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 300, delay: 100 }}
            >
              <LineMiniChart
                data={getEnergyData()}
                title="ENERGY LEVEL"
                color={colors.accent.primary}
                height={140}
                showAverage={true}
                showDots={timeRange !== '30D'}
                range={chartRange}
                insight={getEnergyInsight()}
                weeklyMode={timeRange === 'WEEKLY'}
              />
            </MotiView>

            {/* Drive Chart */}
            <MotiView
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 300, delay: 150 }}
            >
              <LineMiniChart
                data={getDriveData()}
                title="DRIVE & MOTIVATION"
                color="#F59E0B"
                height={140}
                showAverage={true}
                showDots={timeRange !== '30D'}
                range={chartRange}
                insight={getDriveInsight()}
                weeklyMode={timeRange === 'WEEKLY'}
              />
            </MotiView>

            {/* Sleep Hours Chart */}
            <MotiView
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 300, delay: 200 }}
            >
              <LineMiniChart
                data={getSleepHoursData()}
                title="SLEEP DURATION"
                color="#8B5CF6"
                height={140}
                showAverage={true}
                showDots={timeRange !== '30D'}
                range={chartRange}
                unit="h"
                insight={getSleepInsight()}
                weeklyMode={timeRange === 'WEEKLY'}
              />
            </MotiView>

            {/* Sleep Quality Chart */}
            <MotiView
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 300, delay: 225 }}
            >
              <LineMiniChart
                data={getSleepQualityData()}
                title="SLEEP QUALITY"
                color="#A78BFA"
                height={140}
                showAverage={true}
                showDots={timeRange !== '30D'}
                range={chartRange}
                weeklyMode={timeRange === 'WEEKLY'}
              />
            </MotiView>

            {/* Mood Chart */}
            <MotiView
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 300, delay: 250 }}
            >
              <LineMiniChart
                data={getMoodData()}
                title="MOOD"
                color={colors.tech.blue}
                height={140}
                showAverage={true}
                showDots={timeRange !== '30D'}
                range={chartRange}
                weeklyMode={timeRange === 'WEEKLY'}
              />
            </MotiView>

            {/* Protocol Completion Chart */}
            <MotiView
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 300, delay: 275 }}
            >
              <CompletionBarChart
                data={getProtocolData()}
                title="PROTOCOL COMPLETIONS"
                height={100}
                weeklyMode={timeRange === 'WEEKLY'}
              />
            </MotiView>
          </>
        )}

        {/* Insights Card */}
        {checkins.length >= 3 && (
          <Card delay={300}>
            <Text style={styles.cardTitle}>INSIGHTS</Text>
            <View style={styles.insightsList}>
              {stats.avgSleep < 3 && (
                <View style={styles.insightItem}>
                  <View style={[styles.insightDot, { backgroundColor: '#8B5CF6' }]} />
                  <Text style={styles.insightText}>
                    Sleep quality is below average. Consider an earlier bedtime.
                  </Text>
                </View>
              )}
              {stats.avgEnergy >= 4 && (
                <View style={styles.insightItem}>
                  <View style={[styles.insightDot, { backgroundColor: colors.success }]} />
                  <Text style={styles.insightText}>
                    Energy levels are strong. You're in peak performance mode.
                  </Text>
                </View>
              )}
              {stats.completionRate >= 80 && (
                <View style={styles.insightItem}>
                  <View style={[styles.insightDot, { backgroundColor: colors.success }]} />
                  <Text style={styles.insightText}>
                    Excellent protocol consistency! Keep it up.
                  </Text>
                </View>
              )}
              {stats.completionRate < 50 && stats.completionRate > 0 && (
                <View style={styles.insightItem}>
                  <View style={[styles.insightDot, { backgroundColor: colors.accent.primary }]} />
                  <Text style={styles.insightText}>
                    Protocol completion is low. Try setting a consistent time.
                  </Text>
                </View>
              )}
              {stats.avgDrive < 3 && stats.avgSleep < 3 && (
                <View style={styles.insightItem}>
                  <View style={[styles.insightDot, { backgroundColor: '#F59E0B' }]} />
                  <Text style={styles.insightText}>
                    Low drive may be linked to sleep quality. Prioritize rest.
                  </Text>
                </View>
              )}
              {checkins.length < 7 && timeRange !== 'WEEKLY' && (
                <View style={styles.insightItem}>
                  <View style={[styles.insightDot, { backgroundColor: colors.text.tertiary }]} />
                  <Text style={styles.insightText}>
                    More data needed for detailed insights. Keep checking in!
                  </Text>
                </View>
              )}
            </View>
          </Card>
        )}

        {/* Empty State for Rolling Modes */}
        {checkins.length === 0 && timeRange !== 'WEEKLY' && (
          <Card delay={100}>
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No Data Yet</Text>
              <Text style={styles.emptyText}>
                Complete your daily check-ins to see your progress trends here.
              </Text>
            </View>
          </Card>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 26,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  rangeToggleContainer: {
    flexDirection: 'row',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.xs,
    marginBottom: spacing.md,
  },
  rangeToggle: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  rangeToggleActive: {
    backgroundColor: colors.accent.primary,
  },
  rangeToggleText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 13,
    color: colors.text.tertiary,
  },
  rangeToggleTextActive: {
    color: colors.text.primary,
  },
  // Week Navigator
  weekNavigator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.sm,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  weekNavButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.bg.elevated,
  },
  weekNavButtonDisabled: {
    backgroundColor: colors.bg.tertiary,
  },
  weekNavArrow: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
  },
  weekNavArrowDisabled: {
    color: colors.text.disabled,
  },
  weekLabelContainer: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  weekLabel: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  currentWeekBadge: {
    backgroundColor: colors.accent.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  currentWeekBadgeText: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    color: colors.text.primary,
  },
  cardTitle: {
    ...typography.label,
    color: colors.text.tertiary,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.bg.tertiary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: fontFamily.bold,
    fontSize: 24,
    color: colors.text.primary,
    marginBottom: 4,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  streakBanner: {
    marginTop: spacing.md,
    backgroundColor: colors.bg.tertiary,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.accent.primary,
  },
  streakText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.accent.primary,
  },
  insightsList: {
    gap: spacing.sm,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  insightDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
  insightText: {
    ...typography.small,
    color: colors.text.secondary,
    flex: 1,
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});
