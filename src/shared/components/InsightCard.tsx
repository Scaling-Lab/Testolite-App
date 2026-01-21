// InsightCard - Large navigation card with preview insights
import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';

interface InsightCardProps {
  title: string;
  icon: string;
  insights: string[];
  ctaText: string;
  onPress: () => void;
  hasNew?: boolean;
  sparklineData?: number[];
  delay?: number;
}

export const InsightCard: React.FC<InsightCardProps> = ({
  title,
  icon,
  insights,
  ctaText,
  onPress,
  hasNew = false,
  sparklineData,
  delay = 0,
}) => {
  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  return (
    <MotiView
      from={{ opacity: 0, translateY: 15 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'timing', duration: 300, delay }}
    >
      <Pressable style={styles.container} onPress={handlePress}>
        {/* Header row */}
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.icon}>{icon}</Text>
            <Text style={styles.title}>{title}</Text>
            {hasNew && (
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>NEW</Text>
              </View>
            )}
          </View>
        </View>

        {/* Mini sparkline if provided */}
        {sparklineData && sparklineData.length > 0 && (
          <View style={styles.sparklineContainer}>
            <MiniSparkline data={sparklineData} />
          </View>
        )}

        {/* Insights bullets */}
        <View style={styles.insightsContainer}>
          {insights.slice(0, 2).map((insight, index) => (
            <View key={index} style={styles.insightRow}>
              <View style={styles.bullet} />
              <Text style={styles.insightText} numberOfLines={1}>{insight}</Text>
            </View>
          ))}
        </View>

        {/* CTA */}
        <View style={styles.ctaRow}>
          <Text style={styles.ctaText}>{ctaText}</Text>
          <Text style={styles.chevron}>→</Text>
        </View>
      </Pressable>
    </MotiView>
  );
};

// Mini sparkline component
const MiniSparkline: React.FC<{ data: number[] }> = ({ data }) => {
  if (data.length < 2) return null;

  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  return (
    <View style={styles.sparkline}>
      {data.map((value, index) => {
        const height = ((value - min) / range) * 20 + 4;
        const isLast = index === data.length - 1;
        return (
          <View
            key={index}
            style={[
              styles.sparklineBar,
              { height },
              isLast && styles.sparklineBarLast,
            ]}
          />
        );
      })}
    </View>
  );
};

// Compact version for habits
export const HabitsInsightCard: React.FC<{
  todayDone: number;
  todayTotal: number;
  weeklyProgress: number;
  weeklyTarget: number;
  onPress: () => void;
  delay?: number;
}> = ({ todayDone, todayTotal, weeklyProgress, weeklyTarget, onPress, delay = 0 }) => {
  const insights = [
    `Today: ${todayDone}/${todayTotal} completed`,
    `Weekly: ${weeklyProgress}/${weeklyTarget} done`,
  ];

  return (
    <InsightCard
      title="Habits"
      icon="🎯"
      insights={insights}
      ctaText="Open Habits"
      onPress={onPress}
      delay={delay}
    />
  );
};

// Progress trends card
export const ProgressInsightCard: React.FC<{
  energyTrend: string;
  sleepInsight: string;
  sparklineData: number[];
  onPress: () => void;
  delay?: number;
}> = ({ energyTrend, sleepInsight, sparklineData, onPress, delay = 0 }) => {
  return (
    <InsightCard
      title="Progress Trends"
      icon="📈"
      insights={[energyTrend, sleepInsight]}
      ctaText="View Progress"
      onPress={onPress}
      sparklineData={sparklineData}
      delay={delay}
    />
  );
};

// Weekly review card
export const WeeklyReviewInsightCard: React.FC<{
  topStrength: string;
  topRisk: string;
  hasNew: boolean;
  onPress: () => void;
  delay?: number;
}> = ({ topStrength, topRisk, hasNew, onPress, delay = 0 }) => {
  return (
    <InsightCard
      title="Weekly Review"
      icon="📋"
      insights={[`Strength: ${topStrength}`, `Risk: ${topRisk}`]}
      ctaText="Open Review"
      onPress={onPress}
      hasNew={hasNew}
      delay={delay}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  header: {
    marginBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    fontSize: 24,
    marginRight: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
    flex: 1,
  },
  newBadge: {
    backgroundColor: colors.accent.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  newBadgeText: {
    fontFamily: fontFamily.bold,
    fontSize: 10,
    color: colors.text.primary,
    letterSpacing: 0.5,
  },
  sparklineContainer: {
    marginBottom: spacing.sm,
    paddingVertical: spacing.xs,
  },
  sparkline: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 24,
    gap: 3,
  },
  sparklineBar: {
    width: 8,
    backgroundColor: colors.tech.blue,
    borderRadius: 2,
    opacity: 0.6,
  },
  sparklineBarLast: {
    backgroundColor: colors.accent.primary,
    opacity: 1,
  },
  insightsContainer: {
    marginBottom: spacing.md,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  bullet: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.text.tertiary,
    marginRight: spacing.sm,
  },
  insightText: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.text.secondary,
    flex: 1,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  ctaText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.accent.primary,
  },
  chevron: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.accent.primary,
  },
});

export default InsightCard;
