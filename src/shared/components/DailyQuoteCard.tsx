// DailyQuoteCard - Premium card for daily quote and greeting
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { MotiView } from 'moti';
import { colors, spacing, radius, fontFamily } from '../theme/tokens';
import { DAILY_QUOTES, getTodayQuote } from '../../data/quotes';

interface DailyQuoteCardProps {
  greeting: string;
}

export const DailyQuoteCard: React.FC<DailyQuoteCardProps> = ({
  greeting,
}) => {
  const [quote, setQuote] = useState(getTodayQuote());
  const [isRefreshed, setIsRefreshed] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  const handleRefresh = useCallback(() => {
    // Get a random quote different from current
    let newIndex: number;
    const currentIndex = DAILY_QUOTES.indexOf(quote);
    do {
      newIndex = Math.floor(Math.random() * DAILY_QUOTES.length);
    } while (newIndex === currentIndex && DAILY_QUOTES.length > 1);

    setQuote(DAILY_QUOTES[newIndex]);
    setIsRefreshed(true);
    setAnimationKey(prev => prev + 1);
  }, [quote]);

  const handleReset = useCallback(() => {
    setQuote(getTodayQuote());
    setIsRefreshed(false);
    setAnimationKey(prev => prev + 1);
  }, []);

  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'timing', duration: 400 }}
    >
      <View style={styles.container}>
        {/* Accent gradient line on left */}
        <View style={styles.accentLine}>
          <View style={styles.accentGradient} />
        </View>

        <View style={styles.content}>
          {/* Header row with label and refresh */}
          <View style={styles.headerRow}>
            <Text style={styles.label}>DAILY SIGNAL</Text>
            <View style={styles.actions}>
              {isRefreshed && (
                <Pressable
                  style={styles.resetButton}
                  onPress={handleReset}
                  hitSlop={8}
                >
                  <Text style={styles.resetText}>Today's</Text>
                </Pressable>
              )}
              <Pressable
                style={styles.refreshButton}
                onPress={handleRefresh}
                hitSlop={8}
              >
                <Text style={styles.refreshIcon}>↻</Text>
              </Pressable>
            </View>
          </View>

          {/* Greeting */}
          <Text style={styles.greeting}>{greeting}</Text>

          {/* Prominent Quote */}
          <MotiView
            key={animationKey}
            from={{ opacity: 0, translateX: 10 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: 'timing', duration: 300 }}
          >
            <Text style={styles.quoteText}>"{quote}"</Text>
          </MotiView>

          {/* Subtle footer */}
          <View style={styles.footer}>
            <View style={styles.footerLine} />
            <Text style={styles.footerText}>Your edge starts here</Text>
          </View>
        </View>
      </View>
    </MotiView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    flexDirection: 'row',
    overflow: 'hidden',
    // Enhanced glow effect
    shadowColor: colors.accent.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 4,
  },
  accentLine: {
    width: 5,
    backgroundColor: colors.accent.primary,
    overflow: 'hidden',
  },
  accentGradient: {
    flex: 1,
    backgroundColor: colors.accent.primary,
    opacity: 0.9,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  label: {
    fontFamily: fontFamily.bold,
    fontSize: 11,
    color: colors.accent.primary,
    letterSpacing: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  resetButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.elevated,
  },
  resetText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  refreshButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshIcon: {
    fontSize: 16,
    color: colors.text.tertiary,
  },
  greeting: {
    fontFamily: fontFamily.bold,
    fontSize: 26,
    color: colors.text.primary,
    marginBottom: spacing.md,
    letterSpacing: -0.5,
  },
  quoteText: {
    fontFamily: fontFamily.medium,
    fontSize: 18,
    color: colors.text.primary,
    lineHeight: 28,
    letterSpacing: 0.2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  footerLine: {
    width: 20,
    height: 2,
    backgroundColor: colors.accent.primary,
    opacity: 0.5,
    borderRadius: 1,
  },
  footerText: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    fontStyle: 'italic',
  },
});

export default DailyQuoteCard;
