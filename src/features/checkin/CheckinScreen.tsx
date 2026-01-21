import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  Pressable,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Screen } from '../../shared/components/Screen';
import { Card } from '../../shared/components/Card';
import { Button } from '../../shared/components/Button';
import { SegmentedSlider } from '../../shared/components/SegmentedSlider';
import { colors, spacing, typography, radius, animation, fontFamily } from '../../shared/theme/tokens';
import { Score } from '../../domain/types';
import { Habit, HabitRecommendation, generateHabits, getTonightFollowup } from '../../domain/habits';
import { CheckinService } from '../../services/CheckinService';
import { HabitService } from '../../services/HabitService';

interface CheckinScreenProps {
  navigation: any;
}

export const CheckinScreen: React.FC<CheckinScreenProps> = ({ navigation }) => {
  const [energy, setEnergy] = useState<Score>(3);
  const [drive, setDrive] = useState<Score>(3);
  const [mood, setMood] = useState<Score>(3);
  const [sleepQuality, setSleepQuality] = useState<Score>(3);
  const [protocolDone, setProtocolDone] = useState(false);
  const [note, setNote] = useState('');
  const [noteExpanded, setNoteExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [canCheckIn, setCanCheckIn] = useState(true);

  // Coach Recap state
  const [showCoachRecap, setShowCoachRecap] = useState(false);
  const [generatedHabits, setGeneratedHabits] = useState<Habit[]>([]);

  const noteInputRef = useRef<TextInput>(null);
  const checkinService = new CheckinService();
  const habitService = new HabitService();

  useEffect(() => {
    checkCanCheckIn();
  }, []);

  const checkCanCheckIn = async () => {
    const allowed = await checkinService.canCheckInToday();
    setCanCheckIn(allowed);
    if (!allowed) {
      Alert.alert(
        'Already Checked In',
        'You have already completed your check-in for today.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    }
  };

  const handleSubmit = async () => {
    if (!canCheckIn) return;

    setLoading(true);
    try {
      await checkinService.submitCheckin({
        energy,
        drive,
        mood,
        motivation: mood, // Default motivation to mood for this screen
        sleepQuality,
        sessionCompleted: protocolDone,
        note: note.trim() || undefined,
      });

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      // Generate habits for coach recap
      const recentCheckins = await checkinService.getRecentCheckins(7);
      const today = new Date().toISOString().split('T')[0];
      const habits = generateHabits(recentCheckins, protocolDone, today);

      if (habits.length > 0) {
        setGeneratedHabits(habits);
        setShowCoachRecap(true);
      } else {
        // No habits to show, just go back
        Alert.alert(
          'Check-in Complete',
          'Your daily metrics have been recorded.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save check-in');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptHabits = async () => {
    // Generate and save habits
    await habitService.generateTodayHabits(protocolDone);
    setShowCoachRecap(false);
    navigation.goBack();
  };

  const handleSkipHabits = () => {
    setShowCoachRecap(false);
    navigation.goBack();
  };

  const handleToggleProtocol = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setProtocolDone(!protocolDone);
  };

  const handleNoteExpand = () => {
    setNoteExpanded(true);
    noteInputRef.current?.focus();
  };

  if (!canCheckIn) {
    return <Screen edges={['bottom']}><View /></Screen>;
  }

  return (
    <Screen edges={['bottom']} contentStyle={styles.screen}>
      {/* Header */}
      <MotiView
        from={{ opacity: 0, translateY: -10 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: 300 }}
      >
        <Text style={styles.title}>DAILY CHECK-IN</Text>
        <View style={styles.subtitleRow}>
          <Text style={styles.subtitle}>Log your status</Text>
          <View style={styles.timeBadge}>
            <Text style={styles.timeText}>~20s</Text>
          </View>
        </View>
      </MotiView>

      {/* Metrics Card */}
      <Card delay={50} style={styles.metricsCard}>
        <SegmentedSlider
          label="Energy Level"
          value={energy}
          onChange={setEnergy}
          lowLabel="Drained"
          highLabel="Peak"
        />

        <SegmentedSlider
          label="Drive & Motivation"
          value={drive}
          onChange={setDrive}
          lowLabel="Low"
          highLabel="Fired Up"
        />

        <SegmentedSlider
          label="Mood"
          value={mood}
          onChange={setMood}
          lowLabel="Down"
          highLabel="Great"
        />

        <SegmentedSlider
          label="Sleep Quality"
          value={sleepQuality}
          onChange={setSleepQuality}
          lowLabel="Poor"
          highLabel="Excellent"
        />
      </Card>

      {/* Protocol Toggle - Repurposed */}
      <Card delay={100}>
        <Pressable
          style={styles.toggleRow}
          onPress={handleToggleProtocol}
        >
          <View style={styles.toggleContent}>
            <Text style={styles.toggleLabel}>Protocol done today?</Text>
            <Text style={styles.toggleHint}>
              {protocolDone
                ? 'Great! This will count toward your streak.'
                : 'Did you complete your 12-minute session?'}
            </Text>
          </View>
          <AnimatedToggle active={protocolDone} onToggle={handleToggleProtocol} />
        </Pressable>
      </Card>

      {/* Note Section */}
      <Card delay={150}>
        <Pressable
          style={styles.noteHeader}
          onPress={handleNoteExpand}
        >
          <Text style={styles.noteLabel}>NOTES</Text>
          <Text style={styles.optionalBadge}>Optional</Text>
        </Pressable>

        <MotiView
          animate={{ height: noteExpanded ? 100 : 44 }}
          transition={{ type: 'timing', duration: 200 }}
        >
          <TextInput
            ref={noteInputRef}
            style={[
              styles.noteInput,
              noteExpanded && styles.noteInputExpanded,
            ]}
            value={note}
            onChangeText={setNote}
            placeholder="Any observations about today..."
            placeholderTextColor={colors.text.tertiary}
            multiline={noteExpanded}
            numberOfLines={noteExpanded ? 4 : 1}
            onFocus={() => setNoteExpanded(true)}
            onBlur={() => {
              if (!note.trim()) setNoteExpanded(false);
            }}
          />
        </MotiView>
      </Card>

      {/* Submit Section */}
      <MotiView
        from={{ opacity: 0, translateY: 20 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: 300, delay: 200 }}
        style={styles.submitSection}
      >
        <Button
          title="Submit Check-in"
          variant="urgency"
          size="lg"
          fullWidth
          onPress={handleSubmit}
          loading={loading}
          disabled={loading}
        />
        <Text style={styles.microcopy}>
          Saved locally. You can edit today anytime.
        </Text>
      </MotiView>

      {/* Coach Recap Modal */}
      <Modal
        visible={showCoachRecap}
        animationType="slide"
        transparent={true}
        onRequestClose={handleSkipHabits}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />

            <Text style={styles.modalTitle}>Coach Recap</Text>
            <Text style={styles.modalSubtitle}>
              Based on today's check-in, here's your lever:
            </Text>

            <ScrollView style={styles.habitsScroll}>
              {generatedHabits.map((habit, index) => (
                <View key={habit.id} style={styles.habitCard}>
                  <Text style={styles.habitTitle}>{habit.title}</Text>
                  <Text style={styles.habitWhy}>{habit.whyItMatters}</Text>
                  <View style={styles.habitActionBox}>
                    <Text style={styles.habitActionLabel}>ACTION</Text>
                    <Text style={styles.habitAction}>{habit.action}</Text>
                  </View>
                  <View style={styles.habitMeta}>
                    <Text style={styles.habitDifficulty}>{habit.difficulty}</Text>
                    <Text style={styles.habitTime}>{habit.estMinutes} min</Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            {generatedHabits.length > 0 && (
              <View style={styles.tonightCheck}>
                <Text style={styles.tonightLabel}>TONIGHT CHECK</Text>
                <Text style={styles.tonightQuestion}>
                  {getTonightFollowup(generatedHabits)}
                </Text>
              </View>
            )}

            <View style={styles.modalActions}>
              <Button
                title="Accept & Track"
                variant="urgency"
                fullWidth
                onPress={handleAcceptHabits}
              />
              <Pressable style={styles.skipBtn} onPress={handleSkipHabits}>
                <Text style={styles.skipBtnText}>Skip for now</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
};

// Animated Toggle Component
interface AnimatedToggleProps {
  active: boolean;
  onToggle: () => void;
}

const AnimatedToggle: React.FC<AnimatedToggleProps> = ({ active, onToggle }) => {
  const translateX = useSharedValue(active ? 22 : 2);
  const scale = useSharedValue(1);

  useEffect(() => {
    translateX.value = withSpring(active ? 22 : 2, animation.springBouncy);
  }, [active]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { scale: scale.value },
    ],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9, animation.springBouncy);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, animation.springBouncy);
  };

  return (
    <Pressable
      onPress={onToggle}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <View
        style={[
          styles.toggleTrack,
          active && styles.toggleTrackActive,
        ]}
      >
        <Animated.View
          style={[styles.toggleThumb, thumbStyle]}
        />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  screen: {
    paddingBottom: spacing.xl,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 26,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
  },
  timeBadge: {
    backgroundColor: colors.bg.tertiary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  timeText: {
    ...typography.caption,
    color: colors.tech.blue,
  },

  // Metrics Card
  metricsCard: {
    paddingBottom: spacing.sm,
  },

  // Toggle
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  toggleContent: {
    flex: 1,
    marginRight: spacing.md,
  },
  toggleLabel: {
    ...typography.bodyBold,
    color: colors.text.primary,
  },
  toggleHint: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  toggleTrack: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bg.elevated,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  toggleTrackActive: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.text.primary,
  },

  // Notes
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  noteLabel: {
    ...typography.label,
    color: colors.text.tertiary,
  },
  optionalBadge: {
    ...typography.caption,
    color: colors.text.tertiary,
    fontStyle: 'italic',
  },
  noteInput: {
    ...typography.body,
    color: colors.text.primary,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.default,
    height: 44,
  },
  noteInputExpanded: {
    height: 100,
    textAlignVertical: 'top',
  },

  // Submit
  submitSection: {
    marginTop: spacing.lg,
  },
  microcopy: {
    ...typography.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.bg.secondary,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing.lg,
    paddingTop: spacing.md,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border.default,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    ...typography.h1,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  modalSubtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginBottom: spacing.lg,
  },
  habitsScroll: {
    maxHeight: 300,
  },
  habitCard: {
    backgroundColor: colors.bg.tertiary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  habitTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  habitWhy: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  habitActionBox: {
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  habitActionLabel: {
    ...typography.label,
    color: colors.accent.primary,
    marginBottom: 4,
  },
  habitAction: {
    ...typography.body,
    color: colors.text.primary,
  },
  habitMeta: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  habitDifficulty: {
    ...typography.caption,
    color: colors.text.tertiary,
    textTransform: 'capitalize',
  },
  habitTime: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  tonightCheck: {
    backgroundColor: colors.bg.tertiary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent.primary,
  },
  tonightLabel: {
    ...typography.label,
    color: colors.accent.primary,
    marginBottom: spacing.xs,
  },
  tonightQuestion: {
    ...typography.body,
    color: colors.text.primary,
  },
  modalActions: {
    gap: spacing.sm,
  },
  skipBtn: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  skipBtnText: {
    ...typography.body,
    color: colors.text.tertiary,
  },
});
