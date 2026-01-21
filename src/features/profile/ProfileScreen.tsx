// Profile Screen - User settings and stats
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { colors, spacing, radius, fontFamily, typography } from '../../shared/theme/tokens';
import { getDatabase, generateId } from '../../data/sqlite-database';
import { CheckinService } from '../../services/CheckinService';
import { MilestoneService } from '../../services/MilestoneService';

type AgeRange = '20-29' | '30-39' | '40-49' | '50+';
type PrimaryGoal = 'energy' | 'drive' | 'sleep' | 'consistency';

const AGE_RANGES: AgeRange[] = ['20-29', '30-39', '40-49', '50+'];
const GOALS: { value: PrimaryGoal; label: string; icon: string }[] = [
  { value: 'energy', label: 'Energy', icon: '⚡' },
  { value: 'drive', label: 'Drive', icon: '🎯' },
  { value: 'sleep', label: 'Sleep', icon: '😴' },
  { value: 'consistency', label: 'Consistency', icon: '🔥' },
];

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const checkinService = new CheckinService();
  const milestoneService = new MilestoneService();

  const [name, setName] = useState('');
  const [ageRange, setAgeRange] = useState<AgeRange>('30-39');
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal>('energy');
  const [isSaving, setIsSaving] = useState(false);

  // Stats
  const [currentStreak, setCurrentStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [protocolRate, setProtocolRate] = useState(0);
  const [checkinConsistency, setCheckinConsistency] = useState(0);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      loadStats();
    }, [])
  );

  const loadProfile = async () => {
    try {
      const db = await getDatabase();
      const profile = await db.getFirstAsync<{
        name: string;
        age_range: string;
        primary_goal: string;
      }>('SELECT name, age_range, primary_goal FROM user_profile LIMIT 1');

      if (profile) {
        setName(profile.name);
        setAgeRange(profile.age_range as AgeRange);
        setPrimaryGoal(profile.primary_goal as PrimaryGoal);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadStats = async () => {
    try {
      // Current streak
      const streak = await checkinService.getStreak();
      setCurrentStreak(streak);

      // Best streak from milestones
      const best = await milestoneService.getBestStreak();
      setBestStreak(best);

      // 30-day stats
      const recentCheckins = await checkinService.getRecentCheckins(30);
      if (recentCheckins.length > 0) {
        // Protocol rate
        const protocolDays = recentCheckins.filter(c => c.sessionCompleted).length;
        setProtocolRate(Math.round((protocolDays / recentCheckins.length) * 100));

        // Check-in consistency (days checked in / 30)
        setCheckinConsistency(Math.round((recentCheckins.length / 30) * 100));
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const saveProfile = async () => {
    setIsSaving(true);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    try {
      const db = await getDatabase();
      const existing = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM user_profile LIMIT 1'
      );

      const now = new Date().toISOString();

      if (existing) {
        await db.runAsync(
          `UPDATE user_profile SET name = ?, age_range = ?, primary_goal = ?, updated_at = ?
           WHERE id = ?`,
          [name, ageRange, primaryGoal, now, existing.id]
        );
      } else {
        await db.runAsync(
          `INSERT INTO user_profile (id, name, age_range, primary_goal, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [generateId(), name, ageRange, primaryGoal, now, now]
        );
      }

      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to save profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Action bar - Save button only (Back is in nav header) */}
      <View style={styles.actionBar}>
        <Pressable
          onPress={saveProfile}
          disabled={isSaving}
          style={styles.saveButton}
        >
          <Text style={[styles.saveButtonText, isSaving && styles.saveButtonDisabled]}>
            {isSaving ? 'Saving...' : 'Save'}
          </Text>
        </Pressable>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Name Input */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300 }}
        >
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Name</Text>
            <TextInput
              style={styles.nameInput}
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor={colors.text.tertiary}
            />
          </View>
        </MotiView>

        {/* Age Range */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 50 }}
        >
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Age Range</Text>
            <View style={styles.optionsRow}>
              {AGE_RANGES.map((range) => (
                <Pressable
                  key={range}
                  onPress={() => setAgeRange(range)}
                  style={[
                    styles.optionButton,
                    ageRange === range && styles.optionButtonActive,
                  ]}
                >
                  <Text style={[
                    styles.optionText,
                    ageRange === range && styles.optionTextActive,
                  ]}>
                    {range}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </MotiView>

        {/* Primary Goal */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 100 }}
        >
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Primary Goal</Text>
            <View style={styles.goalsGrid}>
              {GOALS.map((goal) => (
                <Pressable
                  key={goal.value}
                  onPress={() => setPrimaryGoal(goal.value)}
                  style={[
                    styles.goalCard,
                    primaryGoal === goal.value && styles.goalCardActive,
                  ]}
                >
                  <Text style={styles.goalIcon}>{goal.icon}</Text>
                  <Text style={[
                    styles.goalLabel,
                    primaryGoal === goal.value && styles.goalLabelActive,
                  ]}>
                    {goal.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </MotiView>

        {/* Stats */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 300, delay: 150 }}
        >
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Stats</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{currentStreak}</Text>
                <Text style={styles.statLabel}>Current Streak</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{bestStreak}</Text>
                <Text style={styles.statLabel}>Best Streak</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{protocolRate}%</Text>
                <Text style={styles.statLabel}>30D Protocol</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{checkinConsistency}%</Text>
                <Text style={styles.statLabel}>Consistency</Text>
              </View>
            </View>
          </View>
        </MotiView>

        {/* Version info */}
        <View style={styles.versionSection}>
          <Text style={styles.versionText}>TESTOLITE v1.0</Text>
          <Text style={styles.versionSubtext}>Performance Tracker</Text>
        </View>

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
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  saveButton: {
    padding: spacing.xs,
  },
  saveButtonText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.accent.primary,
  },
  saveButtonDisabled: {
    color: colors.text.tertiary,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text.tertiary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nameInput: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  optionButton: {
    flex: 1,
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  optionButtonActive: {
    backgroundColor: colors.accent.primary,
    borderColor: colors.accent.primary,
  },
  optionText: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.secondary,
  },
  optionTextActive: {
    color: colors.text.primary,
  },
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  goalCard: {
    width: '48%',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  goalCardActive: {
    backgroundColor: colors.bg.tertiary,
    borderColor: colors.accent.primary,
  },
  goalIcon: {
    fontSize: 28,
    marginBottom: spacing.xs,
  },
  goalLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text.secondary,
  },
  goalLabelActive: {
    color: colors.text.primary,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  statValue: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    color: colors.text.primary,
  },
  statLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
  },
  versionSection: {
    alignItems: 'center',
    marginTop: spacing.xxl,
    paddingVertical: spacing.lg,
  },
  versionText: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.accent.primary,
    letterSpacing: 2,
  },
  versionSubtext: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
  },
  bottomPadding: {
    height: spacing.xxl,
  },
});

export default ProfileScreen;
