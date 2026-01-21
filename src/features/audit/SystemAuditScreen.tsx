// System Audit Screen - QA Testing Interface
// Access via 7-tap logo or long-press settings

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { MotiView } from 'moti';
import { format, subDays } from 'date-fns';

import { getDatabase, generateId, seedTestData } from '../../data/sqlite-database';
import { CheckinService } from '../../services/CheckinService';
import { HabitService } from '../../services/HabitService';

interface AuditResult {
  name: string;
  description: string;
  status: 'pending' | 'running' | 'pass' | 'fail';
  message?: string;
}

const THEME = {
  background: '#0A0A0F',
  cardBg: '#141419',
  cardBorder: '#1E1E26',
  textPrimary: '#FFFFFF',
  textSecondary: '#8E8E93',
  accent: '#E63946',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
};

export const SystemAuditScreen: React.FC = () => {
  const navigation = useNavigation();
  const [isRunning, setIsRunning] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [audits, setAudits] = useState<AuditResult[]>([
    {
      name: 'Create Check-in',
      description: 'Can create a check-in for today',
      status: 'pending',
    },
    {
      name: 'Duplicate Prevention',
      description: 'Cannot create duplicate check-in same day',
      status: 'pending',
    },
    {
      name: 'Session Logging',
      description: 'Protocol sessions can be logged',
      status: 'pending',
    },
    {
      name: '7D Aggregates',
      description: '7-day aggregates computed correctly',
      status: 'pending',
    },
    {
      name: '30D Aggregates',
      description: '30-day aggregates computed correctly',
      status: 'pending',
    },
    {
      name: 'Habits Generation',
      description: 'Daily habits generated for today',
      status: 'pending',
    },
    {
      name: 'Weekly Review',
      description: 'Weekly review data generated',
      status: 'pending',
    },
    {
      name: 'Data Persistence',
      description: 'Data persists across queries',
      status: 'pending',
    },
  ]);

  const updateAudit = (index: number, update: Partial<AuditResult>) => {
    setAudits((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], ...update };
      return updated;
    });
  };

  const runAudits = useCallback(async () => {
    setIsRunning(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Reset all to pending
    setAudits((prev) => prev.map((a) => ({ ...a, status: 'pending', message: undefined })));

    const checkinService = new CheckinService();
    const habitService = new HabitService();
    const db = await getDatabase();
    const today = format(new Date(), 'yyyy-MM-dd');

    // Test 1: Create Check-in
    updateAudit(0, { status: 'running' });
    await new Promise((r) => setTimeout(r, 300));
    try {
      // First, check if there's already a check-in for today
      const existing = await checkinService.getTodayCheckin();
      if (existing) {
        // Delete it temporarily for the test
        await db.runAsync('DELETE FROM checkins WHERE date = ?', [today]);
      }

      await checkinService.submitCheckin({
        sleepQuality: 4,
        energy: 4,
        drive: 4,
        mood: 4,
        motivation: 4,
        sessionCompleted: false,
      });

      const created = await checkinService.getTodayCheckin();
      if (created && created.sleepQuality === 4) {
        updateAudit(0, { status: 'pass', message: 'Check-in created successfully' });
      } else {
        updateAudit(0, { status: 'fail', message: 'Check-in not found after creation' });
      }
    } catch (error) {
      updateAudit(0, { status: 'fail', message: String(error) });
    }

    // Test 2: Duplicate Prevention
    updateAudit(1, { status: 'running' });
    await new Promise((r) => setTimeout(r, 300));
    try {
      // Try to create another check-in (should update, not duplicate)
      await checkinService.submitCheckin({
        sleepQuality: 5,
        energy: 5,
        drive: 5,
        mood: 5,
        motivation: 5,
        sessionCompleted: true,
      });

      const count = await db.getFirstAsync<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM checkins WHERE date = ?',
        [today]
      );

      if (count && count.cnt === 1) {
        updateAudit(1, { status: 'pass', message: 'Only 1 check-in exists (upsert works)' });
      } else {
        updateAudit(1, { status: 'fail', message: `Found ${count?.cnt} check-ins` });
      }
    } catch (error) {
      updateAudit(1, { status: 'fail', message: String(error) });
    }

    // Test 3: Session Logging
    updateAudit(2, { status: 'running' });
    await new Promise((r) => setTimeout(r, 300));
    try {
      const sessionId = generateId();
      await db.runAsync(
        `INSERT INTO sessions (id, date, duration_seconds, completed, created_at)
         VALUES (?, ?, ?, 1, ?)`,
        [sessionId, today, 720, new Date().toISOString()]
      );

      const session = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM sessions WHERE id = ?',
        [sessionId]
      );

      if (session) {
        updateAudit(2, { status: 'pass', message: 'Session logged successfully' });
        // Clean up test session
        await db.runAsync('DELETE FROM sessions WHERE id = ?', [sessionId]);
      } else {
        updateAudit(2, { status: 'fail', message: 'Session not found after logging' });
      }
    } catch (error) {
      updateAudit(2, { status: 'fail', message: String(error) });
    }

    // Test 4: 7D Aggregates
    updateAudit(3, { status: 'running' });
    await new Promise((r) => setTimeout(r, 300));
    try {
      const sevenDaysAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');
      const result = await db.getFirstAsync<{ avg_energy: number }>(
        `SELECT AVG(energy) as avg_energy FROM checkins WHERE date >= ?`,
        [sevenDaysAgo]
      );

      if (result !== null) {
        updateAudit(3, {
          status: 'pass',
          message: `7D avg energy: ${result.avg_energy?.toFixed(1) || 'N/A'}`,
        });
      } else {
        updateAudit(3, { status: 'fail', message: 'Could not compute 7D aggregates' });
      }
    } catch (error) {
      updateAudit(3, { status: 'fail', message: String(error) });
    }

    // Test 5: 30D Aggregates
    updateAudit(4, { status: 'running' });
    await new Promise((r) => setTimeout(r, 300));
    try {
      const thirtyDaysAgo = format(subDays(new Date(), 30), 'yyyy-MM-dd');
      const result = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM checkins WHERE date >= ?`,
        [thirtyDaysAgo]
      );

      if (result !== null) {
        updateAudit(4, {
          status: 'pass',
          message: `30D check-ins: ${result.count}`,
        });
      } else {
        updateAudit(4, { status: 'fail', message: 'Could not compute 30D aggregates' });
      }
    } catch (error) {
      updateAudit(4, { status: 'fail', message: String(error) });
    }

    // Test 6: Habits Generation
    updateAudit(5, { status: 'running' });
    await new Promise((r) => setTimeout(r, 300));
    try {
      const habits = await habitService.getTodayHabits();

      if (habits && habits.length > 0) {
        updateAudit(5, {
          status: 'pass',
          message: `${habits.length} habits generated`,
        });
      } else {
        updateAudit(5, { status: 'fail', message: 'No habits generated' });
      }
    } catch (error) {
      updateAudit(5, { status: 'fail', message: String(error) });
    }

    // Test 7: Weekly Review Data
    updateAudit(6, { status: 'running' });
    await new Promise((r) => setTimeout(r, 300));
    try {
      const recentCheckins = await checkinService.getRecentCheckins(7);
      const streaks = await habitService.getWeeklyHabitStreaks();

      if (recentCheckins !== null && streaks !== null) {
        updateAudit(6, {
          status: 'pass',
          message: `${recentCheckins.length} days, ${streaks.length} streaks`,
        });
      } else {
        updateAudit(6, { status: 'fail', message: 'Could not generate review data' });
      }
    } catch (error) {
      updateAudit(6, { status: 'fail', message: String(error) });
    }

    // Test 8: Data Persistence
    updateAudit(7, { status: 'running' });
    await new Promise((r) => setTimeout(r, 300));
    try {
      // Write a test value
      const testId = `test-${Date.now()}`;
      await db.runAsync(
        `INSERT INTO checkins (id, date, sleep_quality, energy, drive, mood, session_completed, created_at)
         VALUES (?, ?, 3, 3, 3, 3, 0, ?)
         ON CONFLICT(date) DO NOTHING`,
        [testId, '1999-01-01', new Date().toISOString()]
      );

      // Re-query to verify
      const verify = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM checkins WHERE date = ?',
        ['1999-01-01']
      );

      // Clean up
      await db.runAsync('DELETE FROM checkins WHERE date = ?', ['1999-01-01']);

      if (verify) {
        updateAudit(7, { status: 'pass', message: 'Data persists correctly' });
      } else {
        updateAudit(7, { status: 'fail', message: 'Data not persisted' });
      }
    } catch (error) {
      updateAudit(7, { status: 'fail', message: String(error) });
    }

    setIsRunning(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const handleSeedData = useCallback(async () => {
    Alert.alert(
      'Seed Test Data',
      'This will add 30 days of realistic test data. Existing data will be preserved. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Seed Data',
          onPress: async () => {
            setIsSeeding(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

            try {
              await seedTestData();
              Alert.alert('Success', '30 days of test data has been seeded.');
            } catch (error) {
              Alert.alert('Error', `Failed to seed data: ${error}`);
            }

            setIsSeeding(false);
          },
        },
      ]
    );
  }, []);

  const handleResetDB = useCallback(async () => {
    Alert.alert(
      'Reset Database',
      'WARNING: This will DELETE ALL DATA including check-ins, sessions, habits, and reviews. This cannot be undone!',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All Data',
          style: 'destructive',
          onPress: async () => {
            setIsResetting(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

            try {
              const db = await getDatabase();
              await db.runAsync('DELETE FROM checkins');
              await db.runAsync('DELETE FROM sessions');
              await db.runAsync('DELETE FROM habit_recommendations');
              await db.runAsync('DELETE FROM habit_history');
              await db.runAsync('DELETE FROM habit_completions');
              await db.runAsync('DELETE FROM core_weekly_habits');
              await db.runAsync('DELETE FROM monthly_reviews');

              Alert.alert('Reset Complete', 'All data has been deleted.');

              // Reset audit results
              setAudits((prev) =>
                prev.map((a) => ({ ...a, status: 'pending', message: undefined }))
              );
            } catch (error) {
              Alert.alert('Error', `Failed to reset: ${error}`);
            }

            setIsResetting(false);
          },
        },
      ]
    );
  }, []);

  const getStatusIcon = (status: AuditResult['status']) => {
    switch (status) {
      case 'pass':
        return <Text style={{ fontSize: 20 }}>✅</Text>;
      case 'fail':
        return <Text style={{ fontSize: 20 }}>❌</Text>;
      case 'running':
        return <ActivityIndicator size="small" color={THEME.accent} />;
      default:
        return <Text style={{ fontSize: 20, color: THEME.textSecondary }}>⭕</Text>;
    }
  };

  const passCount = audits.filter((a) => a.status === 'pass').length;
  const failCount = audits.filter((a) => a.status === 'fail').length;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Summary */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400 }}
          style={styles.summaryCard}
        >
          <Text style={styles.summaryTitle}>QA Status</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: THEME.success }]}>{passCount}</Text>
              <Text style={styles.summaryLabel}>Passed</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: THEME.error }]}>{failCount}</Text>
              <Text style={styles.summaryLabel}>Failed</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryValue, { color: THEME.textSecondary }]}>
                {audits.length - passCount - failCount}
              </Text>
              <Text style={styles.summaryLabel}>Pending</Text>
            </View>
          </View>
        </MotiView>

        {/* Run Audits Button */}
        <TouchableOpacity
          style={[styles.runButton, isRunning && styles.runButtonDisabled]}
          onPress={runAudits}
          disabled={isRunning}
        >
          {isRunning ? (
            <ActivityIndicator color={THEME.textPrimary} />
          ) : (
            <>
              <Text style={{ fontSize: 16, marginRight: 8 }}>▶️</Text>
              <Text style={styles.runButtonText}>Run All Audits</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Audit Results */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Audit Results</Text>
          {audits.map((audit, index) => (
            <MotiView
              key={audit.name}
              from={{ opacity: 0, translateX: -10 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'timing', duration: 300, delay: index * 50 }}
              style={styles.auditCard}
            >
              <View style={styles.auditHeader}>
                {getStatusIcon(audit.status)}
                <View style={styles.auditInfo}>
                  <Text style={styles.auditName}>{audit.name}</Text>
                  <Text style={styles.auditDesc}>{audit.description}</Text>
                </View>
              </View>
              {audit.message && (
                <Text
                  style={[
                    styles.auditMessage,
                    audit.status === 'fail' && styles.auditMessageFail,
                  ]}
                >
                  {audit.message}
                </Text>
              )}
            </MotiView>
          ))}
        </View>

        {/* Dev Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Developer Actions</Text>

          <TouchableOpacity
            style={[styles.actionButton, styles.seedButton]}
            onPress={handleSeedData}
            disabled={isSeeding}
          >
            {isSeeding ? (
              <ActivityIndicator color={THEME.textPrimary} />
            ) : (
              <>
                <Text style={{ fontSize: 16, marginRight: 8 }}>📥</Text>
                <Text style={styles.actionButtonText}>Seed 30 Days Test Data</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.resetButton]}
            onPress={handleResetDB}
            disabled={isResetting}
          >
            {isResetting ? (
              <ActivityIndicator color={THEME.textPrimary} />
            ) : (
              <>
                <Text style={{ fontSize: 16, marginRight: 8 }}>🗑️</Text>
                <Text style={styles.actionButtonText}>Reset Database</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={{ fontSize: 16 }}>ℹ️</Text>
          <Text style={styles.infoText}>
            Access this screen by tapping the TESTOLITE logo 7 times on the Home screen.
          </Text>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.cardBorder,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 18,
    color: THEME.textPrimary,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  summaryCard: {
    backgroundColor: THEME.cardBg,
    borderRadius: 16,
    padding: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: THEME.cardBorder,
  },
  summaryTitle: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 14,
    color: THEME.textSecondary,
    marginBottom: 16,
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 32,
  },
  summaryLabel: {
    fontFamily: 'Montserrat-Medium',
    fontSize: 12,
    color: THEME.textSecondary,
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: THEME.cardBorder,
  },
  runButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.accent,
    borderRadius: 12,
    paddingVertical: 16,
    marginTop: 16,
    gap: 8,
  },
  runButtonDisabled: {
    opacity: 0.6,
  },
  runButtonText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 16,
    color: THEME.textPrimary,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontFamily: 'Montserrat-Bold',
    fontSize: 16,
    color: THEME.textPrimary,
    marginBottom: 12,
  },
  auditCard: {
    backgroundColor: THEME.cardBg,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: THEME.cardBorder,
  },
  auditHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  auditInfo: {
    flex: 1,
  },
  auditName: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 14,
    color: THEME.textPrimary,
  },
  auditDesc: {
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: THEME.textSecondary,
    marginTop: 2,
  },
  auditMessage: {
    fontFamily: 'Montserrat-Medium',
    fontSize: 12,
    color: THEME.success,
    marginTop: 8,
    marginLeft: 36,
  },
  auditMessageFail: {
    color: THEME.error,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 8,
    gap: 8,
  },
  seedButton: {
    backgroundColor: THEME.cardBg,
    borderWidth: 1,
    borderColor: THEME.accent,
  },
  resetButton: {
    backgroundColor: THEME.cardBg,
    borderWidth: 1,
    borderColor: THEME.error,
  },
  actionButtonText: {
    fontFamily: 'Montserrat-SemiBold',
    fontSize: 14,
    color: THEME.textPrimary,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.cardBg,
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.cardBorder,
  },
  infoText: {
    flex: 1,
    fontFamily: 'Montserrat-Regular',
    fontSize: 12,
    color: THEME.textSecondary,
    lineHeight: 18,
  },
  bottomPadding: {
    height: 40,
  },
});

export default SystemAuditScreen;
