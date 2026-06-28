import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/utils/store';
import { useTheme, useThemeStore } from '@/utils/theme';
import { useTranslation } from '@/utils/i18n';
import { format, addDays } from 'date-fns';
import {
  CheckCircle,
  XCircle,
  Plus,
  BookOpen,
  ChevronDown,
  ChevronUp,
  X,
  Settings,
  Moon,
  Sun,
  Clock,
} from 'lucide-react-native';
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';

type StudyType = 'theory' | 'questions';
const STUDY_TYPE_KEYS: { key: string; value: StudyType }[] = [
  { key: 'common.theory', value: 'theory' },
  { key: 'common.questions', value: 'questions' },
];
const DAY_KEYS = [
  { key: 'days.sun', value: 0 },
  { key: 'days.mon', value: 1 },
  { key: 'days.tue', value: 2 },
  { key: 'days.wed', value: 3 },
  { key: 'days.thu', value: 4 },
  { key: 'days.fri', value: 5 },
  { key: 'days.sat', value: 6 },
];

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const tr = useTranslation();
  const isDark = useThemeStore((s) => s.isDark);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const subjects = useStore((s) => s.subjects);
  const reviews = useStore((s) => s.reviews);
  const sessions = useStore((s) => s.sessions);
  const settings = useStore((s) => s.settings);
  const completeReview = useStore((s) => s.completeReview);
  const skipReview = useStore((s) => s.skipReview);
  const rescheduleReview = useStore((s) => s.rescheduleReview);
  const addSession = useStore((s) => s.addSession);
  const updateSettings = useStore((s) => s.updateSettings);
  const resetApp = useStore((s) => s.resetApp);

  const today = format(new Date(), 'yyyy-MM-dd');
  const todayPending = reviews.filter((r) => r.originalDate === today && r.status === 'pending');
  const todayDone = reviews.filter(
    (r) => r.originalDate === today && (r.status === 'completed' || r.status === 'skipped')
  );
  const missedReviews = reviews
    .filter((r) => r.status === 'pending' && r.originalDate < today)
    .slice(0, 5);
  const getSubject = (id: string) => subjects.find((s) => s.id === id);

  // log session state
  const [logModal, setLogModal] = useState(false);
  const [logPlanId, setLogPlanId] = useState<string | null>(null);
  const [logSubjectId, setLogSubjectId] = useState('');
  const [logTopic, setLogTopic] = useState('');
  const [logType, setLogType] = useState<StudyType>('theory');
  const [logDuration, setLogDuration] = useState('');
  const [logTotal, setLogTotal] = useState('');
  const [logCorrect, setLogCorrect] = useState('');
  const [logNotes, setLogNotes] = useState('');
  const [logTags, setLogTags] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [showMissed, setShowMissed] = useState(false);

  // complete review state
  const [completeModal, setCompleteModal] = useState(false);
  const [completingId, setCompletingId] = useState('');
  const [perfType, setPerfType] = useState<StudyType>('theory');
  const [perfDuration, setPerfDuration] = useState('');
  const [perfTotal, setPerfTotal] = useState('');
  const [perfCorrect, setPerfCorrect] = useState('');

  // settings modal state
  const [settingsModal, setSettingsModal] = useState(false);
  const [sName, setSName] = useState('');
  const [sLimit, setSLimit] = useState('3');
  const [sStart, setSStart] = useState('');
  const [sEnd, setSEnd] = useState('');
  const [sStudyDays, setSStudyDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [sReviewAnyDay, setSReviewAnyDay] = useState(true);
  const [sSaved, setSSaved] = useState(false);

  // reschedule modal state
  const [rescheduleModal, setRescheduleModal] = useState(false);
  const [rescheduleId, setRescheduleId] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState('');

  const openReschedule = (reviewId: string) => {
    setRescheduleId(reviewId);
    setRescheduleTarget('');
    setRescheduleModal(true);
  };

  const handleReschedule = () => {
    if (!rescheduleTarget.match(/^\d{4}-\d{2}-\d{2}$/)) return;
    rescheduleReview(rescheduleId, rescheduleTarget);
    setRescheduleModal(false);
  };

  const inp = (extra?: object) => ({
    backgroundColor: t.cardAlt,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: t.text,
    ...extra,
  });

  const openLogModal = (planId?: string, subjectId?: string) => {
    setLogPlanId(planId || null);
    setLogSubjectId(subjectId || (subjects[0]?.id ?? ''));
    setLogTopic('');
    setLogType('theory');
    setLogDuration('');
    setLogTotal('');
    setLogCorrect('');
    setLogNotes('');
    setLogTags('');
    setLogModal(true);
  };

  const handleLogSession = () => {
    if (!logTopic.trim()) {
      Alert.alert(tr('common.required'), tr('today_alerts.topicRequired'));
      return;
    }
    if (!logSubjectId) {
      Alert.alert(tr('common.required'), tr('today_alerts.subjectRequired'));
      return;
    }
    addSession({
      subjectId: logSubjectId,
      topic: logTopic.trim(),
      type: logType,
      duration: logDuration ? parseInt(logDuration) : undefined,
      stats:
        logType === 'questions' && logTotal
          ? { total: parseInt(logTotal) || 0, correct: parseInt(logCorrect) || 0 }
          : undefined,
      notes: logNotes.trim() || undefined,
      tags: logTags.trim()
        ? logTags
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
        : [],
      planReviewId: logPlanId || undefined,
    });
    setLogModal(false);
  };

  const openCompleteModal = (reviewId: string) => {
    setCompletingId(reviewId);
    setPerfType('theory');
    setPerfDuration('');
    setPerfTotal('');
    setPerfCorrect('');
    setCompleteModal(true);
  };

  const handleCompleteReview = () => {
    const perf =
      perfType === 'questions' && perfTotal
        ? { total: parseInt(perfTotal) || 0, correct: parseInt(perfCorrect) || 0 }
        : undefined;
    completeReview(completingId, perf);
    setCompleteModal(false);
  };

  const openSettings = () => {
    setSName(settings.userName || '');
    setSLimit(String(settings.dailySubjectLimit));
    setSStart(settings.startDate);
    setSEnd(settings.endDate);
    setSStudyDays(settings.studyDays || [1, 2, 3, 4, 5]);
    setSReviewAnyDay(settings.reviewAnyDay ?? true);
    setSSaved(false);
    setSettingsModal(true);
  };

  const saveSettings = () => {
    if (sStudyDays.length === 0) {
      Alert.alert(tr('common.required'), tr('today_alerts.studyDayRequired'));
      return;
    }
    updateSettings({
      userName: sName.trim(),
      dailySubjectLimit: parseInt(sLimit) || 3,
      startDate: sStart,
      endDate: sEnd,
      studyDays: sStudyDays,
      reviewAnyDay: sReviewAnyDay,
    });
    setSSaved(true);
    setTimeout(() => setSSaved(false), 1800);
  };

  const handleReset = () =>
    Alert.alert(tr('settings.resetApp'), tr('settings.resetAppConfirm'), [
      { text: tr('common.cancel'), style: 'cancel' },
      {
        text: tr('common.reset'),
        style: 'destructive',
        onPress: () => {
          resetApp();
          setSettingsModal(false);
        },
      },
    ]);

  const toggleStudyDay = (d: number) =>
    setSStudyDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* ── HEADER ── */}
      <View
        style={{
          backgroundColor: t.headerBg,
          paddingHorizontal: 22,
          paddingVertical: 16,
          borderBottomWidth: 1,
          borderBottomColor: t.border,
        }}
      >
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View>
            <Text style={{ fontSize: 23, fontWeight: '800', color: t.text }}>
              {tr('today.hey')} {settings.userName || 'there'} 👋
            </Text>
            <Text style={{ fontSize: 13, color: t.textMuted, marginTop: 2 }}>
              {format(new Date(), 'EEEE, MMMM d')}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => openLogModal()}
              style={{
                backgroundColor: t.accent,
                borderRadius: 11,
                paddingHorizontal: 14,
                paddingVertical: 9,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>{tr('common.log')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={openSettings}
              style={{
                backgroundColor: t.cardAlt,
                borderRadius: 10,
                padding: 9,
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <Settings size={18} color={t.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: t.accentLight,
              borderRadius: 11,
              padding: 11,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 21, fontWeight: '800', color: t.accentText }}>
              {todayPending.length}
            </Text>
            <Text
              style={{
                fontSize: 10,
                color: t.accentText,
                fontWeight: '700',
                marginTop: 1,
                textTransform: 'uppercase',
              }}
            >
              {tr('today.pending')}
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: t.greenLight,
              borderRadius: 11,
              padding: 11,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 21, fontWeight: '800', color: t.greenText }}>
              {todayDone.filter((r) => r.status === 'completed').length}
            </Text>
            <Text
              style={{
                fontSize: 10,
                color: t.greenText,
                fontWeight: '700',
                marginTop: 1,
                textTransform: 'uppercase',
              }}
            >
              {tr('common.done')}
            </Text>
          </View>
          {missedReviews.length > 0 && (
            <View
              style={{
                flex: 1,
                backgroundColor: t.redLight,
                borderRadius: 11,
                padding: 11,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 21, fontWeight: '800', color: t.redText }}>
                {missedReviews.length}
              </Text>
              <Text
                style={{
                  fontSize: 10,
                  color: t.redText,
                  fontWeight: '700',
                  marginTop: 1,
                  textTransform: 'uppercase',
                }}
              >
                {tr('today.overdue')}
              </Text>
            </View>
          )}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 24 }}
      >
        {/* Overdue reviews */}
        {missedReviews.length > 0 && (
          <View style={{ marginBottom: 18 }}>
            <TouchableOpacity
              onPress={() => setShowMissed(!showMissed)}
              style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: t.redText,
                  flex: 1,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                {tr('today.overdue')} ({missedReviews.length})
              </Text>
              {showMissed ? (
                <ChevronUp size={16} color={t.redText} />
              ) : (
                <ChevronDown size={16} color={t.redText} />
              )}
            </TouchableOpacity>
            {showMissed && (
              <View style={{ gap: 10 }}>
                {missedReviews.map((review) => {
                  const subject = getSubject(review.subjectId);
                  if (!subject) return null;
                  return (
                    <View
                      key={review.id}
                      style={{
                        backgroundColor: t.card,
                        borderRadius: 14,
                        padding: 14,
                        borderWidth: 1,
                        borderColor: t.border,
                        borderLeftWidth: 4,
                        borderLeftColor: t.red,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: subject.color,
                            marginRight: 8,
                          }}
                        />
                        <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: t.text }}>
                          {subject.name}
                        </Text>
                        <Text style={{ fontSize: 11, color: t.textFaint }}>
                          {review.originalDate}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity
                          onPress={() => openCompleteModal(review.id)}
                          style={{
                            flex: 1,
                            backgroundColor: t.green,
                            borderRadius: 8,
                            paddingVertical: 8,
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                            {tr('today.markDone')}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => skipReview(review.id)}
                          style={{
                            backgroundColor: t.cardAlt,
                            borderWidth: 1,
                            borderColor: t.border,
                            borderRadius: 8,
                            paddingVertical: 8,
                            paddingHorizontal: 12,
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: '700', color: t.textMuted }}>
                            {tr('common.skip')}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => openReschedule(review.id)}
                          style={{
                            backgroundColor: t.cardAlt,
                            borderWidth: 1,
                            borderColor: t.border,
                            borderRadius: 8,
                            paddingVertical: 8,
                            paddingHorizontal: 12,
                            alignItems: 'center',
                          }}
                        >
                          <Clock size={14} color={t.textMuted} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Empty state */}
        {todayPending.length === 0 && todayDone.length === 0 && missedReviews.length === 0 ? (
          <View
            style={{
              backgroundColor: t.card,
              borderRadius: 20,
              padding: 40,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: t.border,
            }}
          >
            <Text style={{ fontSize: 42, marginBottom: 10 }}>🎉</Text>
            <Text style={{ fontSize: 18, fontWeight: '700', color: t.text, marginBottom: 6 }}>
              {tr('today.allClear')}
            </Text>
            <Text style={{ fontSize: 14, color: t.textMuted, textAlign: 'center' }}>
              {tr('today.nothingScheduled')}
            </Text>
          </View>
        ) : (
          <>
            {/* Pending today */}
            {todayPending.length > 0 && (
              <View style={{ marginBottom: 18 }}>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: t.textMuted,
                    marginBottom: 10,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  {tr('today.pendingToday')}
                </Text>
                <View style={{ gap: 12 }}>
                  {todayPending.map((review) => {
                    const subject = getSubject(review.subjectId);
                    if (!subject) return null;
                    const isPlan = review.sessionId.startsWith('init-');
                    return (
                      <View
                        key={review.id}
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
                        <View
                          style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}
                        >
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
                              backgroundColor: isPlan ? t.accentLight : t.amberLight,
                              borderRadius: 6,
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: '700',
                                color: isPlan ? t.accentText : t.amberText,
                                textTransform: 'uppercase',
                              }}
                            >
                              {isPlan ? tr('common.study') : tr('common.review')}
                            </Text>
                          </View>
                        </View>
                        <Text style={{ fontSize: 13, color: t.textMuted, marginBottom: 12 }}>
                          {review.title}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          {isPlan ? (
                            <TouchableOpacity
                              onPress={() => openLogModal(review.id, review.subjectId)}
                              style={{
                                flex: 1,
                                backgroundColor: t.accent,
                                borderRadius: 10,
                                paddingVertical: 10,
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 5,
                              }}
                            >
                              <BookOpen size={15} color="#FFFFFF" />
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                                {tr('today.logSession')}
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <TouchableOpacity
                              onPress={() => openCompleteModal(review.id)}
                              style={{
                                flex: 1,
                                backgroundColor: t.green,
                                borderRadius: 10,
                                paddingVertical: 10,
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 5,
                              }}
                            >
                              <CheckCircle size={15} color="#FFFFFF" />
                              <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                                {tr('common.done')}
                              </Text>
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity
                            onPress={() => skipReview(review.id)}
                            style={{
                              backgroundColor: t.cardAlt,
                              borderWidth: 1,
                              borderColor: t.border,
                              borderRadius: 10,
                              paddingVertical: 10,
                              paddingHorizontal: 14,
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <XCircle size={14} color={t.textFaint} />
                            <Text style={{ fontSize: 13, fontWeight: '600', color: t.textMuted }}>
                              {tr('common.skip')}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => openReschedule(review.id)}
                            style={{
                              backgroundColor: t.cardAlt,
                              borderWidth: 1,
                              borderColor: t.border,
                              borderRadius: 10,
                              paddingVertical: 10,
                              paddingHorizontal: 14,
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Clock size={14} color={t.textFaint} />
                            <Text style={{ fontSize: 13, fontWeight: '600', color: t.textMuted }}>
                              {tr('calendar.move')}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Completed today */}
            {todayDone.length > 0 && (
              <View>
                <TouchableOpacity
                  onPress={() => setShowDone(!showDone)}
                  style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: t.textMuted,
                      flex: 1,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                    }}
                  >
                    {tr('today.completedToday')} ({todayDone.length})
                  </Text>
                  {showDone ? (
                    <ChevronUp size={16} color={t.textMuted} />
                  ) : (
                    <ChevronDown size={16} color={t.textMuted} />
                  )}
                </TouchableOpacity>
                {showDone && (
                  <View style={{ gap: 8 }}>
                    {todayDone.map((review) => {
                      const subject = getSubject(review.subjectId);
                      if (!subject) return null;
                      return (
                        <View
                          key={review.id}
                          style={{
                            backgroundColor: t.card,
                            borderRadius: 12,
                            padding: 13,
                            borderWidth: 1,
                            borderColor: t.border,
                            flexDirection: 'row',
                            alignItems: 'center',
                          }}
                        >
                          <View
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: subject.color,
                              marginRight: 10,
                            }}
                          />
                          <Text
                            style={{ flex: 1, fontSize: 14, fontWeight: '600', color: t.textMuted }}
                          >
                            {subject.name}
                          </Text>
                          <View
                            style={{
                              backgroundColor:
                                review.status === 'completed' ? t.greenLight : t.amberLight,
                              borderRadius: 6,
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: '700',
                                color: review.status === 'completed' ? t.greenText : t.amberText,
                                textTransform: 'uppercase',
                              }}
                            >
                              {review.status === 'completed' ? tr('common.done') : tr('common.skip')}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* ── LOG SESSION MODAL ── */}
      <Modal visible={logModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <ScrollView
            style={{
              backgroundColor: t.card,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              maxHeight: '93%',
            }}
            contentContainerStyle={{
              paddingTop: 22,
              paddingHorizontal: 22,
              paddingBottom: insets.bottom + 32,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 22,
              }}
            >
              <Text style={{ fontSize: 19, fontWeight: '800', color: t.text }}>
                {tr('today.logStudySession')}
              </Text>
              <TouchableOpacity onPress={() => setLogModal(false)}>
                <X size={23} color={t.textMuted} />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.subject')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0, marginBottom: 18 }}
            >
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {subjects.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => setLogSubjectId(s.id)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: logSubjectId === s.id ? s.color : t.cardAlt,
                      borderWidth: 1,
                      borderColor: logSubjectId === s.id ? s.color : t.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: logSubjectId === s.id ? '#FFFFFF' : t.text,
                      }}
                    >
                      {s.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.topic')}
            </Text>
            <TextInput
              value={logTopic}
              onChangeText={setLogTopic}
              placeholder={tr('today.topicPlaceholder')}
              placeholderTextColor={t.textFaint}
              style={{ ...inp(), marginBottom: 16 }}
            />

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.type')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              {STUDY_TYPE_KEYS.map((ty) => (
                <TouchableOpacity
                  key={ty.value}
                  onPress={() => setLogType(ty.value)}
                  style={{
                    flex: 1,
                    paddingVertical: 11,
                    borderRadius: 12,
                    backgroundColor: logType === ty.value ? t.accent : t.cardAlt,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: logType === ty.value ? t.accent : t.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '700',
                      color: logType === ty.value ? '#FFFFFF' : t.text,
                    }}
                  >
                    {tr(ty.key)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.durationMin')}
            </Text>
            <TextInput
              value={logDuration}
              onChangeText={setLogDuration}
              placeholder="e.g. 45"
              keyboardType="number-pad"
              placeholderTextColor={t.textFaint}
              style={{ ...inp(), marginBottom: 16 }}
            />

            {logType === 'questions' && (
              <>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: t.textMuted,
                    marginBottom: 8,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  {tr('today.performance')}
                </Text>
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 6 }}>
                      {tr('today.totalQuestions')}
                    </Text>
                    <TextInput
                      value={logTotal}
                      onChangeText={setLogTotal}
                      placeholder="100"
                      keyboardType="number-pad"
                      placeholderTextColor={t.textFaint}
                      style={inp()}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 6 }}>
                      {tr('today.correct')}
                    </Text>
                    <TextInput
                      value={logCorrect}
                      onChangeText={setLogCorrect}
                      placeholder="75"
                      keyboardType="number-pad"
                      placeholderTextColor={t.textFaint}
                      style={inp()}
                    />
                  </View>
                </View>
              </>
            )}

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.tags')} ({tr('today.tagsSeparated')})
            </Text>
            <TextInput
              value={logTags}
              onChangeText={setLogTags}
              placeholder="e.g. difficult, important"
              placeholderTextColor={t.textFaint}
              style={{ ...inp(), marginBottom: 16 }}
            />

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.notes')}
            </Text>
            <TextInput
              value={logNotes}
              onChangeText={setLogNotes}
              placeholder="Anything to remember..."
              multiline
              numberOfLines={3}
              placeholderTextColor={t.textFaint}
              style={{ ...inp({ minHeight: 80, textAlignVertical: 'top' }), marginBottom: 24 }}
            />

            <TouchableOpacity
              onPress={handleLogSession}
              style={{
                backgroundColor: t.accent,
                borderRadius: 14,
                paddingVertical: 15,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>
                {tr('today.saveSession')}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* ── COMPLETE REVIEW MODAL ── */}
      <Modal visible={completeModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <ScrollView
            style={{
              backgroundColor: t.card,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              maxHeight: '85%',
            }}
            contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + 28 }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 20,
              }}
            >
              <Text style={{ fontSize: 19, fontWeight: '800', color: t.text }}>
                {tr('today.completeReview')}
              </Text>
              <TouchableOpacity onPress={() => setCompleteModal(false)}>
                <X size={23} color={t.textMuted} />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.type')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              {STUDY_TYPE_KEYS.map((ty) => (
                <TouchableOpacity
                  key={ty.value}
                  onPress={() => setPerfType(ty.value)}
                  style={{
                    flex: 1,
                    paddingVertical: 11,
                    borderRadius: 12,
                    backgroundColor: perfType === ty.value ? t.accent : t.cardAlt,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: perfType === ty.value ? t.accent : t.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '700',
                      color: perfType === ty.value ? '#FFFFFF' : t.text,
                    }}
                  >
                    {tr(ty.key)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.durationMin')}
            </Text>
            <TextInput
              value={perfDuration}
              onChangeText={setPerfDuration}
              placeholder="e.g. 30"
              keyboardType="number-pad"
              placeholderTextColor={t.textFaint}
              style={{ ...inp(), marginBottom: 16 }}
            />

            {perfType === 'questions' && (
              <>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: t.textMuted,
                    marginBottom: 8,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  {tr('today.performance')}
                </Text>
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 6 }}>Total</Text>
                    <TextInput
                      value={perfTotal}
                      onChangeText={setPerfTotal}
                      placeholder="0"
                      keyboardType="number-pad"
                      placeholderTextColor={t.textFaint}
                      style={inp()}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 6 }}>
                      {tr('today.correct')}
                    </Text>
                    <TextInput
                      value={perfCorrect}
                      onChangeText={setPerfCorrect}
                      placeholder="0"
                      keyboardType="number-pad"
                      placeholderTextColor={t.textFaint}
                      style={inp()}
                    />
                  </View>
                </View>
              </>
            )}

            <TouchableOpacity
              onPress={handleCompleteReview}
              style={{
                backgroundColor: t.green,
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>
                {tr('today.submit')}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* ── SETTINGS MODAL ── */}
      <Modal visible={settingsModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <ScrollView
            style={{
              backgroundColor: t.card,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              maxHeight: '95%',
            }}
            contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + 32 }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 22,
              }}
            >
              <Text style={{ fontSize: 19, fontWeight: '800', color: t.text }}>{tr('settings.title')}</Text>
              <TouchableOpacity onPress={() => setSettingsModal(false)}>
                <X size={23} color={t.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Dark mode */}
            <View
              style={{
                backgroundColor: t.cardAlt,
                borderRadius: 14,
                padding: 16,
                marginBottom: 20,
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {isDark ? <Moon size={18} color={t.accent} /> : <Sun size={18} color={t.amber} />}
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: t.text }}>
                      {tr('settings.darkMode')}
                    </Text>
                    <Text style={{ fontSize: 12, color: t.textMuted, marginTop: 1 }}>
                      {tr('settings.appearance')}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={isDark}
                  onValueChange={toggleTheme}
                  trackColor={{ false: t.border, true: t.accent }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('settings.yourName')}
            </Text>
            <TextInput
              value={sName}
              onChangeText={setSName}
              placeholder={tr('settings.namePlaceholder')}
              placeholderTextColor={t.textFaint}
              style={{ ...inp(), marginBottom: 16 }}
            />

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('settings.dailySubjectLimit')}
            </Text>
            <TextInput
              value={sLimit}
              onChangeText={setSLimit}
              keyboardType="number-pad"
              placeholder="3"
              placeholderTextColor={t.textFaint}
              style={{ ...inp(), marginBottom: 16 }}
            />

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('settings.studyPeriod')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 5 }}>
                  {tr('settings.start')} (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={sStart}
                  onChangeText={setSStart}
                  placeholder="2026-01-01"
                  placeholderTextColor={t.textFaint}
                  style={inp()}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 5 }}>
                  {tr('settings.end')} (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={sEnd}
                  onChangeText={setSEnd}
                  placeholder="2026-12-31"
                  placeholderTextColor={t.textFaint}
                  style={inp()}
                />
              </View>
            </View>

            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('settings.studyDays')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 5, marginBottom: 16 }}>
              {DAY_KEYS.map((d) => (
                <TouchableOpacity
                  key={d.value}
                  onPress={() => toggleStudyDay(d.value)}
                  style={{
                    flex: 1,
                    paddingVertical: 9,
                    borderRadius: 9,
                    backgroundColor: sStudyDays.includes(d.value) ? t.accent : t.cardAlt,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: sStudyDays.includes(d.value) ? t.accent : t.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '700',
                      color: sStudyDays.includes(d.value) ? '#FFFFFF' : t.textMuted,
                    }}
                  >
                    {tr(d.key)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 22,
                backgroundColor: t.cardAlt,
                borderRadius: 12,
                padding: 14,
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: t.text }}>
                  {tr('settings.reviewsAnyDay')}
                </Text>
                <Text style={{ fontSize: 11, color: t.textMuted, marginTop: 2 }}>
                  {tr('settings.reviewsAnyDayDesc')}
                </Text>
              </View>
              <Switch
                value={sReviewAnyDay}
                onValueChange={setSReviewAnyDay}
                trackColor={{ false: t.border, true: t.accent }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Quick stats */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 22 }}>
              {[
                { label: tr('tabs.subjects'), value: subjects.length },
                { label: tr('subjects.sessions'), value: sessions.length },
                { label: tr('common.done'), value: reviews.filter((r) => r.status === 'completed').length },
              ].map((s) => (
                <View
                  key={s.label}
                  style={{
                    flex: 1,
                    backgroundColor: t.cardAlt,
                    borderRadius: 12,
                    padding: 12,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: t.border,
                  }}
                >
                  <Text style={{ fontSize: 19, fontWeight: '800', color: t.accent }}>
                    {s.value}
                  </Text>
                  <Text style={{ fontSize: 10, color: t.textMuted, marginTop: 2 }}>{s.label}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              onPress={saveSettings}
              style={{
                backgroundColor: sSaved ? t.green : t.accent,
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
                {sSaved ? tr('common.saved') : tr('settings.saveChanges')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleReset}
              style={{
                backgroundColor: t.redLight,
                borderRadius: 14,
                paddingVertical: 13,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: t.red,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: t.red }}>{tr('settings.resetApp')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Reschedule Modal */}
      <Modal visible={rescheduleModal} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: t.bg,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 24,
              paddingBottom: insets.bottom + 24,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 20,
              }}
            >
              <Text style={{ fontSize: 20, fontWeight: '800', color: t.text }}>
                {tr('calendar.moveSession')}
              </Text>
              <TouchableOpacity
                onPress={() => setRescheduleModal(false)}
                style={{ backgroundColor: t.cardAlt, padding: 8, borderRadius: 12 }}
              >
                <X size={20} color={t.textMuted} />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 12,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('calendar.pickNewDate')}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
              <View style={{ flexDirection: 'row', gap: 10, paddingRight: 20 }}>
                {[0, 1, 2, 3, 4, 5, 6].map((offset) => {
                  const date = addDays(new Date(), offset);
                  const dateStr = format(date, 'yyyy-MM-dd');
                  const isSelected = rescheduleTarget === dateStr;
                  return (
                    <TouchableOpacity
                      key={offset}
                      onPress={() => setRescheduleTarget(dateStr)}
                      style={{
                        backgroundColor: isSelected ? t.accent : t.card,
                        borderWidth: 1,
                        borderColor: isSelected ? t.accent : t.border,
                        borderRadius: 14,
                        paddingVertical: 12,
                        paddingHorizontal: 16,
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: isSelected ? '#FFFFFF' : t.textMuted,
                          marginBottom: 4,
                        }}
                      >
                        {format(date, 'EEE')}
                      </Text>
                      <Text
                        style={{
                          fontSize: 18,
                          fontWeight: '800',
                          color: isSelected ? '#FFFFFF' : t.text,
                        }}
                      >
                        {format(date, 'd')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 12,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('calendar.orTypeDate')}
            </Text>
            <TextInput
              value={rescheduleTarget}
              onChangeText={setRescheduleTarget}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={t.textFaint}
              style={{
                backgroundColor: t.cardAlt,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: t.text,
                marginBottom: 20,
              }}
            />

            <TouchableOpacity
              onPress={handleReschedule}
              style={{
                backgroundColor: rescheduleTarget.match(/^\d{4}-\d{2}-\d{2}$/)
                  ? t.accent
                  : t.cardAlt,
                borderRadius: 14,
                paddingVertical: 16,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '800',
                  color: rescheduleTarget.match(/^\d{4}-\d{2}-\d{2}$/) ? '#FFFFFF' : t.textMuted,
                }}
              >
                {tr('calendar.moveSession')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
