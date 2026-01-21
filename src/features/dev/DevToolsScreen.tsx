// Developer Tools Screen - Hidden debug/testing tools
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { format, subDays } from 'date-fns';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing, radius, fontFamily } from '../../shared/theme/tokens';
import {
  getDatabase,
  resetDatabase,
  nuclearReset,
  seedTestData,
  seedLowSleepScenario,
  seedMixedWeek,
  getMultipleDaysStatus,
  checkDatabaseSchema,
  verifyCheckinUniqueConstraint,
} from '../../data/sqlite-database';
import { CheckinService } from '../../services/CheckinService';
import { HabitLogService } from '../../services/HabitLogService';
import { HabitService } from '../../services/HabitService';
import { computeSignalScore } from '../../shared/components/SmileRow';
import { DAILY_QUOTES, getQuoteIndexForDate } from '../../data/quotes';

interface DebugDay {
  date: string;
  hasCheckin: boolean;
  hasProtocol: boolean;
  faceScore: number | null;
  habitsDone: number;
}

const DEBUG_UI_KEY = 'testolite_debug_ui_enabled';

export const DevToolsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<any>>();
  const [isLoading, setIsLoading] = useState(false);
  const [debugData, setDebugData] = useState<DebugDay[]>([]);
  const [debugUIEnabled, setDebugUIEnabled] = useState(false);

  // Load debug UI setting on mount
  React.useEffect(() => {
    loadDebugUISetting();
  }, []);

  const loadDebugUISetting = async () => {
    try {
      const value = await AsyncStorage.getItem(DEBUG_UI_KEY);
      setDebugUIEnabled(value === 'true');
    } catch (error) {
      console.error('Error loading debug UI setting:', error);
    }
  };

  const toggleDebugUI = async (value: boolean) => {
    try {
      await AsyncStorage.setItem(DEBUG_UI_KEY, value ? 'true' : 'false');
      setDebugUIEnabled(value);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      console.error('Error saving debug UI setting:', error);
    }
  };

  const handleSeed30Days = useCallback(async () => {
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await seedTestData();
      Alert.alert('Success', '30 days of realistic test data seeded.');
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSeed7Days = useCallback(async () => {
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await seedMixedWeek();
      Alert.alert('Success', '7 days of mixed test data seeded.');
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSeedLowSleep = useCallback(async () => {
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await seedLowSleepScenario();
      Alert.alert('Success', '7 days of low-sleep scenario seeded.');
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleResetAll = useCallback(async () => {
    Alert.alert(
      'Reset All Data',
      'This will delete ALL data permanently. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

            try {
              await resetDatabase();
              setDebugData([]);
              Alert.alert('Reset Complete', 'All data has been deleted.');
            } catch (error) {
              Alert.alert('Error', String(error));
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  }, []);

  const handlePrintDebugStatus = useCallback(async () => {
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const checkinService = new CheckinService();
      const habitLogService = new HabitLogService();
      const today = new Date();
      const debugDays: DebugDay[] = [];

      for (let i = 6; i >= 0; i--) {
        const date = subDays(today, i);
        const dateStr = format(date, 'yyyy-MM-dd');

        // Get check-in data
        const checkin = await checkinService.getCheckinByDate(dateStr);

        // Get habit log count for the day
        const habitLogs = await habitLogService.getLogsForDate(dateStr);
        const habitsDone = habitLogs.filter(l => l.status === 'done').length;

        // Compute face score
        const faceScore = checkin ? computeSignalScore(checkin) : null;

        debugDays.push({
          date: dateStr,
          hasCheckin: checkin !== null,
          hasProtocol: checkin?.sessionCompleted || false,
          faceScore,
          habitsDone,
        });
      }

      setDebugData(debugDays);
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleTestMigration = useCallback(async () => {
    setIsLoading(true);
    try {
      const schemaInfo = await checkDatabaseSchema();
      const hasMotivation = schemaInfo.columns.includes('motivation');
      const hasSleepHours = schemaInfo.columns.includes('sleep_hours');
      const hasSleepQuality = schemaInfo.columns.includes('sleep_quality');

      Alert.alert(
        'DB Schema Check',
        `daily_checkins columns:\n${schemaInfo.columns.join(', ')}\n\n` +
        `Required columns:\n` +
        `- motivation: ${hasMotivation ? '✓' : '✗'}\n` +
        `- sleep_hours: ${hasSleepHours ? '✓' : '✗'}\n` +
        `- sleep_quality: ${hasSleepQuality ? '✓' : '✗'}\n\n` +
        `Schema valid: ${schemaInfo.valid ? '✓' : '✗'}\n` +
        `Missing: ${schemaInfo.missing.length > 0 ? schemaInfo.missing.join(', ') : 'None'}`
      );
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleVerifyUpsert = useCallback(async () => {
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const result = await verifyCheckinUniqueConstraint();

      const status = result.hasUniqueConstraint && result.upsertTestPassed
        ? 'ALL CHECKS PASSED'
        : 'SOME CHECKS FAILED';

      Alert.alert(
        `Upsert Verification: ${status}`,
        `UNIQUE(date) constraint:\n` +
        `  Present: ${result.hasUniqueConstraint ? '✓ YES' : '✗ NO'}\n` +
        `  Index: ${result.uniqueIndexName || 'N/A'}\n\n` +
        `Upsert test (insert same date twice):\n` +
        `  Passed: ${result.upsertTestPassed ? '✓ YES' : '✗ NO'}\n` +
        (result.upsertTestError ? `  Error: ${result.upsertTestError}\n` : '') +
        `\nIf any check failed, try Nuclear Reset to rebuild the schema.`
      );
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleNuclearReset = useCallback(async () => {
    Alert.alert(
      'Nuclear Reset',
      'This will DELETE the database file completely and recreate everything from scratch. Use this if migrations fail. Are you absolutely sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'NUCLEAR RESET',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

            try {
              await nuclearReset();
              setDebugData([]);
              Alert.alert('Nuclear Reset Complete', 'Database has been completely rebuilt. Restart the app for best results.');
            } catch (error) {
              Alert.alert('Error', String(error));
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  }, []);

  const handleShowTableStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const db = await getDatabase();

      const tables = ['daily_checkins', 'habit_logs', 'habit_recommendations', 'core_weekly_habits', 'milestones'];
      const stats: string[] = [];

      for (const table of tables) {
        try {
          const result = await db.getFirstAsync<{ count: number }>(
            `SELECT COUNT(*) as count FROM ${table}`
          );
          stats.push(`${table}: ${result?.count || 0} rows`);
        } catch {
          stats.push(`${table}: (table not found)`);
        }
      }

      Alert.alert('Table Statistics', stats.join('\n'));
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRegenerateHabits = useCallback(async () => {
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const habitService = new HabitService();
      const habits = await habitService.generateTodayHabits(true);
      const coreProgress = await habitService.getCoreWeeklyProgress();

      Alert.alert(
        'Habits Regenerated',
        `Today's habits: ${habits.length}\n` +
        `Habit IDs: ${habits.map(h => h.habitId).join(', ')}\n\n` +
        `Core weekly habits: ${coreProgress.length}\n` +
        `Core IDs: ${coreProgress.map(h => h.habitId).join(', ')}`
      );
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleNewQuote = useCallback(() => {
    // This doesn't actually change the quote (it's date-based)
    // Just shows current and next quote for testing
    const todayIndex = getQuoteIndexForDate(new Date());
    const tomorrowIndex = getQuoteIndexForDate(subDays(new Date(), -1));

    Alert.alert(
      'Daily Quotes',
      `Today's quote (#${todayIndex}):\n"${DAILY_QUOTES[todayIndex]}"\n\nTomorrow's quote (#${tomorrowIndex}):\n"${DAILY_QUOTES[tomorrowIndex]}"\n\n(Quotes rotate daily based on date)`
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const handleExportDebug = useCallback(async () => {
    setIsLoading(true);
    try {
      const checkinService = new CheckinService();
      const habitService = new HabitService();

      const recentCheckins = await checkinService.getRecentCheckins(7);
      const coreHabits = await habitService.getCoreWeeklyHabits();

      const summary = {
        checkinsCount: recentCheckins.length,
        lastCheckin: recentCheckins[0]?.date || 'None',
        coreHabitsCount: coreHabits.length,
        avgEnergy: recentCheckins.length > 0
          ? (recentCheckins.reduce((s, c) => s + c.energy, 0) / recentCheckins.length).toFixed(1)
          : 'N/A',
        avgDrive: recentCheckins.length > 0
          ? (recentCheckins.reduce((s, c) => s + c.drive, 0) / recentCheckins.length).toFixed(1)
          : 'N/A',
        protocolRate: recentCheckins.length > 0
          ? ((recentCheckins.filter(c => c.sessionCompleted).length / recentCheckins.length) * 100).toFixed(0) + '%'
          : 'N/A',
      };

      Alert.alert(
        'Debug Summary',
        `Last 7 days:\n` +
        `- Check-ins: ${summary.checkinsCount}\n` +
        `- Last check-in: ${summary.lastCheckin}\n` +
        `- Avg Energy: ${summary.avgEnergy}\n` +
        `- Avg Drive: ${summary.avgDrive}\n` +
        `- Protocol Rate: ${summary.protocolRate}\n` +
        `- Core Habits: ${summary.coreHabitsCount}`
      );
    } catch (error) {
      Alert.alert('Error', String(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Map face score to emoji
  const getFaceEmoji = (score: number | null): string => {
    if (score === null) return '○';
    if (score < 1.5) return '😠';
    if (score < 2.5) return '😕';
    if (score < 3.5) return '😐';
    if (score < 4.5) return '🙂';
    return '😄';
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Warning Banner */}
        <View style={styles.warningBanner}>
          <Text style={styles.warningIcon}>⚠️</Text>
          <Text style={styles.warningText}>
            These tools are for development testing only.
            They can modify or delete your data.
          </Text>
        </View>

        {/* Data Seeding */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300 }}
        >
          <Text style={styles.sectionTitle}>Data Seeding</Text>

          <Pressable
            style={styles.actionButton}
            onPress={handleSeed7Days}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>📅</Text>
              <View>
                <Text style={styles.actionTitle}>Seed 7 Days (Mixed)</Text>
                <Text style={styles.actionSubtitle}>
                  Quick test with varied data
                </Text>
              </View>
            </View>
            {isLoading ? (
              <ActivityIndicator size="small" color={colors.accent.primary} />
            ) : (
              <Text style={styles.actionChevron}>{'>'}</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={handleSeed30Days}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>📊</Text>
              <View>
                <Text style={styles.actionTitle}>Seed 30 Days (Realistic)</Text>
                <Text style={styles.actionSubtitle}>
                  Full month with natural patterns
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={handleSeedLowSleep}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>😴</Text>
              <View>
                <Text style={styles.actionTitle}>Seed Low-Sleep Scenario</Text>
                <Text style={styles.actionSubtitle}>
                  7 days of poor sleep patterns
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>
        </MotiView>

        {/* Debug Tools */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 100 }}
        >
          <Text style={styles.sectionTitle}>Debug Tools</Text>

          <Pressable
            style={styles.actionButton}
            onPress={handlePrintDebugStatus}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>🔍</Text>
              <View>
                <Text style={styles.actionTitle}>Print Debug Summary</Text>
                <Text style={styles.actionSubtitle}>
                  Last 7 days: check-in, protocol, face, habits
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={handleExportDebug}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>📤</Text>
              <View>
                <Text style={styles.actionTitle}>Export Debug Stats</Text>
                <Text style={styles.actionSubtitle}>
                  View averages and rates
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={handleTestMigration}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>🔧</Text>
              <View>
                <Text style={styles.actionTitle}>Check DB Schema</Text>
                <Text style={styles.actionSubtitle}>
                  Verify columns and migrations
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={handleVerifyUpsert}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>🔒</Text>
              <View>
                <Text style={styles.actionTitle}>Verify Upsert Constraint</Text>
                <Text style={styles.actionSubtitle}>
                  Test UNIQUE(date) and ON CONFLICT
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={handleNewQuote}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>💬</Text>
              <View>
                <Text style={styles.actionTitle}>View Quote Rotation</Text>
                <Text style={styles.actionSubtitle}>
                  Today's and tomorrow's quote
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={handleShowTableStats}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>📋</Text>
              <View>
                <Text style={styles.actionTitle}>Show Table Stats</Text>
                <Text style={styles.actionSubtitle}>
                  Row counts for all tables
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>

          <Pressable
            style={styles.actionButton}
            onPress={handleRegenerateHabits}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>🔄</Text>
              <View>
                <Text style={styles.actionTitle}>Regenerate Habits</Text>
                <Text style={styles.actionSubtitle}>
                  Force-regenerate today's + core habits
                </Text>
              </View>
            </View>
            <Text style={styles.actionChevron}>{'>'}</Text>
          </Pressable>

          {/* Debug UI Toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>🏷️</Text>
              <View>
                <Text style={styles.actionTitle}>Show Debug UI Labels</Text>
                <Text style={styles.actionSubtitle}>
                  Display component names on screen
                </Text>
              </View>
            </View>
            <Switch
              value={debugUIEnabled}
              onValueChange={toggleDebugUI}
              trackColor={{ false: colors.bg.elevated, true: colors.accent.primary }}
              thumbColor={colors.text.primary}
            />
          </View>

          {/* Supabase Test */}
          <Pressable
            style={[styles.actionButton, { borderColor: colors.tech.blue }]}
            onPress={() => navigation.navigate('DevSupabaseTest')}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>🔌</Text>
              <View>
                <Text style={styles.actionTitle}>Test Supabase Connection</Text>
                <Text style={styles.actionSubtitle}>
                  Verify auth, database, and realtime
                </Text>
              </View>
            </View>
            <Text style={[styles.actionChevron, { color: colors.tech.blue }]}>{'>'}</Text>
          </Pressable>
        </MotiView>

        {/* Debug Data Display */}
        {debugData.length > 0 && (
          <MotiView
            from={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ type: 'timing', duration: 200 }}
          >
            <Text style={styles.sectionTitle}>Debug Output</Text>
            <View style={styles.debugContainer}>
              <View style={styles.debugHeader}>
                <Text style={[styles.debugHeaderText, { flex: 1.5 }]}>Date</Text>
                <Text style={styles.debugHeaderText}>CI</Text>
                <Text style={styles.debugHeaderText}>PR</Text>
                <Text style={styles.debugHeaderText}>Face</Text>
                <Text style={styles.debugHeaderText}>Hab</Text>
              </View>
              {debugData.map((day) => (
                <View key={day.date} style={styles.debugRow}>
                  <Text style={[styles.debugDate, { flex: 1.5 }]}>
                    {day.date.slice(5)} {/* MM-DD */}
                  </Text>
                  <Text style={[
                    styles.debugStatus,
                    day.hasCheckin ? styles.statusPass : styles.statusFail,
                  ]}>
                    {day.hasCheckin ? '✓' : '✗'}
                  </Text>
                  <Text style={[
                    styles.debugStatus,
                    day.hasProtocol ? styles.statusPass : styles.statusFail,
                  ]}>
                    {day.hasProtocol ? '✓' : '✗'}
                  </Text>
                  <Text style={styles.debugFace}>
                    {getFaceEmoji(day.faceScore)}
                  </Text>
                  <Text style={styles.debugStatus}>
                    {day.habitsDone}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={styles.debugLegend}>
              CI=Check-in, PR=Protocol, Face=Mood Signal, Hab=Habits Done
            </Text>
          </MotiView>
        )}

        {/* Danger Zone */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 200 }}
        >
          <Text style={[styles.sectionTitle, styles.dangerTitle]}>Danger Zone</Text>

          <Pressable
            style={[styles.actionButton, styles.dangerButton]}
            onPress={handleResetAll}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>🗑️</Text>
              <View>
                <Text style={[styles.actionTitle, styles.dangerText]}>
                  Reset All Data
                </Text>
                <Text style={styles.actionSubtitle}>
                  Delete all rows from tables
                </Text>
              </View>
            </View>
            <Text style={[styles.actionChevron, styles.dangerText]}>{'>'}</Text>
          </Pressable>

          <Pressable
            style={[styles.actionButton, styles.dangerButton]}
            onPress={handleNuclearReset}
            disabled={isLoading}
          >
            <View style={styles.actionContent}>
              <Text style={styles.actionIcon}>☢️</Text>
              <View>
                <Text style={[styles.actionTitle, styles.dangerText]}>
                  Nuclear Reset
                </Text>
                <Text style={styles.actionSubtitle}>
                  Delete DB file + recreate schema
                </Text>
              </View>
            </View>
            <Text style={[styles.actionChevron, styles.dangerText]}>{'>'}</Text>
          </Pressable>
        </MotiView>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  backButton: {
    padding: spacing.xs,
  },
  backButtonText: {
    fontFamily: fontFamily.medium,
    fontSize: 16,
    color: colors.text.secondary,
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text.primary,
  },
  placeholder: {
    width: 60,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  warningIcon: {
    fontSize: 20,
    marginRight: spacing.sm,
  },
  warningText: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.warning,
    lineHeight: 18,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text.tertiary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionIcon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  actionTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.text.primary,
  },
  actionSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  actionChevron: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    color: colors.text.tertiary,
  },
  dangerTitle: {
    color: colors.error,
  },
  dangerButton: {
    borderColor: colors.error,
    backgroundColor: 'rgba(230, 57, 70, 0.1)',
  },
  dangerText: {
    color: colors.error,
  },
  debugContainer: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  debugHeader: {
    flexDirection: 'row',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    marginBottom: spacing.sm,
  },
  debugHeaderText: {
    flex: 1,
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  debugRow: {
    flexDirection: 'row',
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
  debugDate: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.secondary,
  },
  debugStatus: {
    flex: 1,
    fontFamily: fontFamily.bold,
    fontSize: 14,
    textAlign: 'center',
    color: colors.text.secondary,
  },
  debugFace: {
    flex: 1,
    fontSize: 16,
    textAlign: 'center',
  },
  statusPass: {
    color: colors.success,
  },
  statusFail: {
    color: colors.text.tertiary,
  },
  debugLegend: {
    fontFamily: fontFamily.regular,
    fontSize: 10,
    color: colors.text.tertiary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  bottomPadding: {
    height: spacing.xxl,
  },
});

export default DevToolsScreen;
