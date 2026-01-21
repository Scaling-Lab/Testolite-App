import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import Svg, { Path, Circle, Line, Rect, Defs, LinearGradient, Stop, G, Text as SvgText } from 'react-native-svg';
import { MotiView } from 'moti';
import { colors, spacing, radius, fontFamily, typography } from '../theme/tokens';
import { format, parseISO, getDay } from 'date-fns';

interface DataPoint {
  value: number;
  date: string; // YYYY-MM-DD
  protocolDone?: boolean;
}

interface InteractiveChartProps {
  data: DataPoint[];
  title: string;
  color: string;
  height?: number;
  range: '7D' | '30D';
  insight?: string;
}

interface TooltipData {
  x: number;
  y: number;
  value: number;
  date: string;
  protocolDone: boolean;
}

// Visual stat gauge component
const StatGauge: React.FC<{
  label: string;
  value: number;
  max?: number;
  color: string;
}> = ({ label, value, max = 5, color }) => {
  const percentage = (value / max) * 100;

  return (
    <View style={styles.statGauge}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.gaugeContainer}>
        <View style={styles.gaugeTrack}>
          <View
            style={[
              styles.gaugeFill,
              { width: `${percentage}%`, backgroundColor: color },
            ]}
          />
        </View>
        <Text style={[styles.statValue, { color }]}>{value.toFixed(1)}</Text>
      </View>
    </View>
  );
};

export const InteractiveChart: React.FC<InteractiveChartProps> = ({
  data,
  title,
  color,
  height = 160,
  range,
  insight,
}) => {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  const chartWidth = 300;
  const chartHeight = height - 60; // Leave room for labels and stats
  const padding = { top: 15, right: 15, bottom: 35, left: 15 };

  const { linePath, fillPath, points, stats, xLabels } = useMemo(() => {
    if (!data || data.length < 2) {
      return {
        linePath: '',
        fillPath: '',
        points: [],
        stats: { avg: 0, best: 0, worst: 0 },
        xLabels: [],
      };
    }

    const values = data.map((d) => d.value);
    const minVal = Math.min(...values, 1);
    const maxVal = Math.max(...values, 5);
    const rangeVal = maxVal - minVal || 1;

    const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
    const best = Math.max(...values);
    const worst = Math.min(...values);

    const innerWidth = chartWidth - padding.left - padding.right;
    const innerHeight = chartHeight - padding.top - padding.bottom;

    const pts = data.map((d, i) => ({
      x: padding.left + (i / (data.length - 1)) * innerWidth,
      y: padding.top + innerHeight - ((d.value - minVal) / rangeVal) * innerHeight,
      value: d.value,
      date: d.date,
      protocolDone: d.protocolDone || false,
    }));

    // Create smooth bezier curve
    let lineD = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const cpx = (prev.x + curr.x) / 2;
      lineD += ` C ${cpx} ${prev.y}, ${cpx} ${curr.y}, ${curr.x} ${curr.y}`;
    }

    // Fill path
    const fillD =
      lineD +
      ` L ${pts[pts.length - 1].x} ${chartHeight - padding.bottom}` +
      ` L ${pts[0].x} ${chartHeight - padding.bottom} Z`;

    // Generate X-axis labels
    let labels: Array<{ text: string; x: number }> = [];
    if (range === '7D') {
      // Show day names for 7D
      labels = pts.map((p, i) => {
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dayIndex = getDay(parseISO(p.date));
        return { text: dayNames[dayIndex], x: p.x };
      });
    } else {
      // Show week markers for 30D
      const weekInterval = Math.floor(pts.length / 4);
      for (let i = 0; i < 4; i++) {
        const idx = Math.min(i * weekInterval, pts.length - 1);
        labels.push({ text: `W${i + 1}`, x: pts[idx].x });
      }
    }

    return {
      linePath: lineD,
      fillPath: fillD,
      points: pts,
      stats: { avg, best, worst },
      xLabels: labels,
    };
  }, [data, chartWidth, chartHeight, range]);

  const handlePointPress = (point: typeof points[0]) => {
    setTooltip({
      x: point.x,
      y: point.y,
      value: point.value,
      date: point.date,
      protocolDone: point.protocolDone,
    });
  };

  const closeTooltip = () => setTooltip(null);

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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>

      {/* Chart */}
      <Pressable onPress={closeTooltip}>
        <Svg width={chartWidth} height={chartHeight}>
          <Defs>
            <LinearGradient id={`grad-${title}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={color} stopOpacity="0.3" />
              <Stop offset="100%" stopColor={color} stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* Grid lines */}
          {[1, 2, 3, 4, 5].map((val) => {
            const y =
              padding.top +
              (chartHeight - padding.top - padding.bottom) -
              ((val - 1) / 4) * (chartHeight - padding.top - padding.bottom);
            return (
              <Line
                key={val}
                x1={padding.left}
                x2={chartWidth - padding.right}
                y1={y}
                y2={y}
                stroke={colors.border.subtle}
                strokeWidth={0.5}
                strokeDasharray="4,4"
              />
            );
          })}

          {/* Fill area */}
          <Path d={fillPath} fill={`url(#grad-${title})`} />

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
          {xLabels.map((label, i) => (
            <SvgText
              key={i}
              x={label.x}
              y={chartHeight - 8}
              fill={colors.text.tertiary}
              fontSize={10}
              fontFamily={fontFamily.regular}
              textAnchor="middle"
            >
              {label.text}
            </SvgText>
          ))}

          {/* Data points */}
          {points.map((point, index) => (
            <G key={index}>
              {/* Protocol indicator dot under point */}
              {point.protocolDone && (
                <Circle
                  cx={point.x}
                  cy={chartHeight - padding.bottom + 12}
                  r={3}
                  fill={colors.success}
                />
              )}
              {/* Missing data indicator */}
              {!data[index] && (
                <Rect
                  x={point.x - 2}
                  y={chartHeight - padding.bottom + 10}
                  width={4}
                  height={4}
                  fill={colors.text.tertiary}
                  opacity={0.3}
                />
              )}
              {/* Point circle */}
              <Circle
                cx={point.x}
                cy={point.y}
                r={index === points.length - 1 ? 6 : 4}
                fill={
                  tooltip?.date === point.date
                    ? color
                    : index === points.length - 1
                    ? color
                    : colors.bg.primary
                }
                stroke={color}
                strokeWidth={index === points.length - 1 ? 0 : 2}
                onPress={() => handlePointPress(point)}
              />
            </G>
          ))}

          {/* Tooltip */}
          {tooltip && (
            <G>
              <Rect
                x={Math.max(10, Math.min(tooltip.x - 50, chartWidth - 110))}
                y={Math.max(5, tooltip.y - 55)}
                width={100}
                height={50}
                rx={8}
                fill={colors.bg.elevated}
                stroke={colors.border.default}
                strokeWidth={1}
              />
              <SvgText
                x={Math.max(60, Math.min(tooltip.x, chartWidth - 60))}
                y={Math.max(20, tooltip.y - 38)}
                fill={colors.text.primary}
                fontSize={12}
                fontFamily={fontFamily.semiBold}
                textAnchor="middle"
              >
                {format(parseISO(tooltip.date), 'MMM d')}
              </SvgText>
              <SvgText
                x={Math.max(60, Math.min(tooltip.x, chartWidth - 60))}
                y={Math.max(36, tooltip.y - 22)}
                fill={color}
                fontSize={16}
                fontFamily={fontFamily.bold}
                textAnchor="middle"
              >
                {tooltip.value}/5
              </SvgText>
              <SvgText
                x={Math.max(60, Math.min(tooltip.x, chartWidth - 60))}
                y={Math.max(50, tooltip.y - 8)}
                fill={tooltip.protocolDone ? colors.success : colors.text.tertiary}
                fontSize={10}
                fontFamily={fontFamily.regular}
                textAnchor="middle"
              >
                {tooltip.protocolDone ? 'Protocol ✓' : 'No protocol'}
              </SvgText>
            </G>
          )}
        </Svg>
      </Pressable>

      {/* Stats gauges */}
      <View style={styles.statsRow}>
        <StatGauge label="AVG" value={stats.avg} color={color} />
        <StatGauge label="BEST" value={stats.best} color={colors.success} />
        <StatGauge label="LOW" value={stats.worst} color={colors.text.tertiary} />
      </View>

      {/* Micro-insight */}
      {insight && (
        <View style={styles.insightContainer}>
          <View style={[styles.insightDot, { backgroundColor: color }]} />
          <Text style={styles.insightText}>{insight}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.label,
    color: colors.text.tertiary,
    marginBottom: spacing.sm,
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
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    gap: spacing.sm,
  },
  statGauge: {
    flex: 1,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.tertiary,
    marginBottom: 4,
  },
  gaugeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  gaugeTrack: {
    flex: 1,
    height: 6,
    backgroundColor: colors.bg.elevated,
    borderRadius: 3,
    overflow: 'hidden',
  },
  gaugeFill: {
    height: '100%',
    borderRadius: 3,
  },
  statValue: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    minWidth: 28,
    textAlign: 'right',
  },
  insightContainer: {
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
    ...typography.small,
    color: colors.text.secondary,
    flex: 1,
    fontStyle: 'italic',
  },
});
