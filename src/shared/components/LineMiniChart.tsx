import React, { memo, useMemo, useState } from 'react';
import { View, StyleSheet, Text, Pressable } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle, Line, Text as SvgText, Rect } from 'react-native-svg';
import { format, parseISO } from 'date-fns';
import { colors, typography, spacing, radius, fontFamily } from '../theme/tokens';

interface DataPoint {
  value: number;
  label?: string;
  date?: string;
  protocolDone?: boolean;
  hasData?: boolean; // For weekly mode - indicates if day has check-in data
}

interface LineMiniChartProps {
  data: DataPoint[];
  title: string;
  color?: string;
  height?: number;
  showRangeToggle?: boolean;
  range?: '7D' | '30D';
  onRangeChange?: (range: '7D' | '30D') => void;
  showAverage?: boolean;
  showDots?: boolean;
  unit?: string; // e.g., 'h' for hours, '' for 1-5 scale
  insight?: string; // Deterministic insight text
  weeklyMode?: boolean; // Weekly mode with Mon-Sun labels
}

export const LineMiniChart: React.FC<LineMiniChartProps> = memo(({
  data,
  title,
  color = colors.accent.primary,
  height = 140,
  showRangeToggle = false,
  range = '7D',
  onRangeChange,
  showAverage = true,
  showDots = true,
  unit = '',
  insight,
  weeklyMode = false,
}) => {
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const chartWidth = 300;
  const chartHeight = height - 60; // Room for labels + X-axis
  const padding = { top: 10, right: 15, bottom: 30, left: 15 };

  const { linePath, fillPath, points, average, best, worst } = useMemo(() => {
    if (!data || data.length < 2) {
      return { linePath: '', fillPath: '', points: [], average: 0, best: 0, worst: 0 };
    }

    // In weekly mode, filter out days with no data (value = 0) for stats
    // but keep all 7 points for positioning
    const dataWithValues = weeklyMode
      ? data.filter(d => d.hasData !== false && d.value > 0)
      : data;

    if (dataWithValues.length === 0) {
      // No data at all - return empty chart
      return { linePath: '', fillPath: '', points: [], average: 0, best: 0, worst: 0 };
    }

    const values = dataWithValues.map(d => d.value);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const valRange = maxVal - minVal || 1;
    const avg = values.reduce((sum, v) => sum + v, 0) / values.length;

    const innerWidth = chartWidth - padding.left - padding.right;
    const innerHeight = chartHeight - padding.top - padding.bottom;

    // In weekly mode, always use 7 points for consistent x-positioning
    const xPointCount = weeklyMode ? 7 : data.length;

    const pts = data.map((d, i) => ({
      x: padding.left + (i / (xPointCount - 1)) * innerWidth,
      y: d.value > 0
        ? padding.top + innerHeight - ((d.value - minVal) / valRange) * innerHeight
        : chartHeight - padding.bottom, // Place at bottom if no data
      value: d.value,
      label: d.label,
      date: d.date,
      protocolDone: d.protocolDone,
      hasData: d.hasData !== false && d.value > 0,
    }));

    // Create smooth curve, but only connect points that have data
    const pointsWithData = pts.filter(p => p.hasData);

    if (pointsWithData.length < 2) {
      // Not enough data points to draw a line
      return {
        linePath: '',
        fillPath: '',
        points: pts,
        average: avg,
        best: maxVal,
        worst: minVal,
      };
    }

    let lineD = `M ${pointsWithData[0].x} ${pointsWithData[0].y}`;
    for (let i = 1; i < pointsWithData.length; i++) {
      const prev = pointsWithData[i - 1];
      const curr = pointsWithData[i];
      const midX = (prev.x + curr.x) / 2;
      lineD += ` Q ${prev.x} ${prev.y} ${midX} ${(prev.y + curr.y) / 2}`;
    }
    lineD += ` L ${pointsWithData[pointsWithData.length - 1].x} ${pointsWithData[pointsWithData.length - 1].y}`;

    // Fill path
    const fillD = lineD +
      ` L ${pointsWithData[pointsWithData.length - 1].x} ${chartHeight - padding.bottom}` +
      ` L ${pointsWithData[0].x} ${chartHeight - padding.bottom} Z`;

    return {
      linePath: lineD,
      fillPath: fillD,
      points: pts,
      average: avg,
      best: maxVal,
      worst: minVal,
    };
  }, [data, chartWidth, chartHeight, weeklyMode]);

  // Generate X-axis labels based on range
  const xLabels = useMemo(() => {
    if (!data || data.length < 2) return [];

    // Weekly mode: always show Mon-Sun labels
    if (weeklyMode) {
      return data.map(d => d.label || '');
    }

    const is7D = range === '7D' || data.length <= 7;

    if (is7D) {
      // Show day names (Mon, Tue, etc.)
      return data.map((d, i) => {
        if (d.date) {
          try {
            return format(parseISO(d.date), 'EEE');
          } catch {
            return d.label || '';
          }
        }
        return d.label || '';
      });
    } else {
      // Show W1, W2, W3, W4 for 30D
      const labelInterval = Math.ceil(data.length / 4);
      return data.map((d, i) => {
        if (i % labelInterval === 0 || i === data.length - 1) {
          const weekNum = Math.floor(i / 7) + 1;
          return `W${weekNum}`;
        }
        return '';
      });
    }
  }, [data, range, weeklyMode]);

  const handlePointPress = (index: number) => {
    setSelectedPoint(selectedPoint === index ? null : index);
  };

  if (!data || data.length < 2) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <View style={[styles.emptyChart, { height: chartHeight }]}>
          <Text style={styles.emptyText}>Not enough data</Text>
        </View>
      </View>
    );
  }

  const selectedData = selectedPoint !== null ? points[selectedPoint] : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {showRangeToggle && onRangeChange && (
          <View style={styles.toggleContainer}>
            <Pressable
              style={[styles.toggleButton, range === '7D' && styles.toggleActive]}
              onPress={() => onRangeChange('7D')}
            >
              <Text style={[styles.toggleText, range === '7D' && styles.toggleTextActive]}>
                7D
              </Text>
            </Pressable>
            <Pressable
              style={[styles.toggleButton, range === '30D' && styles.toggleActive]}
              onPress={() => onRangeChange('30D')}
            >
              <Text style={[styles.toggleText, range === '30D' && styles.toggleTextActive]}>
                30D
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Tooltip */}
      {selectedData && (
        <View style={styles.tooltip}>
          <Text style={styles.tooltipDate}>
            {selectedData.date || selectedData.label || ''}
          </Text>
          <Text style={[styles.tooltipValue, { color }]}>
            {selectedData.value.toFixed(1)}{unit}
          </Text>
          {selectedData.protocolDone !== undefined && (
            <Text style={styles.tooltipProtocol}>
              Protocol: {selectedData.protocolDone ? '✓' : '✗'}
            </Text>
          )}
        </View>
      )}

      <Svg width={chartWidth} height={chartHeight}>
        <Defs>
          <LinearGradient id={`gradient-${title}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={color} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {/* Fill area */}
        <Path d={fillPath} fill={`url(#gradient-${title})`} />

        {/* Line */}
        <Path
          d={linePath}
          stroke={color}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* X-axis labels */}
        {points.map((point, index) => {
          const label = xLabels[index];
          if (!label) return null;

          // In weekly mode, always show all 7 labels
          // In other modes, only show some labels to avoid crowding
          const shouldShow = weeklyMode || data.length <= 7 || index % Math.ceil(data.length / 7) === 0 || index === data.length - 1;
          if (!shouldShow && data.length > 7) return null;

          return (
            <SvgText
              key={`label-${index}`}
              x={point.x}
              y={chartHeight - 5}
              fontSize={10}
              fill={point.hasData === false ? colors.text.disabled : colors.text.tertiary}
              textAnchor="middle"
              fontFamily={fontFamily.medium}
            >
              {label}
            </SvgText>
          );
        })}

        {/* Protocol done indicators */}
        {points.map((point, index) => {
          if (!point.protocolDone) return null;
          return (
            <Circle
              key={`protocol-${index}`}
              cx={point.x}
              cy={chartHeight - 20}
              r={3}
              fill={colors.success}
            />
          );
        })}

        {/* Dots (tappable) - skip points without data in weekly mode */}
        {showDots && points.map((point, index) => {
          // In weekly mode, don't show dots for days without data
          if (weeklyMode && !point.hasData) return null;

          return (
            <Circle
              key={index}
              cx={point.x}
              cy={point.y}
              r={selectedPoint === index ? 7 : (index === points.length - 1 ? 5 : 3)}
              fill={selectedPoint === index ? color : (index === points.length - 1 ? color : colors.bg.primary)}
              stroke={color}
              strokeWidth={selectedPoint === index ? 2 : (index === points.length - 1 ? 0 : 1.5)}
              onPress={() => handlePointPress(index)}
            />
          );
        })}

        {/* Invisible touch areas for better tap targets */}
        {points.map((point, index) => (
          <Rect
            key={`touch-${index}`}
            x={point.x - 15}
            y={point.y - 15}
            width={30}
            height={30}
            fill="transparent"
            onPress={() => handlePointPress(index)}
          />
        ))}
      </Svg>

      {/* Stats row */}
      {showAverage && (
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>AVG</Text>
            <Text style={[styles.statValue, { color }]}>{average.toFixed(1)}{unit}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>BEST</Text>
            <Text style={[styles.statValue, { color: colors.success }]}>{best.toFixed(1)}{unit}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>LOW</Text>
            <Text style={[styles.statValue, { color: colors.text.tertiary }]}>{worst.toFixed(1)}{unit}</Text>
          </View>
        </View>
      )}

      {/* Insight line */}
      {insight && (
        <View style={styles.insightRow}>
          <View style={[styles.insightDot, { backgroundColor: color }]} />
          <Text style={styles.insightText}>{insight}</Text>
        </View>
      )}
    </View>
  );
});

// Bar chart variant for protocol completions
interface BarChartProps {
  data: { completed: boolean; date: string }[];
  title: string;
  height?: number;
  showRangeToggle?: boolean;
  range?: '7D' | '30D';
  onRangeChange?: (range: '7D' | '30D') => void;
  weeklyMode?: boolean;
}

export const CompletionBarChart: React.FC<BarChartProps> = memo(({
  data,
  title,
  height = 100,
  showRangeToggle = false,
  range = '7D',
  onRangeChange,
  weeklyMode = false,
}) => {
  // In weekly mode, calculate rate out of 7 days
  const totalDays = weeklyMode ? 7 : data.length;
  const completedCount = data.filter(d => d.completed).length;
  const completionRate = totalDays > 0 ? completedCount / totalDays : 0;

  // Get day labels
  const getLabel = (date: string, index: number) => {
    // In weekly mode, use Mon-Sun labels
    if (weeklyMode) {
      const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      return dayLabels[index] || '';
    }
    try {
      return format(parseISO(date), 'EEE').charAt(0);
    } catch {
      return '';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {showRangeToggle && onRangeChange && (
          <View style={styles.toggleContainer}>
            <Pressable
              style={[styles.toggleButton, range === '7D' && styles.toggleActive]}
              onPress={() => onRangeChange('7D')}
            >
              <Text style={[styles.toggleText, range === '7D' && styles.toggleTextActive]}>
                7D
              </Text>
            </Pressable>
            <Pressable
              style={[styles.toggleButton, range === '30D' && styles.toggleActive]}
              onPress={() => onRangeChange('30D')}
            >
              <Text style={[styles.toggleText, range === '30D' && styles.toggleTextActive]}>
                30D
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={styles.barContainer}>
        {(weeklyMode ? data : data.slice(-14)).map((d, i) => (
          <View key={i} style={styles.barWrapper}>
            <View
              style={[
                styles.bar,
                {
                  backgroundColor: d.completed ? colors.success : colors.bg.elevated,
                  height: d.completed ? 32 : 16,
                },
              ]}
            />
            {(weeklyMode || data.length <= 7) && (
              <Text style={styles.barLabel}>{getLabel(d.date, i)}</Text>
            )}
          </View>
        ))}
      </View>

      <View style={styles.statsRow}>
        <Text style={styles.completionRate}>
          {weeklyMode
            ? `${completedCount}/7 days completed`
            : `${Math.round(completionRate * 100)}% completion rate`}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.label,
    color: colors.text.tertiary,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.sm,
    padding: 2,
  },
  toggleButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm - 2,
  },
  toggleActive: {
    backgroundColor: colors.accent.primary,
  },
  toggleText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.text.tertiary,
  },
  toggleTextActive: {
    color: colors.text.primary,
  },
  tooltip: {
    position: 'absolute',
    top: 40,
    right: spacing.md,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.default,
    zIndex: 10,
  },
  tooltipDate: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.text.tertiary,
    marginBottom: 2,
  },
  tooltipValue: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
  },
  tooltipProtocol: {
    fontFamily: fontFamily.regular,
    fontSize: 10,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  emptyChart: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg.tertiary,
    borderRadius: radius.md,
  },
  emptyText: {
    ...typography.small,
    color: colors.text.tertiary,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginBottom: 2,
  },
  statValue: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    gap: spacing.sm,
  },
  insightDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 5,
  },
  insightText: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 16,
  },
  barContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 50,
    gap: 4,
  },
  barWrapper: {
    flex: 1,
    alignItems: 'center',
    minWidth: 8,
  },
  bar: {
    width: '100%',
    borderRadius: 3,
  },
  barLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 9,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  completionRate: {
    ...typography.small,
    color: colors.text.secondary,
  },
});

LineMiniChart.displayName = 'LineMiniChart';
CompletionBarChart.displayName = 'CompletionBarChart';
