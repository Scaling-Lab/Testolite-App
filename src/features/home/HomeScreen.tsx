// HomeScreen - Clean, usable dashboard with full metrics + habit tracking
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Platform,
  Alert,
} from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from '@react-navigation/native';
import { Screen } from '../../shared/components/Screen';
import { DateStrip } from '../../shared/components/DateStrip';
import { SmileRow, computeSignalScore } from '../../shared/components/SmileRow';
import { HabitTrackerCard } from '../../shared/components/HabitTrackerCard';
import { DailyQuoteCard } from '../../shared/components/DailyQuoteCard';
import { MetricStepper, SleepHoursStepper } from '../../shared/components/MetricStepper';
import { InsightCard, HabitsInsightCard, ProgressInsightCard, WeeklyReviewInsightCard } from '../../shared/components/InsightCard';
import { HistoricalDayView } from '../../shared/components/HistoricalDayView';
import { colors, spacing, radius, fontFamily } from '../../shared/theme/tokens';
import { CheckinService } from '../../services/CheckinService';
import { HabitService, WeeklyHabitProgress } from '../../services/HabitService';
import { HabitLogService } from '../../services/HabitLogService';
import { MilestoneService } from '../../services/MilestoneService';
import { DailyCheckin, Score } from '../../domain/types';
import { format, subDays, isSameDay } from 'date-fns';

interface HomeScreenProps {
  navigation: any;
}

// Convert sleep quality to estimated hours (for display when hours not tracked)
const qualityToHours = (quality: Score): number => {
  const mapping: Record<Score, number> = { 1: 5, 2: 6, 3: 7, 4: 7.5, 5: 8 };
  return mapping[quality];
};

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const checkinService = new CheckinService();
  const habitService = new HabitService();
  const habitLogService = new HabitLogService();
  const milestoneService = new MilestoneService();

  // Date state
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const isToday = isSameDay(selectedDate, new Date());

  // Check-in draft state (for today only)
  const [draftEnergy, setDraftEnergy] = useState<Score>(3);
  const [draftDrive, setDraftDrive] = useState<Score>(3);
  const [draftMood, setDraftMood] = useState<Score>(3);
  const [draftMotivation, setDraftMotivation] = useState<Score>(3);
  const [draftSleepHours, setDraftSleepHours] = useState<number>(7);
  const [draftSleepQuality, setDraftSleepQuality] = useState<Score>(3);
  const [hasCheckinToday, setHasCheckinToday] = useState(false);
  const [todayCheckin, setTodayCheckin] = useState<DailyCheckin | null>(null);

  // Historical check-in data (for viewing past days)
  const [selectedDayCheckin, setSelectedDayCheckin] = useState<DailyCheckin | null>(null);

  // Protocol state
  const [protocolDone, setProtocolDone] = useState(false);
  const [protocolStreak, setProtocolStreak] = useState(0);

  // Habits state
  const [weeklyHabits, setWeeklyHabits] = useState<WeeklyHabitProgress[]>([]);
  const [habitStatuses, setHabitStatuses] = useState<Record<string, 'done' | 'skip'>>({});

  // Smile row signals
  const [smileSignals, setSmileSignals] = useState<{ date: Date; score: number | null }[]>([]);

  // Habit logs for selected day (for HistoricalDayView)
  const [selectedDayHabitLogs, setSelectedDayHabitLogs] = useState<{ id: string; habitId: string; date: string; status: 'done' | 'skip'; createdAt: Date }[]>([]);

  // UI state
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoTapCount, setLogoTapCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      loadAllData();
    }, [])
  );

  // Load data when selected date changes
  React.useEffect(() => {
    loadSelectedDayData();
  }, [selectedDate]);

  const loadAllData = async () => {
    try {
      // Load today's check-in
      const today = await checkinService.getTodayCheckin();
      if (today) {
        setTodayCheckin(today);
        setHasCheckinToday(true);
        setDraftEnergy(today.energy);
        setDraftDrive(today.drive);
        setDraftMood(today.mood);
        setDraftMotivation(today.motivation);
        setDraftSleepQuality(today.sleepQuality);
        setDraftSleepHours(today.sleepHours ?? qualityToHours(today.sleepQuality));
        setProtocolDone(today.sessionCompleted);
      } else {
        setHasCheckinToday(false);
        setTodayCheckin(null);
        // Reset to defaults
        setDraftEnergy(3);
        setDraftDrive(3);
        setDraftMood(3);
        setDraftMotivation(3);
        setDraftSleepQuality(3);
        setDraftSleepHours(7);
        setProtocolDone(false);
      }

      // Load protocol streak
      const streak = await milestoneService.getProtocolStreak();
      setProtocolStreak(streak);

      // Load weekly focus habits with progress
      const weekly = await habitService.getCoreWeeklyProgress();
      setWeeklyHabits(weekly);

      // Load smile signals for last 7 days
      await loadSmileSignals();

      // Load today's habit statuses
      await loadHabitStatuses(format(new Date(), 'yyyy-MM-dd'));
    } catch (error) {
      console.error('Error loading home data:', error);
    }
  };

  const loadSelectedDayData = async () => {
    const dateStr = format(selectedDate, 'yyyy-MM-dd');

    try {
      if (!isToday) {
        // Load historical check-in data
        const checkin = await checkinService.getCheckinByDate(dateStr);
        setSelectedDayCheckin(checkin);
      } else {
        setSelectedDayCheckin(todayCheckin);
      }

      // Load habit statuses for selected date
      await loadHabitStatuses(dateStr);

      // Load habit logs for selected date (for HistoricalDayView)
      const logs = await habitLogService.getLogsForDate(dateStr);
      setSelectedDayHabitLogs(logs);
    } catch (error) {
      console.error('Error loading selected day data:', error);
    }
  };

  const loadSmileSignals = async () => {
    try {
      const signals: { date: Date; score: number | null }[] = [];
      const today = new Date();

      for (let i = 6; i >= 0; i--) {
        const date = subDays(today, i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const checkin = await checkinService.getCheckinByDate(dateStr);

        signals.push({
          date,
          score: checkin ? computeSignalScore(checkin) : null,
        });
      }

      setSmileSignals(signals);
    } catch (error) {
      console.error('Error loading smile signals:', error);
    }
  };

  const loadHabitStatuses = async (dateStr: string) => {
    try {
      const statuses = await habitLogService.getHabitStatusesForDate(dateStr);
      setHabitStatuses(statuses);
    } catch (error) {
      console.error('Error loading habit statuses:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshTrigger(prev => prev + 1);
    setRefreshing(false);
  }, []);

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
  };

  const handleMetricSelect = (
    metric: 'energy' | 'drive' | 'mood' | 'motivation' | 'sleepQuality',
    value: Score
  ) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const setters = {
      energy: setDraftEnergy,
      drive: setDraftDrive,
      mood: setDraftMood,
      motivation: setDraftMotivation,
      sleepQuality: setDraftSleepQuality,
    };

    setters[metric](value);
  };

  const handleSleepHoursChange = (delta: number) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const newValue = Math.max(0, Math.min(12, draftSleepHours + delta));
    setDraftSleepHours(Math.round(newValue * 2) / 2); // Round to 0.5
  };

  const handleSubmitCheckin = async () => {
    setSaving(true);
    try {
      await checkinService.submitCheckin({
        energy: draftEnergy,
        drive: draftDrive,
        mood: draftMood,
        motivation: draftMotivation,
        sleepQuality: draftSleepQuality,
        sleepHours: draftSleepHours,
        sessionCompleted: protocolDone,
      });

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setHasCheckinToday(true);
      setRefreshTrigger(prev => prev + 1);

      // Reload data
      await loadAllData();
      await milestoneService.checkAndRecordMilestones();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save check-in');
    } finally {
      setSaving(false);
    }
  };

  const handleProtocolToggle = async () => {
    const newValue = !protocolDone;
    setProtocolDone(newValue);

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    if (hasCheckinToday) {
      try {
        await checkinService.submitCheckin({
          energy: draftEnergy,
          drive: draftDrive,
          mood: draftMood,
          motivation: draftMotivation,
          sleepQuality: draftSleepQuality,
          sleepHours: draftSleepHours,
          sessionCompleted: newValue,
        });
        setRefreshTrigger(prev => prev + 1);
        const streak = await milestoneService.getProtocolStreak();
        setProtocolStreak(streak);
      } catch (error) {
        console.error('Error updating protocol status:', error);
      }
    }
  };

  const handleMarkHabitDone = async (habitId: string) => {
    try {
      const result = await habitLogService.toggleHabitDone(habitId);

      // Update local state
      setHabitStatuses(prev => {
        const updated = { ...prev };
        if (result.isDone) {
          updated[habitId] = 'done';
        } else {
          delete updated[habitId];
        }
        return updated;
      });

      // Refresh weekly progress
      const weekly = await habitService.getCoreWeeklyProgress();
      setWeeklyHabits(weekly);
    } catch (error) {
      console.error('Error marking habit done:', error);
    }
  };

  const handleSkipHabit = async (habitId: string) => {
    try {
      await habitLogService.skipHabit(habitId);

      // Update local state
      setHabitStatuses(prev => ({
        ...prev,
        [habitId]: 'skip',
      }));
    } catch (error) {
      console.error('Error skipping habit:', error);
    }
  };

  const handleLogoTap = () => {
    const newCount = logoTapCount + 1;
    setLogoTapCount(newCount);

    if (newCount >= 7) {
      setLogoTapCount(0);
      navigation.navigate('DevTools');
    }

    setTimeout(() => setLogoTapCount(0), 2000);
  };

  const handleLogoLongPress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    navigation.navigate('DevTools');
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const hasDraftChanges =
    hasCheckinToday &&
    todayCheckin &&
    (draftEnergy !== todayCheckin.energy ||
      draftDrive !== todayCheckin.drive ||
      draftMood !== todayCheckin.mood ||
      draftMotivation !== todayCheckin.motivation ||
      draftSleepQuality !== todayCheckin.sleepQuality ||
      draftSleepHours !== (todayCheckin.sleepHours ?? qualityToHours(todayCheckin.sleepQuality)));

  // Prepare habit data for tracker
  const habitProgressData = weeklyHabits.map(habit => ({
    habitId: habit.habitId,
    template: habit.template,
    weeklyProgress: habit.completions,
    weeklyTarget: habit.target,
    isDoneToday: habitStatuses[habit.habitId] === 'done',
    isSkippedToday: habitStatuses[habit.habitId] === 'skip',
  }));

  // Compute insights for cards
  const todayHabitsDone = Object.values(habitStatuses).filter(s => s === 'done').length;
  const todayHabitsTotal = weeklyHabits.length;
  const weeklyHabitsDone = weeklyHabits.reduce((sum, h) => sum + h.completions, 0);
  const weeklyHabitsTarget = weeklyHabits.reduce((sum, h) => sum + h.target, 0);

  // Compute energy sparkline from smile signals
  const energySparkline = smileSignals
    .filter(s => s.score !== null)
    .map(s => s.score as number);

  // Get insight strings
  const getEnergyTrend = () => {
    if (energySparkline.length < 2) return 'Not enough data yet';
    const recent = energySparkline.slice(-3);
    const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    if (avg >= 4) return 'Energy trending high';
    if (avg <= 2) return 'Energy needs attention';
    return 'Energy stable';
  };

  const getSleepInsight = () => {
    if (!todayCheckin) return 'Log sleep to see insights';
    const hours = todayCheckin.sleepHours || 7;
    if (hours >= 7.5) return `${hours.toFixed(1)}h sleep - optimal`;
    if (hours >= 6) return `${hours.toFixed(1)}h sleep - adequate`;
    return `${hours.toFixed(1)}h sleep - needs more`;
  };

  return (
    <Screen>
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
        <View style={styles.header}>
          <Pressable
            onPress={handleLogoTap}
            onLongPress={handleLogoLongPress}
            delayLongPress={500}
          >
            <Text style={styles.logo}>TESTOLITE</Text>
          </Pressable>
          <Pressable
            style={styles.profileButton}
            onPress={() => navigation.navigate('Profile')}
          >
            <Text style={styles.profileIcon}>👤</Text>
          </Pressable>
        </View>

        {/* Daily Signal Card */}
        <View style={styles.quoteCardContainer}>
          <DailyQuoteCard greeting={getGreeting()} />
        </View>

        {/* Date Strip */}
        <MotiView
          from={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: 'timing', duration: 300 }}
          style={styles.dateStripContainer}
        >
          <DateStrip
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            daysToShow={7}
            refreshTrigger={refreshTrigger}
          />
        </MotiView>

        {/* Smile Row Signal */}
        {smileSignals.length > 0 && (
          <MotiView
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 300 }}
          >
            <SmileRow
              signals={smileSignals}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
            />
          </MotiView>
        )}

        {/* Dot legend */}
        <View style={styles.dotLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.tech.blue }]} />
            <Text style={styles.legendText}>Check-in</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
            <Text style={styles.legendText}>Protocol</Text>
          </View>
        </View>

        {/* Check-in Section */}
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 100 }}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {isToday ? 'Daily Check-in' : format(selectedDate, 'MMM d') + ' Check-in'}
            </Text>
            {isToday && hasCheckinToday && (
              <View style={styles.checkedBadge}>
                <Text style={styles.checkedBadgeText}>Done</Text>
              </View>
            )}
            {!isToday && selectedDayCheckin && (
              <View style={styles.historyBadge}>
                <Text style={styles.historyBadgeText}>Historical</Text>
              </View>
            )}
          </View>

          {/* Historical view (read-only) with visualizations */}
          {!isToday && (
            <HistoricalDayView
              checkin={selectedDayCheckin}
              habitLogs={selectedDayHabitLogs}
            />
          )}

          {/* Today's editable check-in */}
          {isToday && (
            <>
              {/* Sleep Section - Compteur Stepper */}
              <SleepHoursStepper
                hours={draftSleepHours}
                quality={draftSleepQuality}
                onHoursChange={setDraftSleepHours}
                onQualityChange={(v) => handleMetricSelect('sleepQuality', v)}
              />

              {/* Core Metrics - Compteur Steppers */}
              <MetricStepper
                label="Energy"
                icon="⚡"
                value={draftEnergy}
                onChange={(v) => handleMetricSelect('energy', v as Score)}
                accentColor={colors.accent.primary}
              />
              <MetricStepper
                label="Drive"
                icon="🎯"
                value={draftDrive}
                onChange={(v) => handleMetricSelect('drive', v as Score)}
                accentColor={colors.tech.blue}
              />
              <MetricStepper
                label="Mood"
                icon="😊"
                value={draftMood}
                onChange={(v) => handleMetricSelect('mood', v as Score)}
                accentColor={colors.success}
              />
              <MetricStepper
                label="Motivation"
                icon="🔥"
                value={draftMotivation}
                onChange={(v) => handleMetricSelect('motivation', v as Score)}
                accentColor={colors.warning}
              />

              {/* Protocol Toggle */}
              <Pressable
                style={[styles.protocolCard, protocolDone && styles.protocolCardDone]}
                onPress={handleProtocolToggle}
              >
                <View style={styles.protocolLeft}>
                  <Text style={styles.protocolIcon}>{protocolDone ? '✓' : '○'}</Text>
                  <View>
                    <Text style={styles.protocolTitle}>Protocol Complete</Text>
                    <Text style={styles.protocolSubtitle}>
                      {protocolStreak > 0 ? `${protocolStreak} day streak` : 'Start your streak'}
                    </Text>
                  </View>
                </View>
                {!protocolDone && (
                  <Pressable
                    style={styles.timerButton}
                    onPress={() => navigation.navigate('Timer')}
                  >
                    <Text style={styles.timerButtonText}>Start</Text>
                  </Pressable>
                )}
              </Pressable>

              {/* Submit Button */}
              <Pressable
                style={[
                  styles.submitButton,
                  hasCheckinToday && !hasDraftChanges && styles.submitButtonDone,
                ]}
                onPress={handleSubmitCheckin}
                disabled={saving || (hasCheckinToday && !hasDraftChanges)}
              >
                <Text style={styles.submitButtonText}>
                  {saving
                    ? 'Saving...'
                    : hasCheckinToday
                    ? hasDraftChanges
                      ? 'Update'
                      : 'Saved ✓'
                    : 'Save Check-in'}
                </Text>
              </Pressable>
            </>
          )}
        </MotiView>

        {/* Habit Tracker Section */}
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 150 }}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Weekly Focus</Text>
            <Pressable onPress={() => navigation.navigate('Habits')}>
              <Text style={styles.seeAllLink}>See all →</Text>
            </Pressable>
          </View>
          <HabitTrackerCard
            habits={habitProgressData}
            isToday={isToday}
            onMarkDone={handleMarkHabitDone}
            onSkip={handleSkipHabit}
          />
        </MotiView>

        {/* Explore Section - Insight Cards */}
        <View style={styles.navSection}>
          <Text style={styles.sectionTitle}>Explore</Text>

          <ProgressInsightCard
            energyTrend={getEnergyTrend()}
            sleepInsight={getSleepInsight()}
            sparklineData={energySparkline}
            onPress={() => navigation.navigate('Progress')}
            delay={0}
          />

          <WeeklyReviewInsightCard
            topStrength="Consistency"
            topRisk="Sleep timing"
            hasNew={true}
            onPress={() => navigation.navigate('WeeklyReview')}
            delay={50}
          />

          <HabitsInsightCard
            todayDone={todayHabitsDone}
            todayTotal={todayHabitsTotal}
            weeklyProgress={weeklyHabitsDone}
            weeklyTarget={weeklyHabitsTarget}
            onPress={() => navigation.navigate('Habits')}
            delay={100}
          />
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  logo: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.accent.primary,
    letterSpacing: 3,
  },
  profileButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  profileIcon: {
    fontSize: 18,
  },
  quoteCardContainer: {
    marginBottom: spacing.md,
  },
  dateStripContainer: {
    marginHorizontal: -spacing.md,
    marginBottom: spacing.xs,
  },
  dotLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    color: colors.text.primary,
  },
  seeAllLink: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.accent.primary,
  },
  checkedBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  checkedBadgeText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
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
  // Protocol card
  protocolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  protocolCardDone: {
    borderColor: colors.success,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  protocolLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  protocolIcon: {
    fontSize: 24,
    color: colors.success,
  },
  protocolTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  protocolSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.text.tertiary,
  },
  timerButton: {
    backgroundColor: colors.accent.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  timerButtonText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text.primary,
  },
  submitButton: {
    backgroundColor: colors.accent.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  submitButtonDone: {
    backgroundColor: colors.bg.elevated,
  },
  submitButtonText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  navSection: {
    marginTop: spacing.lg,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});
