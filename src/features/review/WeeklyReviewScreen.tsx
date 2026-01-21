import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import { MotiView } from 'moti';
import { Screen } from '../../shared/components/Screen';
import { Card } from '../../shared/components/Card';
import { colors, spacing, radius, fontFamily, typography } from '../../shared/theme/tokens';
import { CheckinService } from '../../services/CheckinService';
import { MilestoneService } from '../../services/MilestoneService';
import { buildWeeklyReview, ReviewModel } from '../../domain/reviewUtils';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

interface WeeklyReviewScreenProps {
  navigation: any;
}

type ReviewPeriod = 'weekly' | 'monthly';

export const WeeklyReviewScreen: React.FC<WeeklyReviewScreenProps> = ({ navigation }) => {
  const [period, setPeriod] = useState<ReviewPeriod>('weekly');
  const [reviewData, setReviewData] = useState<ReviewModel | null>(null);
  const [periodLabel, setPeriodLabel] = useState('');
  const [loading, setLoading] = useState(true);

  const checkinService = new CheckinService();
  const milestoneService = new MilestoneService();

  useEffect(() => {
    loadReviewData();
  }, [period]);

  const loadReviewData = async () => {
    setLoading(true);
    try {
      const now = new Date();
      let periodStart: Date;
      let periodEnd: Date;
      let label: string;
      let totalDays: number;

      if (period === 'weekly') {
        periodStart = startOfWeek(now, { weekStartsOn: 1 });
        periodEnd = endOfWeek(now, { weekStartsOn: 1 });
        label = 'This Week';
        totalDays = 7;
      } else {
        periodStart = startOfMonth(now);
        periodEnd = endOfMonth(now);
        label = format(now, 'MMMM yyyy');
        totalDays = Math.ceil((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      }

      setPeriodLabel(label);

      const checkins = await checkinService.getRecentCheckins(totalDays);

      if (checkins.length === 0) {
        setReviewData(null);
        setLoading(false);
        return;
      }

      const review = buildWeeklyReview(checkins, label, totalDays);
      setReviewData(review);
    } catch (error) {
      console.error('Error loading review data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetRule = (task: { title: string; reason: string }) => {
    Alert.alert(
      'Set Rule',
      `Add "${task.title}" as a weekly commitment?\n\n${task.reason}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Set Rule',
          onPress: async () => {
            await milestoneService.savePreference(`commitment_${Date.now()}`, task.title);
            Alert.alert('Rule Set', 'Your commitment has been saved.');
          }
        },
      ]
    );
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'stable'): string => {
    switch (trend) {
      case 'up': return '↑';
      case 'down': return '↓';
      default: return '→';
    }
  };

  const getTrendColor = (trend: 'up' | 'down' | 'stable'): string => {
    switch (trend) {
      case 'up': return colors.success;
      case 'down': return colors.error;
      default: return colors.text.tertiary;
    }
  };

  const getDifficultyColor = (difficulty: 'easy' | 'medium' | 'hard'): string => {
    switch (difficulty) {
      case 'easy': return colors.success;
      case 'medium': return colors.warning;
      case 'hard': return colors.error;
    }
  };

  if (loading) {
    return (
      <Screen edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Analyzing your data...</Text>
        </View>
      </Screen>
    );
  }

  if (!reviewData) {
    return (
      <Screen edges={['bottom']}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Not Enough Data</Text>
          <Text style={styles.emptyText}>
            Complete at least 3 days of check-ins to generate your premium review.
          </Text>
          <Pressable
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <MotiView
          from={{ opacity: 0, translateY: -10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300 }}
        >
          <Text style={styles.title}>
            {period === 'weekly' ? 'WEEKLY REVIEW' : 'MONTHLY REVIEW'}
          </Text>
          <Text style={styles.period}>{periodLabel}</Text>
        </MotiView>

        {/* Period Toggle */}
        <View style={styles.periodToggle}>
          <Pressable
            style={[styles.toggleButton, period === 'weekly' && styles.toggleActive]}
            onPress={() => setPeriod('weekly')}
          >
            <Text style={[styles.toggleText, period === 'weekly' && styles.toggleTextActive]}>
              7 Days
            </Text>
          </Pressable>
          <Pressable
            style={[styles.toggleButton, period === 'monthly' && styles.toggleActive]}
            onPress={() => setPeriod('monthly')}
          >
            <Text style={[styles.toggleText, period === 'monthly' && styles.toggleTextActive]}>
              30 Days
            </Text>
          </Pressable>
        </View>

        {/* Confidence Badge */}
        <View style={styles.confidenceBadge}>
          <Text style={styles.confidenceText}>
            Data Confidence: {reviewData.confidenceScore}%
          </Text>
          <View style={styles.confidenceBar}>
            <View
              style={[
                styles.confidenceFill,
                { width: `${reviewData.confidenceScore}%` }
              ]}
            />
          </View>
        </View>

        {/* Headline Card */}
        <Card delay={50} variant="accent">
          <Text style={styles.headlineText}>{reviewData.headline}</Text>
        </Card>

        {/* Summary Card */}
        <Card delay={100}>
          <Text style={styles.sectionLabel}>SUMMARY</Text>
          <Text style={styles.summaryText}>{reviewData.summary}</Text>

          {/* Stats Grid with Trends */}
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={styles.statValueRow}>
                <Text style={[styles.statValue, { color: colors.accent.primary }]}>
                  {reviewData.averages.energy.toFixed(1)}
                </Text>
                <Text style={[styles.trendIcon, { color: getTrendColor(reviewData.trends.energy) }]}>
                  {getTrendIcon(reviewData.trends.energy)}
                </Text>
              </View>
              <Text style={styles.statLabel}>Energy</Text>
            </View>
            <View style={styles.statItem}>
              <View style={styles.statValueRow}>
                <Text style={[styles.statValue, { color: colors.tech.blue }]}>
                  {reviewData.averages.drive.toFixed(1)}
                </Text>
                <Text style={[styles.trendIcon, { color: getTrendColor(reviewData.trends.drive) }]}>
                  {getTrendIcon(reviewData.trends.drive)}
                </Text>
              </View>
              <Text style={styles.statLabel}>Drive</Text>
            </View>
            <View style={styles.statItem}>
              <View style={styles.statValueRow}>
                <Text style={[styles.statValue, { color: '#8B5CF6' }]}>
                  {reviewData.averages.mood.toFixed(1)}
                </Text>
                <Text style={[styles.trendIcon, { color: getTrendColor(reviewData.trends.mood) }]}>
                  {getTrendIcon(reviewData.trends.mood)}
                </Text>
              </View>
              <Text style={styles.statLabel}>Mood</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.success }]}>
                {Math.round(reviewData.consistency.protocolCompletionRate * 100)}%
              </Text>
              <Text style={styles.statLabel}>Protocol</Text>
            </View>
          </View>
        </Card>

        {/* Strengths */}
        <Card delay={150}>
          <Text style={styles.sectionLabel}>STRENGTHS</Text>
          {reviewData.strengths.map((strength, i) => (
            <View key={i} style={styles.bulletRow}>
              <Text style={[styles.bullet, { color: colors.success }]}>+</Text>
              <Text style={styles.bulletText}>{strength}</Text>
            </View>
          ))}
        </Card>

        {/* Risks */}
        {reviewData.risks.length > 0 && reviewData.risks[0] !== 'No major red flags - maintain current trajectory' && (
          <Card delay={200}>
            <Text style={styles.sectionLabel}>RISKS</Text>
            {reviewData.risks.map((risk, i) => (
              <View key={i} style={styles.bulletRow}>
                <Text style={[styles.bullet, { color: colors.warning }]}>!</Text>
                <Text style={styles.bulletText}>{risk}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* Patterns */}
        {reviewData.patterns.length > 0 && (
          <Card delay={250}>
            <Text style={styles.sectionLabel}>PATTERNS DETECTED</Text>
            {reviewData.patterns.map((pattern, i) => (
              <View key={i} style={styles.patternItem}>
                <Text style={styles.patternBullet}>•</Text>
                <Text style={styles.patternText}>{pattern}</Text>
              </View>
            ))}

            {/* Best/Worst Day Display */}
            {reviewData.bestDay && reviewData.worstDay && (
              <View style={styles.dayComparison}>
                <View style={styles.dayItem}>
                  <Text style={[styles.dayScore, { color: colors.success }]}>
                    {reviewData.bestDay.score.toFixed(1)}
                  </Text>
                  <Text style={styles.dayName}>{reviewData.bestDay.dayName}</Text>
                  <Text style={styles.dayLabel}>Best</Text>
                </View>
                <View style={styles.dayDivider} />
                <View style={styles.dayItem}>
                  <Text style={[styles.dayScore, { color: colors.error }]}>
                    {reviewData.worstDay.score.toFixed(1)}
                  </Text>
                  <Text style={styles.dayName}>{reviewData.worstDay.dayName}</Text>
                  <Text style={styles.dayLabel}>Low</Text>
                </View>
              </View>
            )}
          </Card>
        )}

        {/* Weekend vs Weekday */}
        {reviewData.weekdayVsWeekend.weekendDrop && (
          <Card delay={300}>
            <Text style={styles.sectionLabel}>WEEKEND ANALYSIS</Text>
            <View style={styles.weekendComparison}>
              <View style={styles.weekendItem}>
                <Text style={styles.weekendValue}>
                  {reviewData.weekdayVsWeekend.weekdayAvg.toFixed(1)}
                </Text>
                <Text style={styles.weekendLabel}>Weekday Avg</Text>
              </View>
              <View style={styles.weekendArrow}>
                <Text style={[styles.weekendArrowText, { color: colors.error }]}>
                  ↓ {Math.round((1 - reviewData.weekdayVsWeekend.weekendAvg / reviewData.weekdayVsWeekend.weekdayAvg) * 100)}%
                </Text>
              </View>
              <View style={styles.weekendItem}>
                <Text style={[styles.weekendValue, { color: colors.error }]}>
                  {reviewData.weekdayVsWeekend.weekendAvg.toFixed(1)}
                </Text>
                <Text style={styles.weekendLabel}>Weekend Avg</Text>
              </View>
            </View>
          </Card>
        )}

        {/* Biggest Lever */}
        <Card delay={350} variant="accent">
          <Text style={styles.leverLabel}>YOUR BIGGEST LEVER</Text>
          <Text style={styles.leverTitle}>{reviewData.biggestLever.title}</Text>
          <Text style={styles.leverReason}>{reviewData.biggestLever.reason}</Text>
        </Card>

        {/* Next 7 Days Plan */}
        <Card delay={400}>
          <Text style={styles.sectionLabel}>
            NEXT {period === 'weekly' ? '7' : '30'} DAYS PLAN
          </Text>
          {reviewData.next7DaysPlan.map((task, i) => (
            <View key={i} style={styles.taskRow}>
              <View style={styles.taskContent}>
                <View style={styles.taskHeader}>
                  <Text style={styles.taskNumber}>{i + 1}</Text>
                  <Text style={styles.taskTitle}>{task.title}</Text>
                </View>
                <Text style={styles.taskReason}>{task.reason}</Text>
                <View style={styles.taskMeta}>
                  <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(task.difficulty) + '20' }]}>
                    <Text style={[styles.difficultyText, { color: getDifficultyColor(task.difficulty) }]}>
                      {task.difficulty}
                    </Text>
                  </View>
                  <Text style={styles.taskTime}>{task.estimatedTime}</Text>
                </View>
              </View>
              <Pressable
                style={styles.setRuleButton}
                onPress={() => handleSetRule(task)}
              >
                <Text style={styles.setRuleText}>Set rule</Text>
              </Pressable>
            </View>
          ))}
        </Card>

        {/* Close button */}
        <Pressable
          style={styles.closeButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.closeButtonText}>Done</Text>
        </Pressable>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyTitle: {
    ...typography.h2,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  backButton: {
    backgroundColor: colors.accent.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  backButtonText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 26,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  period: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  periodToggle: {
    flexDirection: 'row',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.xs,
    marginBottom: spacing.md,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: colors.accent.primary,
  },
  toggleText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.tertiary,
  },
  toggleTextActive: {
    color: colors.text.primary,
  },
  confidenceBadge: {
    marginBottom: spacing.md,
  },
  confidenceText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.tertiary,
    marginBottom: spacing.xs,
  },
  confidenceBar: {
    height: 4,
    backgroundColor: colors.bg.secondary,
    borderRadius: 2,
  },
  confidenceFill: {
    height: '100%',
    backgroundColor: colors.accent.primary,
    borderRadius: 2,
  },
  headlineText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    color: colors.text.primary,
    lineHeight: 26,
  },
  sectionLabel: {
    ...typography.label,
    color: colors.text.tertiary,
    marginBottom: spacing.sm,
  },
  summaryText: {
    ...typography.body,
    color: colors.text.primary,
    marginBottom: spacing.md,
    lineHeight: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  statItem: {
    alignItems: 'center',
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statValue: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    marginBottom: 4,
  },
  trendIcon: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    marginLeft: 2,
    marginBottom: 4,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  bullet: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    width: 24,
  },
  bulletText: {
    ...typography.body,
    color: colors.text.secondary,
    flex: 1,
    lineHeight: 22,
  },
  patternItem: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
    alignItems: 'flex-start',
  },
  patternBullet: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.tech.blue,
    width: 20,
    marginTop: 2,
  },
  patternText: {
    ...typography.body,
    color: colors.text.secondary,
    flex: 1,
    lineHeight: 22,
  },
  dayComparison: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  dayItem: {
    alignItems: 'center',
  },
  dayScore: {
    fontFamily: fontFamily.bold,
    fontSize: 24,
  },
  dayName: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.primary,
    marginTop: 4,
  },
  dayLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  dayDivider: {
    width: 1,
    height: 50,
    backgroundColor: colors.border.subtle,
  },
  weekendComparison: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  weekendItem: {
    alignItems: 'center',
  },
  weekendValue: {
    fontFamily: fontFamily.bold,
    fontSize: 22,
    color: colors.text.primary,
  },
  weekendLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  weekendArrow: {
    paddingHorizontal: spacing.md,
  },
  weekendArrowText: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
  },
  leverLabel: {
    ...typography.label,
    color: colors.accent.primary,
    marginBottom: spacing.xs,
  },
  leverTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  leverReason: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 24,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  taskContent: {
    flex: 1,
    marginRight: spacing.sm,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  taskNumber: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.accent.primary,
    width: 24,
  },
  taskTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.text.primary,
    flex: 1,
  },
  taskReason: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.text.tertiary,
    marginLeft: 24,
    marginBottom: spacing.xs,
    lineHeight: 18,
  },
  taskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 24,
    gap: spacing.sm,
  },
  difficultyBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  difficultyText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    textTransform: 'capitalize',
  },
  taskTime: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  setRuleButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
  },
  setRuleText: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  closeButton: {
    backgroundColor: colors.bg.elevated,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  closeButtonText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.text.primary,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});
