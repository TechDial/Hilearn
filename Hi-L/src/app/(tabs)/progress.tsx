import { View, Text, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/utils/store';
import { useTheme } from '@/utils/theme';
import { useTranslation, useLanguageStore } from '@/utils/i18n';
import { format, subDays, parseISO, eachDayOfInterval } from 'date-fns';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import Svg, { Text as SvgText, Line, Circle, Path, Rect, G } from 'react-native-svg';
import { Wand2, RefreshCcw, TrendingUp, HelpCircle } from 'lucide-react-native';
import { StudySession } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 48;
const LINE_CHART_HEIGHT = 160;
const BAR_CHART_HEIGHT = 180;

type Period = '7d' | '30d' | '90d';

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const tr = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const subjects = useStore((s) => s.subjects);
  const reviews = useStore((s) => s.reviews);
  const sessions = useStore((s) => s.sessions);
  const [period, setPeriod] = useState<Period>('30d');
  const [aiTips, setAiTips] = useState<string | null>(null);
  const [loadingTips, setLoadingTips] = useState(false);

  const generateAiTips = () => {
    setLoadingTips(true);
    setTimeout(() => {
      if (language === 'pt') {
        setAiTips('Dica da IA: Priorize a revisão de "Matemática", sua precisão recente caiu para 60%. Você tem 5 revisões agendadas para amanhã, tente distribuir o peso nas suas regras de frequência.');
      } else {
        setAiTips('AI Tip: Prioritize reviewing "Math", your recent accuracy dropped to 60%. You have 5 reviews scheduled for tomorrow, try spacing them out using frequency rules.');
      }
      setLoadingTips(false);
    }, 1500);
  };

  const periodDays = period === '7d' ? 7 : period === '30d' ? 30 : 90;
  const today = new Date();
  const startDate = subDays(today, periodDays - 1);
  const dateRange = eachDayOfInterval({ start: startDate, end: today });

  // --- Overall stats ---
  const totalCompleted = reviews.filter((r) => r.status === 'completed').length;
  const totalSkipped = reviews.filter((r) => r.status === 'skipped').length;
  const totalPending = reviews.filter((r) => r.status === 'pending').length;
  const totalSessions = sessions.length;
  const completionRate =
    totalCompleted + totalSkipped > 0
      ? Math.round((totalCompleted / (totalCompleted + totalSkipped)) * 100)
      : 0;

  // --- Streak ---
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = format(subDays(today, i), 'yyyy-MM-dd');
    const hasDone = reviews.some((r) => r.originalDate === d && r.status === 'completed');
    if (hasDone) streak++;
    else if (i > 0) break;
  }

  // --- Daily completions for line chart ---
  const dailyData = dateRange.map((date) => {
    const d = format(date, 'yyyy-MM-dd');
    const done = reviews.filter((r) => r.originalDate === d && r.status === 'completed').length;
    const total = reviews.filter((r) => r.originalDate === d && r.status !== 'pending').length;
    return { date: d, done, total };
  });

  const maxDaily = Math.max(...dailyData.map((d) => d.done), 1);

  const buildDailyActivityPath = () => {
    if (dailyData.length === 0) return '';
    const stepX = CHART_WIDTH / (dailyData.length - 1 || 1);
    return dailyData
      .map((d, i) => {
        const x = i * stepX;
        const y = LINE_CHART_HEIGHT - 20 - (d.done / maxDaily) * (LINE_CHART_HEIGHT - 40);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  // --- Helper to get accuracy stats and trend ---
  const getSubjectQuestionStats = (subId: string) => {
    const subSessions = sessions.filter((s) => s.subjectId === subId);
    const questionSessions = subSessions.filter(
      (s) => s.type === 'questions' && s.stats && s.stats.total > 0
    );
    const correct = questionSessions.reduce((acc, s) => acc + s.stats!.correct, 0);
    const total = questionSessions.reduce((acc, s) => acc + s.stats!.total, 0);
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : null;

    // Trend calculation
    const sorted = [...questionSessions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    let trend: 'rising' | 'falling' | 'stable' = 'stable';
    if (sorted.length >= 2) {
      const mid = Math.floor(sorted.length / 2);
      const firstHalf = sorted.slice(0, mid);
      const secondHalf = sorted.slice(mid);
      const acc1 = firstHalf.reduce((acc, s) => acc + (s.stats!.correct / s.stats!.total) * 100, 0) / firstHalf.length;
      const acc2 = secondHalf.reduce((acc, s) => acc + (s.stats!.correct / s.stats!.total) * 100, 0) / secondHalf.length;
      if (acc2 - acc1 > 2) trend = 'rising';
      else if (acc1 - acc2 > 2) trend = 'falling';
    }

    return { correct, total, accuracy, sessionCount: questionSessions.length, trend };
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 75) return '#10B981'; // Green
    if (accuracy >= 55) return '#F59E0B'; // Yellow
    return '#EF4444'; // Red
  };

  const getTrendBadge = (trend: 'rising' | 'falling' | 'stable') => {
    if (trend === 'rising') return { arrow: '↑', color: '#10B981', label: 'Rising' };
    if (trend === 'falling') return { arrow: '↓', color: '#EF4444', label: 'Falling' };
    return { arrow: '→', color: '#6B7280', label: 'Stable' };
  };

  // --- Overall Question Data Stats ---
  const allQuestionSessions = sessions.filter(
    (s) => s.type === 'questions' && s.stats && s.stats.total > 0
  );
  const hasQuestionData = allQuestionSessions.length > 0;

  const overallCorrect = allQuestionSessions.reduce((acc, s) => acc + s.stats!.correct, 0);
  const overallTotal = allQuestionSessions.reduce((acc, s) => acc + s.stats!.total, 0);
  const overallAccuracy = overallTotal > 0 ? Math.round((overallCorrect / overallTotal) * 100) : 0;

  // --- Per-subject statistics ---
  const subjectStats = subjects
    .map((sub) => {
      const subReviews = reviews.filter((r) => r.subjectId === sub.id);
      const completed = subReviews.filter((r) => r.status === 'completed').length;
      const skipped = subReviews.filter((r) => r.status === 'skipped').length;
      const pending = subReviews.filter((r) => r.status === 'pending').length;
      const total = completed + skipped + pending;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

      const qStats = getSubjectQuestionStats(sub.id);

      return {
        subject: sub,
        completed,
        skipped,
        pending,
        total,
        rate,
        avgAccuracy: qStats.accuracy,
        correctQuestions: qStats.correct,
        totalQuestions: qStats.total,
        questionSessionsCount: qStats.sessionCount,
        trend: qStats.trend,
        sessionCount: sessions.filter((s) => s.subjectId === sub.id).length,
      };
    })
    .sort((a, b) => b.completed - a.completed);

  const subjectsWithQuestionData = subjectStats.filter((s) => s.avgAccuracy !== null);

  // --- Line chart path: Accuracy Trend Over Time ---
  const chronologicalQuestionSessions = [...allQuestionSessions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const buildAccuracyTrendPath = () => {
    if (chronologicalQuestionSessions.length === 0) return '';
    const stepX = CHART_WIDTH / (chronologicalQuestionSessions.length - 1 || 1);
    return chronologicalQuestionSessions
      .map((s, i) => {
        const x = i * stepX;
        const acc = Math.round((s.stats!.correct / s.stats!.total) * 100);
        const y = LINE_CHART_HEIGHT - 20 - (acc / 100) * (LINE_CHART_HEIGHT - 40);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />

      <View
        style={{
          backgroundColor: t.headerBg,
          paddingHorizontal: 24,
          paddingVertical: 20,
          borderBottomWidth: 1,
          borderBottomColor: t.border,
        }}
      >
        <Text style={{ fontSize: 23, fontWeight: '800', color: t.text }}>{tr('progress.title')}</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Period selector */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: t.cardAlt,
            borderRadius: 12,
            padding: 4,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: t.border,
          }}
        >
          {(['7d', '30d', '90d'] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setPeriod(p)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: period === p ? t.accent : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: period === p ? '#FFFFFF' : t.textMuted,
                }}
              >
                {p === '7d' ? tr('progress.7days') : p === '30d' ? tr('progress.30days') : tr('progress.90days')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Summary cards */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: t.accent,
              borderRadius: 16,
              padding: 16,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#FFFFFF' }}>{streak}</Text>
            <Text style={{ fontSize: 11, color: '#DDD6FE', fontWeight: '600', marginTop: 4 }}>
              {tr('progress.dayStreak')}
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: t.green,
              borderRadius: 16,
              padding: 16,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#FFFFFF' }}>
              {completionRate}%
            </Text>
            <Text style={{ fontSize: 11, color: '#A7F3D0', fontWeight: '600', marginTop: 4 }}>
              {tr('progress.completion')}
            </Text>
          </View>
          {hasQuestionData && (
            <View
              style={{
                flex: 1,
                backgroundColor: getAccuracyColor(overallAccuracy),
                borderRadius: 16,
                padding: 16,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 28, fontWeight: '900', color: '#FFFFFF' }}>
                {overallAccuracy}%
              </Text>
              <Text style={{ fontSize: 11, color: '#FFFFFF', opacity: 0.8, fontWeight: '600', marginTop: 4, textAlign: 'center' }}>
                Overall Accuracy
              </Text>
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
          {[
            { label: tr('progress.completed'), value: totalCompleted },
            { label: tr('progress.totalSessions'), value: totalSessions },
            { label: tr('progress.pendingReviews'), value: totalPending },
          ].map((stat) => (
            <View
              key={stat.label}
              style={{
                flex: 1,
                backgroundColor: t.card,
                borderRadius: 14,
                padding: 14,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <Text style={{ fontSize: 22, fontWeight: '900', color: t.text }}>{stat.value}</Text>
              <Text
                style={{
                  fontSize: 10,
                  color: t.textMuted,
                  fontWeight: '600',
                  marginTop: 3,
                  textAlign: 'center',
                }}
              >
                {stat.label}
              </Text>
            </View>
          ))}
        </View>

        {/* ==================================================== */}
        {/* NEW QUESTION PERFORMANCE GRAPHICS SECTION           */}
        {/* ==================================================== */}
        {hasQuestionData && (
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Question Performance
            </Text>

            {/* 1. Accuracy by Subject - Horizontal Bar Chart */}
            <View
              style={{
                backgroundColor: t.card,
                borderRadius: 20,
                padding: 20,
                marginBottom: 14,
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 16 }}>
                Accuracy by Subject
              </Text>
              <View style={{ gap: 14 }}>
                {subjectsWithQuestionData.map(({ subject, avgAccuracy, correctQuestions, totalQuestions, trend }) => {
                  const accColor = getAccuracyColor(avgAccuracy!);
                  const trendBadge = getTrendBadge(trend);

                  return (
                    <View key={subject.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {/* Subject info */}
                      <Text
                        style={{ fontSize: 13, fontWeight: '600', color: t.text, width: 80 }}
                        numberOfLines={1}
                      >
                        {subject.name}
                      </Text>

                      {/* Bar wrapper */}
                      <View style={{ flex: 1, height: 16, backgroundColor: t.cardAlt, borderRadius: 8, overflow: 'hidden', marginHorizontal: 8 }}>
                        <View
                          style={{
                            width: `${avgAccuracy}%`,
                            height: '100%',
                            backgroundColor: accColor,
                            borderRadius: 8,
                          }}
                        />
                      </View>

                      {/* Stats and Trend */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, width: 70, justifyContent: 'flex-end' }}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: accColor }}>
                          {avgAccuracy}%
                        </Text>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: trendBadge.color }}>
                          {trendBadge.arrow}
                        </Text>
                        <Text style={{ fontSize: 9, color: t.textFaint }}>
                          ({correctQuestions}/{totalQuestions})
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* 2. Accuracy Trend Over Time - Line Chart */}
            <View
              style={{
                backgroundColor: t.card,
                borderRadius: 20,
                padding: 20,
                marginBottom: 14,
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 16 }}>
                Accuracy Trend Over Time
              </Text>
              <Svg width={CHART_WIDTH} height={LINE_CHART_HEIGHT}>
                {/* Underlay grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
                  const y = LINE_CHART_HEIGHT - 20 - frac * (LINE_CHART_HEIGHT - 40);
                  return (
                    <Line
                      key={i}
                      x1={0}
                      y1={y}
                      x2={CHART_WIDTH}
                      y2={y}
                      stroke={t.border}
                      strokeWidth={1}
                    />
                  );
                })}

                {/* 75% threshold dashed line */}
                <Line
                  x1={0}
                  y1={LINE_CHART_HEIGHT - 20 - 0.75 * (LINE_CHART_HEIGHT - 40)}
                  x2={CHART_WIDTH}
                  y2={LINE_CHART_HEIGHT - 20 - 0.75 * (LINE_CHART_HEIGHT - 40)}
                  stroke="#10B981"
                  strokeWidth={1.5}
                  strokeDasharray="4,4"
                />
                <SvgText
                  x={10}
                  y={LINE_CHART_HEIGHT - 25 - 0.75 * (LINE_CHART_HEIGHT - 40)}
                  fontSize={9}
                  fontWeight="bold"
                  fill="#10B981"
                >
                  75% Threshold
                </SvgText>

                {/* Line Path */}
                {chronologicalQuestionSessions.length >= 2 && (
                  <Path
                    d={buildAccuracyTrendPath()}
                    stroke={t.accent}
                    strokeWidth={2}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Session Dots */}
                {chronologicalQuestionSessions.map((session, i) => {
                  const stepX = CHART_WIDTH / (chronologicalQuestionSessions.length - 1 || 1);
                  const x = i * stepX;
                  const acc = Math.round((session.stats!.correct / session.stats!.total) * 100);
                  const y = LINE_CHART_HEIGHT - 20 - (acc / 100) * (LINE_CHART_HEIGHT - 40);
                  const sub = subjects.find((s) => s.id === session.subjectId);

                  return (
                    <Circle
                      key={session.id}
                      cx={x}
                      cy={y}
                      r={5}
                      fill={sub?.color || t.accent}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  );
                })}
              </Svg>
            </View>

            {/* 3. Accuracy Comparison - Vertical Bar Chart */}
            <View
              style={{
                backgroundColor: t.card,
                borderRadius: 20,
                padding: 20,
                marginBottom: 14,
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 20 }}>
                Accuracy Comparison
              </Text>
              <Svg width={CHART_WIDTH} height={BAR_CHART_HEIGHT}>
                {/* Horizontal grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
                  const y = BAR_CHART_HEIGHT - 30 - frac * (BAR_CHART_HEIGHT - 50);
                  return (
                    <G key={i}>
                      <Line
                        x1={30}
                        y1={y}
                        x2={CHART_WIDTH}
                        y2={y}
                        stroke={t.border}
                        strokeWidth={1}
                      />
                      <SvgText
                        x={25}
                        y={y + 4}
                        fontSize={9}
                        fill={t.textFaint}
                        textAnchor="end"
                      >
                        {Math.round(frac * 100)}%
                      </SvgText>
                    </G>
                  );
                })}

                {/* Side-by-side vertical bars */}
                {subjectsWithQuestionData.map(({ subject, avgAccuracy }, idx) => {
                  const barWidth = 30;
                  const gap = (CHART_WIDTH - 40) / subjectsWithQuestionData.length;
                  const x = 40 + idx * gap;
                  const yVal = (avgAccuracy! / 100) * (BAR_CHART_HEIGHT - 50);
                  const y = BAR_CHART_HEIGHT - 30 - yVal;

                  return (
                    <G key={subject.id}>
                      {/* The Bar */}
                      <Rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={yVal}
                        fill={subject.color}
                        rx={4}
                      />
                      {/* Accuracy text above bar */}
                      <SvgText
                        x={x + barWidth / 2}
                        y={y - 6}
                        fontSize={10}
                        fontWeight="bold"
                        fill={t.text}
                        textAnchor="middle"
                      >
                        {avgAccuracy}%
                      </SvgText>
                      {/* Subject Name abbreviation below bar */}
                      <SvgText
                        x={x + barWidth / 2}
                        y={BAR_CHART_HEIGHT - 12}
                        fontSize={9}
                        fill={t.textMuted}
                        textAnchor="middle"
                      >
                        {subject.name.slice(0, 4)}
                      </SvgText>
                    </G>
                  );
                })}
              </Svg>
            </View>
          </View>
        )}

        {/* Daily activity line chart */}
        <View
          style={{
            backgroundColor: t.card,
            borderRadius: 20,
            padding: 20,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: t.border,
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 16 }}>
            {tr('progress.dailyActivity')}
          </Text>
          {dailyData.every((d) => d.done === 0) ? (
            <View
              style={{ height: LINE_CHART_HEIGHT, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 13, color: t.textFaint }}>
                No reviews completed in this period
              </Text>
            </View>
          ) : (
            <Svg width={CHART_WIDTH} height={LINE_CHART_HEIGHT}>
              {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
                const y = LINE_CHART_HEIGHT - 20 - frac * (LINE_CHART_HEIGHT - 40);
                return (
                  <Line
                    key={i}
                    x1={0}
                    y1={y}
                    x2={CHART_WIDTH}
                    y2={y}
                    stroke={t.border}
                    strokeWidth={1}
                  />
                );
              })}
              <Path
                d={buildDailyActivityPath()}
                stroke={t.accent}
                strokeWidth={2.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {dailyData
                .filter((_, i) => i % Math.ceil(dailyData.length / 10) === 0)
                .map((d) => {
                  const fullIdx = dailyData.indexOf(d);
                  const stepX = CHART_WIDTH / (dailyData.length - 1 || 1);
                  const x = fullIdx * stepX;
                  const y = LINE_CHART_HEIGHT - 20 - (d.done / maxDaily) * (LINE_CHART_HEIGHT - 40);
                  return <Circle key={fullIdx} cx={x} cy={y} r={4} fill={t.accent} />;
                })}
              {dailyData
                .filter(
                  (_, i) =>
                    i === 0 || i === Math.floor(dailyData.length / 2) || i === dailyData.length - 1
                )
                .map((d) => {
                  const idx = dailyData.indexOf(d);
                  const stepX = CHART_WIDTH / (dailyData.length - 1 || 1);
                  const x = idx * stepX;
                  return (
                    <SvgText
                      key={idx}
                      x={x}
                      y={LINE_CHART_HEIGHT - 2}
                      fontSize={10}
                      fill={t.textFaint}
                      textAnchor="middle"
                    >
                      {format(parseISO(d.date), 'MMM d')}
                    </SvgText>
                  );
                })}
            </Svg>
          )}
        </View>

        {/* Per-subject progress bars */}
        <View
          style={{
            backgroundColor: t.card,
            borderRadius: 20,
            padding: 20,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: t.border,
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 16 }}>
            {tr('progress.subjectBreakdown')}
          </Text>
          {subjectStats.length === 0 ? (
            <Text
              style={{ fontSize: 13, color: t.textFaint, textAlign: 'center', paddingVertical: 16 }}
            >
              {tr('progress.noData')}
            </Text>
          ) : (
            <View style={{ gap: 16 }}>
              {subjectStats.map(({ subject, completed, total, rate }) => (
                <View key={subject.id}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 6,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: subject.color,
                        }}
                      />
                      <Text
                        style={{ fontSize: 13, fontWeight: '600', color: t.text, flex: 1 }}
                        numberOfLines={1}
                      >
                        {subject.name}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: t.textMuted }}>
                      {completed}/{total}
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 9,
                      backgroundColor: t.cardAlt,
                      borderRadius: 5,
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        width: `${rate}%`,
                        height: '100%',
                        backgroundColor: subject.color,
                        borderRadius: 5,
                      }}
                    />
                  </View>
                  <Text style={{ fontSize: 10, color: t.textFaint, marginTop: 2 }}>{rate}%</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Subject detail cards */}
        <Text
          style={{
            fontSize: 14,
            fontWeight: '700',
            color: t.textMuted,
            marginBottom: 10,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          {tr('progress.subjectBreakdown')}
        </Text>
        <View style={{ gap: 10 }}>
          {subjectStats.map(
            ({
              subject,
              completed,
              skipped,
              pending,
              rate,
              avgAccuracy,
              correctQuestions,
              totalQuestions,
              questionSessionsCount,
              trend,
              sessionCount,
            }) => (
              <View
                key={subject.id}
                style={{
                  backgroundColor: t.card,
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: t.border,
                  borderLeftWidth: 4,
                  borderLeftColor: subject.color,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: subject.color,
                      marginRight: 10,
                    }}
                  />
                  <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: t.text }}>
                    {subject.name}
                  </Text>
                  <View
                    style={{
                      backgroundColor: subject.color + '25',
                      borderRadius: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '800', color: subject.color }}>
                      {rate}%
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginBottom: avgAccuracy !== null ? 12 : 0 }}>
                  {[
                    { label: tr('common.done'), value: completed, color: t.green },
                    { label: tr('common.skip'), value: skipped, color: t.amber },
                    { label: tr('today.pending'), value: pending, color: t.textMuted },
                    { label: tr('subjects.sessions'), value: sessionCount, color: '#3B82F6' },
                  ].map((stat) => (
                    <View key={stat.label} style={{ alignItems: 'center', minWidth: 44 }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: stat.color }}>
                        {stat.value}
                      </Text>
                      <Text
                        style={{
                          fontSize: 9,
                          color: t.textFaint,
                          fontWeight: '600',
                          textTransform: 'uppercase',
                        }}
                      >
                        {stat.label}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* DEDICATED QUESTIONS SECTION */}
                {avgAccuracy !== null && (
                  <View
                    style={{
                      borderTopWidth: 1,
                      borderTopColor: t.border,
                      paddingTop: 12,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <HelpCircle size={14} color={t.textMuted} />
                        <Text style={{ fontSize: 12, fontWeight: '600', color: t.textMuted }}>
                          Questions Stats ({questionSessionsCount} sessions)
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: getTrendBadge(trend).color + '15',
                          borderRadius: 6,
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '700', color: getTrendBadge(trend).color }}>
                          {getTrendBadge(trend).arrow} {getTrendBadge(trend).label}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={{ fontSize: 24, fontWeight: '900', color: getAccuracyColor(avgAccuracy) }}>
                        {avgAccuracy}%
                      </Text>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text style={{ fontSize: 10, color: t.textFaint }}>Accuracy Ratio</Text>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: t.textMuted }}>
                            {correctQuestions}/{totalQuestions}
                          </Text>
                        </View>
                        <View style={{ height: 6, backgroundColor: t.cardAlt, borderRadius: 3, overflow: 'hidden' }}>
                          <View
                            style={{
                              width: `${avgAccuracy}%`,
                              height: '100%',
                              backgroundColor: getAccuracyColor(avgAccuracy),
                              borderRadius: 3,
                            }}
                          />
                        </View>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )
          )}
        </View>

        {/* Recent sessions */}
        {sessions.length > 0 && (
          <View style={{ marginTop: 18 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('subjects.sessions')}
            </Text>
            <View style={{ gap: 8 }}>
              {[...sessions]
                .reverse()
                .slice(0, 10)
                .map((session) => {
                  const subject = subjects.find((s) => s.id === session.subjectId);
                  const accuracy =
                    session.stats && session.stats.total > 0
                      ? Math.round((session.stats.correct / session.stats.total) * 100)
                      : null;
                  return (
                    <View
                      key={session.id}
                      style={{
                        backgroundColor: t.card,
                        borderRadius: 13,
                        padding: 14,
                        borderWidth: 1,
                        borderColor: t.border,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: subject?.color || t.textFaint,
                            marginRight: 8,
                          }}
                        />
                        <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: t.text }}>
                          {subject?.name || 'Unknown'}
                        </Text>
                        <Text style={{ fontSize: 11, color: t.textFaint }}>{session.date}</Text>
                      </View>
                      <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 8 }}>
                        {session.topic}
                      </Text>

                      {/* Accuracy badge & mini bar for question sessions */}
                      {session.type === 'questions' && accuracy !== null && (
                        <View style={{ marginBottom: 8 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <Text style={{ fontSize: 10, color: t.textFaint }}>Session Accuracy</Text>
                            <Text style={{ fontSize: 10, fontWeight: '700', color: getAccuracyColor(accuracy) }}>
                              {session.stats!.correct}/{session.stats!.total} ({accuracy}%)
                            </Text>
                          </View>
                          <View style={{ height: 4, backgroundColor: t.cardAlt, borderRadius: 2, overflow: 'hidden' }}>
                            <View
                              style={{
                                width: `${accuracy}%`,
                                height: '100%',
                                backgroundColor: getAccuracyColor(accuracy),
                                borderRadius: 2,
                              }}
                            />
                          </View>
                        </View>
                      )}

                      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                        <View
                          style={{
                            backgroundColor:
                              session.type === 'theory' ? t.accentLight : t.amberLight,
                            borderRadius: 5,
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '700',
                              color: session.type === 'theory' ? t.accentText : t.amberText,
                            }}
                          >
                            {session.type === 'theory' ? tr('common.theory') : tr('common.questions')}
                          </Text>
                        </View>
                        {session.duration && (
                          <View
                            style={{
                              backgroundColor: t.greenLight,
                              borderRadius: 5,
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '700', color: t.greenText }}>
                              {session.duration}min
                            </Text>
                          </View>
                        )}
                        {accuracy !== null && (
                          <View
                            style={{
                              backgroundColor: getAccuracyColor(accuracy) + '15',
                              borderRadius: 5,
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '700', color: getAccuracyColor(accuracy) }}>
                              {accuracy}% Score
                            </Text>
                          </View>
                        )}
                        {(session.tags || []).slice(0, 2).map((tag) => (
                          <View
                            key={tag}
                            style={{
                              backgroundColor: t.cardAlt,
                              borderRadius: 5,
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                              borderWidth: 1,
                              borderColor: t.border,
                            }}
                          >
                            <Text style={{ fontSize: 10, color: t.textMuted }}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })}
            </View>
          </View>
        )}

        {/* AI Study Tips */}
        <View style={{ marginTop: 24, marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '700',
                color: t.textMuted,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('progress.aiTipsTitle')}
            </Text>
            {aiTips && (
              <TouchableOpacity onPress={generateAiTips} style={{ padding: 4 }}>
                <RefreshCcw size={16} color={t.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <View
            style={{
              backgroundColor: t.accent + '15',
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: t.accent + '30',
            }}
          >
            {!aiTips && !loadingTips ? (
              <TouchableOpacity
                onPress={generateAiTips}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  paddingVertical: 12,
                }}
              >
                <Wand2 size={20} color={t.accent} />
                <Text style={{ fontSize: 16, fontWeight: '700', color: t.accent }}>
                  {tr('progress.getAiTips')}
                </Text>
              </TouchableOpacity>
            ) : loadingTips ? (
              <View style={{ paddingVertical: 12, alignItems: 'center' }}>
                <ActivityIndicator color={t.accent} />
              </View>
            ) : (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Wand2 size={20} color={t.accent} style={{ marginTop: 2 }} />
                <Text style={{ flex: 1, fontSize: 15, color: t.text, lineHeight: 22 }}>
                  {aiTips}
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
