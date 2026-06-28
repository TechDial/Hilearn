import { View, Text, ScrollView, TouchableOpacity, Modal, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/utils/store';
import { useTheme } from '@/utils/theme';
import { useTranslation } from '@/utils/i18n';
import { useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  parseISO,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
  BookOpen,
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const tr = useTranslation();
  const subjects = useStore((s) => s.subjects);
  const reviews = useStore((s) => s.reviews);
  const sessions = useStore((s) => s.sessions);
  const completeReview = useStore((s) => s.completeReview);
  const skipReview = useStore((s) => s.skipReview);
  const rescheduleReview = useStore((s) => s.rescheduleReview);

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [rescheduleModal, setRescheduleModal] = useState(false);
  const [rescheduleId, setRescheduleId] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState('');

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const firstDayOfWeek = monthStart.getDay();
  const emptyDays = Array(firstDayOfWeek).fill(null);

  const getSubject = (id: string) => subjects.find((s) => s.id === id);
  const getReviewsForDate = (dateStr: string) => reviews.filter((r) => r.originalDate === dateStr);
  const getSessionsForDate = (dateStr: string) => sessions.filter((s) => s.date === dateStr);

  const selectedDayReviews = getReviewsForDate(selectedDate);
  const selectedDaySessions = getSessionsForDate(selectedDate);
  const today = format(new Date(), 'yyyy-MM-dd');

  const monthStr = format(currentMonth, 'yyyy-MM');
  const monthReviews = reviews.filter((r) => r.originalDate.startsWith(monthStr));
  const monthCompleted = monthReviews.filter((r) => r.status === 'completed').length;
  const monthTotal = monthReviews.length;
  const monthRate = monthTotal > 0 ? Math.round((monthCompleted / monthTotal) * 100) : 0;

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

  // When navigating months, keep selectedDate in current month
  const goToPrevMonth = () => {
    const prev = subMonths(currentMonth, 1);
    setCurrentMonth(prev);
    setSelectedDate(format(prev, 'yyyy-MM-dd').slice(0, 7) + '-01');
  };
  const goToNextMonth = () => {
    const next = addMonths(currentMonth, 1);
    setCurrentMonth(next);
    setSelectedDate(format(next, 'yyyy-MM-dd').slice(0, 7) + '-01');
  };

  const selectedLabel = (() => {
    try {
      return format(parseISO(selectedDate), 'EEEE, MMMM d');
    } catch {
      return '';
    }
  })();

  const statusMap: Record<string, string> = {
    pending: t.accent,
    completed: t.green,
    skipped: t.amber,
    missed: t.red,
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />

      {/* Month navigation header */}
      <View
        style={{
          backgroundColor: t.headerBg,
          paddingHorizontal: 22,
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderBottomColor: t.border,
        }}
      >
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <TouchableOpacity
            onPress={goToPrevMonth}
            style={{
              padding: 8,
              backgroundColor: t.cardAlt,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: t.border,
            }}
          >
            <ChevronLeft size={20} color={t.text} />
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 19, fontWeight: '800', color: t.text }}>
              {format(currentMonth, 'MMMM yyyy')}
            </Text>
            <Text style={{ fontSize: 12, color: t.textMuted, marginTop: 2 }}>
              {monthCompleted}/{monthTotal} {tr('common.done')} · {monthRate}%
            </Text>
          </View>
          <TouchableOpacity
            onPress={goToNextMonth}
            style={{
              padding: 8,
              backgroundColor: t.cardAlt,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: t.border,
            }}
          >
            <ChevronRight size={20} color={t.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Calendar grid */}
        <View style={{ paddingHorizontal: 12, paddingTop: 12 }}>
          {/* Day headers */}
          <View style={{ flexDirection: 'row', marginBottom: 6 }}>
            {[tr('days.s'), tr('days.m'), tr('days.t'), tr('days.w'), tr('days.th'), tr('days.f'), tr('days.sa')].map((d, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: t.textFaint }}>{d}</Text>
              </View>
            ))}
          </View>

          {/* Days grid */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {emptyDays.map((_, i) => (
              <View key={`e-${i}`} style={{ width: '14.28%', aspectRatio: 1 }} />
            ))}
            {daysInMonth.map((date) => {
              const dateStr = format(date, 'yyyy-MM-dd');
              const dayReviews = getReviewsForDate(dateStr);
              const isToday = dateStr === today;
              const isSelected = dateStr === selectedDate;
              const hasPending = dayReviews.some((r) => r.status === 'pending');
              const hasCompleted = dayReviews.some((r) => r.status === 'completed');
              const hasSkipped = dayReviews.some((r) => r.status === 'skipped');
              const hasAny = dayReviews.length > 0;

              return (
                <TouchableOpacity
                  key={dateStr}
                  onPress={() => setSelectedDate(dateStr)}
                  style={{ width: '14.28%', aspectRatio: 1, padding: 3 }}
                  activeOpacity={0.7}
                >
                  <View
                    style={{
                      flex: 1,
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isSelected
                        ? t.accent
                        : isToday
                          ? t.accentLight
                          : 'transparent',
                      borderWidth: isToday && !isSelected ? 2 : 0,
                      borderColor: t.accent,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: isSelected || isToday ? '800' : '400',
                        color: isSelected ? '#FFFFFF' : isToday ? t.accentText : t.text,
                      }}
                    >
                      {format(date, 'd')}
                    </Text>
                    {/* Event dots */}
                    {hasAny && (
                      <View style={{ flexDirection: 'row', gap: 2, marginTop: 3 }}>
                        {hasCompleted && (
                          <View
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: 3,
                              backgroundColor: isSelected ? 'rgba(255,255,255,0.8)' : t.green,
                            }}
                          />
                        )}
                        {hasPending && (
                          <View
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: 3,
                              backgroundColor: isSelected ? 'rgba(255,255,255,0.8)' : t.accent,
                            }}
                          />
                        )}
                        {hasSkipped && (
                          <View
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: 3,
                              backgroundColor: isSelected ? 'rgba(255,255,255,0.6)' : t.amber,
                            }}
                          />
                        )}
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Divider */}
        <View
          style={{ height: 1, backgroundColor: t.border, marginHorizontal: 16, marginTop: 14 }}
        />

        {/* Selected Day Panel — always visible */}
        <View style={{ padding: 16 }}>
          {/* Selected date title */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <View>
              <Text style={{ fontSize: 17, fontWeight: '800', color: t.text }}>
                {selectedLabel}
              </Text>
              {selectedDate === today && (
                <View
                  style={{
                    backgroundColor: t.accentLight,
                    borderRadius: 6,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    alignSelf: 'flex-start',
                    marginTop: 4,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: t.accentText }}>
                    {tr('calendar.todayLabel')}
                  </Text>
                </View>
              )}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 22, fontWeight: '900', color: t.text }}>
                {selectedDayReviews.length}
              </Text>
              <Text style={{ fontSize: 11, color: t.textMuted, fontWeight: '600' }}>
                {selectedDayReviews.length === 1 ? tr('calendar.item') : tr('calendar.items')}
              </Text>
            </View>
          </View>

          {/* No items */}
          {selectedDayReviews.length === 0 && selectedDaySessions.length === 0 ? (
            <View
              style={{
                backgroundColor: t.card,
                borderRadius: 16,
                padding: 28,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <Text style={{ fontSize: 32, marginBottom: 10 }}>📭</Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: t.text, marginBottom: 6 }}>
                {tr('calendar.nothingScheduled')}
              </Text>
              <Text style={{ fontSize: 13, color: t.textMuted, textAlign: 'center' }}>
                {tr('calendar.noStudies')}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {/* Scheduled reviews / study plans */}
              {selectedDayReviews.map((review) => {
                const subject = getSubject(review.subjectId);
                const statusColor = statusMap[review.status] || t.textFaint;
                const isPlan = review.sessionId.startsWith('init-');

                return (
                  <View
                    key={review.id}
                    style={{
                      backgroundColor: t.card,
                      borderRadius: 14,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: t.border,
                      borderLeftWidth: 4,
                      borderLeftColor: subject?.color || statusColor,
                    }}
                  >
                    {/* Row 1: subject + status badge */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: subject?.color || t.textFaint,
                          marginRight: 10,
                        }}
                      />
                      <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: t.text }}>
                        {subject?.name || 'Unknown'}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <View
                          style={{
                            backgroundColor: isPlan ? t.accentLight : t.amberLight,
                            borderRadius: 6,
                            paddingHorizontal: 7,
                            paddingVertical: 2,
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
                        <View
                          style={{
                            backgroundColor: statusColor + '22',
                            borderRadius: 6,
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '700',
                              color: statusColor,
                              textTransform: 'uppercase',
                            }}
                          >
                            {tr(`common.${review.status}`)}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Row 2: title */}
                    <Text
                      style={{
                        fontSize: 13,
                        color: t.textMuted,
                        marginBottom: review.status === 'pending' ? 12 : 0,
                      }}
                    >
                      {review.title}
                    </Text>

                    {/* Performance result if completed */}
                    {review.performance && review.performance.total > 0 && (
                      <View
                        style={{
                          backgroundColor: t.greenLight,
                          borderRadius: 8,
                          padding: 8,
                          marginTop: 8,
                        }}
                      >
                        <Text style={{ fontSize: 12, color: t.greenText, fontWeight: '600' }}>
                          {review.performance.correct}/{review.performance.total} {tr('today.correct')} ·{' '}
                          {Math.round(
                            (review.performance.correct / review.performance.total) * 100
                          )}
                          %
                        </Text>
                      </View>
                    )}

                    {/* Action buttons — only for pending */}
                    {review.status === 'pending' && (
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {isPlan ? (
                          <View
                            style={{
                              flex: 1,
                              backgroundColor: t.accentLight,
                              borderRadius: 10,
                              paddingVertical: 9,
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 5,
                            }}
                          >
                            <BookOpen size={14} color={t.accentText} />
                            <Text style={{ fontSize: 13, fontWeight: '700', color: t.accentText }}>
                              {tr('calendar.logInToday')}
                            </Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            onPress={() => completeReview(review.id)}
                            style={{
                              flex: 1,
                              backgroundColor: t.green,
                              borderRadius: 10,
                              paddingVertical: 9,
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 5,
                            }}
                          >
                            <CheckCircle size={14} color="#FFFFFF" />
                            <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                              {tr('common.done')}
                            </Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          onPress={() => skipReview(review.id)}
                          style={{
                            backgroundColor: t.amberLight,
                            borderRadius: 10,
                            paddingVertical: 9,
                            paddingHorizontal: 12,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <XCircle size={14} color={t.amberText} />
                          <Text style={{ fontSize: 13, fontWeight: '700', color: t.amberText }}>
                            {tr('common.skip')}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => openReschedule(review.id)}
                          style={{
                            backgroundColor: t.cardAlt,
                            borderRadius: 10,
                            paddingVertical: 9,
                            paddingHorizontal: 12,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            borderWidth: 1,
                            borderColor: t.border,
                          }}
                        >
                          <Clock size={14} color={t.textMuted} />
                          <Text style={{ fontSize: 13, fontWeight: '700', color: t.textMuted }}>
                            {tr('calendar.move')}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}

              {/* Logged sessions for this day */}
              {selectedDaySessions.length > 0 && (
                <>
                  {selectedDayReviews.length > 0 && (
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: t.textFaint,
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                        marginTop: 4,
                      }}
                    >
                      {tr('calendar.loggedSessions')}
                    </Text>
                  )}
                  {selectedDaySessions.map((session) => {
                    const subject = getSubject(session.subjectId);
                    const accuracy =
                      session.stats && session.stats.total > 0
                        ? Math.round((session.stats.correct / session.stats.total) * 100)
                        : null;
                    return (
                      <View
                        key={session.id}
                        style={{
                          backgroundColor: t.card,
                          borderRadius: 14,
                          padding: 16,
                          borderWidth: 1,
                          borderColor: t.border,
                          borderLeftWidth: 4,
                          borderLeftColor: subject?.color || t.textFaint,
                        }}
                      >
                        <View
                          style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}
                        >
                          <View
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 5,
                              backgroundColor: subject?.color || t.textFaint,
                              marginRight: 10,
                            }}
                          />
                          <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: t.text }}>
                            {subject?.name || 'Unknown'}
                          </Text>
                          <View
                            style={{
                              backgroundColor: t.greenLight,
                              borderRadius: 6,
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: '700',
                                color: t.greenText,
                                textTransform: 'uppercase',
                              }}
                            >
                              {tr('calendar.logged')}
                            </Text>
                          </View>
                        </View>
                        <Text style={{ fontSize: 13, color: t.textMuted, marginBottom: 8 }}>
                          {session.topic}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                          <View
                            style={{
                              backgroundColor:
                                session.type === 'theory' ? t.accentLight : t.amberLight,
                              borderRadius: 6,
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: '700',
                                color: session.type === 'theory' ? t.accentText : t.amberText,
                              }}
                            >
                              {session.type === 'theory' ? tr('common.theory') : tr('common.questions')}
                            </Text>
                          </View>
                          {session.duration != null && (
                            <View
                              style={{
                                backgroundColor: t.cardAlt,
                                borderRadius: 6,
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderWidth: 1,
                                borderColor: t.border,
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: '600', color: t.textMuted }}>
                                {session.duration} {tr('calendar.min')}
                              </Text>
                            </View>
                          )}
                          {accuracy !== null && (
                            <View
                              style={{
                                backgroundColor: t.greenLight,
                                borderRadius: 6,
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: '700', color: t.greenText }}>
                                {accuracy}% {tr('today.correct')}
                              </Text>
                            </View>
                          )}
                          {(session.tags || []).map((tag) => (
                            <View
                              key={tag}
                              style={{
                                backgroundColor: t.cardAlt,
                                borderRadius: 6,
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderWidth: 1,
                                borderColor: t.border,
                              }}
                            >
                              <Text style={{ fontSize: 11, color: t.textFaint }}>{tag}</Text>
                            </View>
                          ))}
                        </View>
                        {session.notes ? (
                          <Text
                            style={{
                              fontSize: 12,
                              color: t.textFaint,
                              marginTop: 8,
                              fontStyle: 'italic',
                            }}
                          >
                            {session.notes}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })}
                </>
              )}
            </View>
          )}
        </View>

        {/* Legend */}
        <View style={{ marginHorizontal: 16, marginTop: 4 }}>
          <View
            style={{
              backgroundColor: t.card,
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: t.border,
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 14,
            }}
          >
            {[
              { color: t.accent, label: tr('today.pending') },
              { color: t.green, label: tr('common.done') },
              { color: t.amber, label: tr('common.skip') },
            ].map((item) => (
              <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <View
                  style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.color }}
                />
                <Text style={{ fontSize: 12, color: t.textMuted }}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Reschedule Modal */}
      <Modal visible={rescheduleModal} animationType="fade" transparent>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.55)',
            justifyContent: 'center',
            padding: 22,
          }}
        >
          <View style={{ backgroundColor: t.card, borderRadius: 22, padding: 24 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: t.text, marginBottom: 4 }}>
              {tr('calendar.moveSession')}
            </Text>
            <Text style={{ fontSize: 13, color: t.textMuted, marginBottom: 18 }}>
              {tr('calendar.pickNewDate')}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 18 }}>
              {Array.from({ length: 7 }, (_, i) => {
                const d = format(new Date(Date.now() + i * 86400000), 'yyyy-MM-dd');
                const label = format(new Date(Date.now() + i * 86400000), 'MMM d');
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setRescheduleTarget(d)}
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 9,
                      borderRadius: 9,
                      backgroundColor: rescheduleTarget === d ? t.accent : t.cardAlt,
                      borderWidth: 1,
                      borderColor: rescheduleTarget === d ? t.accent : t.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: rescheduleTarget === d ? '#FFFFFF' : t.textMuted,
                      }}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: t.textMuted, marginBottom: 7 }}>
              {tr('calendar.orTypeDate')} (YYYY-MM-DD)
            </Text>
            <TextInput
              value={rescheduleTarget}
              onChangeText={setRescheduleTarget}
              placeholder="2026-08-15"
              placeholderTextColor={t.textFaint}
              style={{
                backgroundColor: t.cardAlt,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 11,
                paddingHorizontal: 14,
                paddingVertical: 12,
                fontSize: 14,
                color: t.text,
                marginBottom: 18,
              }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => setRescheduleModal(false)}
                style={{
                  flex: 1,
                  backgroundColor: t.cardAlt,
                  borderRadius: 11,
                  paddingVertical: 13,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: t.border,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: t.textMuted }}>{tr('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleReschedule}
                style={{
                  flex: 1,
                  backgroundColor: t.accent,
                  borderRadius: 11,
                  paddingVertical: 13,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>{tr('calendar.move')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
