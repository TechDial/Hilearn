import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/utils/store';
import { useTheme } from '@/utils/theme';
import { useTranslation } from '@/utils/i18n';
import { useState } from 'react';
import { Plus, Edit2, Trash2, X, Zap, Pause } from 'lucide-react-native';
import ColorPicker from '@/components/ColorPicker';
import { Subject, WeightRule, PauseStrategy } from '@/types';
import { StatusBar } from 'expo-status-bar';
import { format } from 'date-fns';

const FREQUENCIES = [
  { label: 'Every day', value: 'every-day' },
  { label: 'Every 2 days', value: 'every-2-days' },
  { label: 'Every 3 days', value: 'every-3-days' },
  { label: 'Once a week', value: 'once-a-week' },
] as const;

const PAUSE_STRATEGIES: { label: string; value: PauseStrategy; desc: string }[] = [
  { label: 'Skip', value: 'skip', desc: 'Remove sessions in the break period' },
  { label: 'Shift', value: 'extend', desc: 'Push all future sessions forward' },
  { label: 'Cut', value: 'cut', desc: 'Delete sessions without rescheduling' },
  { label: 'Compensate', value: 'compensate', desc: 'Double up before/after the break' },
];

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

type MainTab = 'subjects' | 'rules';

export default function SubjectsScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const tr = useTranslation();
  const subjects = useStore((s) => s.subjects);
  const settings = useStore((s) => s.settings);
  const addSubject = useStore((s) => s.addSubject);
  const updateSubject = useStore((s) => s.updateSubject);
  const removeSubject = useStore((s) => s.removeSubject);
  const addWeightRule = useStore((s) => s.addWeightRule);
  const removeWeightRule = useStore((s) => s.removeWeightRule);
  const addPauseInterval = useStore((s) => s.addPauseInterval);
  const removePauseInterval = useStore((s) => s.removePauseInterval);

  const weightRules = settings.weightRules || [];
  const pauseIntervals = settings.pauseIntervals || [];

  const [mainTab, setMainTab] = useState<MainTab>('subjects');

  // Subject modal
  const [subjectModal, setSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [selectedColor, setSelectedColor] = useState('#8B5CF6');

  // Rule modal
  const [ruleModal, setRuleModal] = useState(false);
  const [ruleSubjectId, setRuleSubjectId] = useState('');
  const [ruleFreq, setRuleFreq] = useState<WeightRule['frequency']>('every-2-days');
  const [ruleStart, setRuleStart] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [ruleEnd, setRuleEnd] = useState('');

  // Pause modal
  const [pauseModal, setPauseModal] = useState(false);
  const [pauseStart, setPauseStart] = useState('');
  const [pauseEnd, setPauseEnd] = useState('');
  const [pauseReason, setPauseReason] = useState('');
  const [pauseStrategy, setPauseStrategy] = useState<PauseStrategy>('skip');

  const inp = (extra?: object) => ({
    backgroundColor: t.cardAlt,
    borderWidth: 1,
    borderColor: t.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: t.text,
    ...extra,
  });

  // Subject actions
  const openAddSubject = () => {
    setEditingSubject(null);
    setSubjectName('');
    setSelectedColor('#8B5CF6');
    setSubjectModal(true);
  };
  const openEditSubject = (s: Subject) => {
    setEditingSubject(s);
    setSubjectName(s.name);
    setSelectedColor(s.color);
    setSubjectModal(true);
  };

  const saveSubject = () => {
    if (!subjectName.trim()) {
      Alert.alert(tr('common.required'), tr('subjects.enterSubjectName'));
      return;
    }
    if (editingSubject) {
      updateSubject(editingSubject.id, { name: subjectName.trim(), color: selectedColor });
    } else {
      addSubject({ id: uid(), name: subjectName.trim(), color: selectedColor });
    }
    setSubjectModal(false);
  };

  const deleteSubject = (id: string) =>
    Alert.alert(tr('subjects.deleteSubjectTitle'), tr('subjects.deleteSubjectDesc'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('common.delete'), style: 'destructive', onPress: () => removeSubject(id) },
    ]);

  // Rule actions
  const openRuleModal = () => {
    setRuleSubjectId(subjects[0]?.id || '');
    setRuleFreq('every-2-days');
    setRuleStart(format(new Date(), 'yyyy-MM-dd'));
    setRuleEnd('');
    setRuleModal(true);
  };
  const saveRule = () => {
    if (!ruleSubjectId) {
      Alert.alert(tr('common.required'), tr('subjects.selectSubject'));
      return;
    }
    if (!ruleStart || !ruleEnd) {
      Alert.alert(tr('common.required'), tr('subjects.enterDates'));
      return;
    }
    addWeightRule({
      id: uid(),
      subjectId: ruleSubjectId,
      frequency: ruleFreq,
      startDate: ruleStart,
      endDate: ruleEnd,
    });
    setRuleModal(false);
  };

  // Pause actions
  const openPauseModal = () => {
    setPauseStart('');
    setPauseEnd('');
    setPauseReason('');
    setPauseStrategy('skip');
    setPauseModal(true);
  };
  const savePause = () => {
    if (!pauseStart || !pauseEnd) {
      Alert.alert(tr('common.required'), tr('subjects.enterDates'));
      return;
    }
    addPauseInterval({
      id: uid(),
      startDate: pauseStart,
      endDate: pauseEnd,
      reason: pauseReason.trim() || 'Break',
      strategy: pauseStrategy,
    });
    setPauseModal(false);
  };

  const getSubject = (id: string) => subjects.find((s) => s.id === id);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />

      {/* Header */}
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
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <Text style={{ fontSize: 23, fontWeight: '800', color: t.text }}>
            {mainTab === 'subjects' ? tr('tabs.subjects') : tr('tabs.rules')}
          </Text>
          <TouchableOpacity
            onPress={
              mainTab === 'subjects'
                ? openAddSubject
                : mainTab === 'rules'
                  ? openRuleModal
                  : undefined
            }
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
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
              {mainTab === 'subjects' ? tr('subjects.subjectBtn') : tr('subjects.ruleBtn')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Inner tab switcher */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: t.cardAlt,
            borderRadius: 10,
            padding: 3,
            borderWidth: 1,
            borderColor: t.border,
          }}
        >
          {(
            [
              { key: 'subjects', label: tr('tabs.subjects') },
              { key: 'rules', label: tr('subjects.rulesAndPauses') },
            ] as { key: MainTab; label: string }[]
          ).map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setMainTab(tab.key)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: mainTab === tab.key ? t.accent : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: mainTab === tab.key ? '#FFFFFF' : t.textMuted,
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── SUBJECTS TAB ── */}
      {mainTab === 'subjects' && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 24 }}
        >
          {subjects.length === 0 ? (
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
              <Text style={{ fontSize: 42, marginBottom: 10 }}>📚</Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: t.text, marginBottom: 6 }}>
                {tr('subjects.noSubjects')}
              </Text>
              <Text style={{ fontSize: 13, color: t.textMuted, textAlign: 'center' }}>
                {tr('subjects.noSubjectsDesc')}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {subjects.map((subject) => {
                const subReviews = useStore
                  .getState()
                  .reviews.filter((r) => r.subjectId === subject.id);
                const done = subReviews.filter((r) => r.status === 'completed').length;
                const total = subReviews.length;
                const rate = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <View
                    key={subject.id}
                    style={{
                      backgroundColor: t.card,
                      borderRadius: 16,
                      padding: 18,
                      borderWidth: 1,
                      borderColor: t.border,
                      borderLeftWidth: 4,
                      borderLeftColor: subject.color,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 21,
                          backgroundColor: subject.color,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 14,
                        }}
                      >
                        <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>
                          {subject.name[0]?.toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: t.text }}>
                          {subject.name}
                        </Text>
                        <Text style={{ fontSize: 12, color: t.textMuted, marginTop: 2 }}>
                          {done}/{total} {tr('common.done')} · {rate}%
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => openEditSubject(subject)}
                        style={{ padding: 8 }}
                      >
                        <Edit2 size={18} color={t.textMuted} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => deleteSubject(subject.id)}
                        style={{ padding: 8 }}
                      >
                        <Trash2 size={18} color={t.red} />
                      </TouchableOpacity>
                    </View>
                    {total > 0 && (
                      <View
                        style={{
                          marginTop: 10,
                          height: 5,
                          backgroundColor: t.cardAlt,
                          borderRadius: 3,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            width: `${rate}%`,
                            height: '100%',
                            backgroundColor: subject.color,
                            borderRadius: 3,
                          }}
                        />
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      {/* ── RULES TAB ── */}
      {mainTab === 'rules' && (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 24 }}
        >
          {/* Frequency rules */}
          <View
            style={{
              backgroundColor: t.card,
              borderRadius: 18,
              padding: 18,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: t.border,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ backgroundColor: t.amberLight, borderRadius: 8, padding: 6 }}>
                  <Zap size={16} color={t.amber} />
                </View>
                <Text style={{ fontSize: 16, fontWeight: '700', color: t.text }}>
                  {tr('subjects.frequencyRules')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={openRuleModal}
                style={{
                  backgroundColor: t.accentLight,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <Plus size={14} color={t.accentText} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: t.accentText }}>Add</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 12, color: t.textMuted, lineHeight: 18, marginBottom: 12 }}>
              {tr('subjects.frequencyRulesDesc')}
            </Text>
            {weightRules.length === 0 ? (
              <View
                style={{
                  backgroundColor: t.cardAlt,
                  borderRadius: 10,
                  padding: 18,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 13, color: t.textFaint }}>{tr('subjects.noFrequencyRules')}</Text>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                {weightRules.map((rule) => {
                  const subject = getSubject(rule.subjectId);
                  const freqLabel =
                    FREQUENCIES.find((f) => f.value === rule.frequency)?.label || rule.frequency;
                  return (
                    <View
                      key={rule.id}
                      style={{
                        backgroundColor: t.cardAlt,
                        borderRadius: 12,
                        padding: 14,
                        borderWidth: 1,
                        borderColor: t.border,
                        borderLeftWidth: 3,
                        borderLeftColor: subject?.color || t.accent,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 6,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                          <View
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: subject?.color || t.accent,
                            }}
                          />
                          <Text style={{ fontSize: 14, fontWeight: '700', color: t.text }}>
                            {subject?.name || 'Unknown'}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() =>
                            Alert.alert(tr('subjects.deleteRuleTitle'), tr('subjects.deleteRuleDesc'), [
                              { text: tr('common.cancel'), style: 'cancel' },
                              {
                                text: tr('common.delete'),
                                style: 'destructive',
                                onPress: () => removeWeightRule(rule.id),
                              },
                            ])
                          }
                        >
                          <Trash2 size={16} color={t.red} />
                        </TouchableOpacity>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <View
                          style={{
                            backgroundColor: t.accentLight,
                            borderRadius: 6,
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: t.accentText }}>
                            {freqLabel}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 11, color: t.textFaint }}>
                          {rule.startDate} → {rule.endDate}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Pause intervals */}
          <View
            style={{
              backgroundColor: t.card,
              borderRadius: 18,
              padding: 18,
              borderWidth: 1,
              borderColor: t.border,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ backgroundColor: t.accentLight, borderRadius: 8, padding: 6 }}>
                  <Pause size={16} color={t.accent} />
                </View>
                <Text style={{ fontSize: 16, fontWeight: '700', color: t.text }}>
                  {tr('subjects.pausePeriods')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={openPauseModal}
                style={{
                  backgroundColor: t.accentLight,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <Plus size={14} color={t.accentText} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: t.accentText }}>Add</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 12, color: t.textMuted, lineHeight: 18, marginBottom: 12 }}>
              {tr('subjects.pausePeriodsDesc')}
            </Text>
            {pauseIntervals.length === 0 ? (
              <View
                style={{
                  backgroundColor: t.cardAlt,
                  borderRadius: 10,
                  padding: 18,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 13, color: t.textFaint }}>{tr('subjects.noPauses')}</Text>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                {pauseIntervals.map((interval) => {
                  const stratLabel =
                    PAUSE_STRATEGIES.find((s) => s.value === interval.strategy)?.label || 'Skip';
                  return (
                    <View
                      key={interval.id}
                      style={{
                        backgroundColor: t.cardAlt,
                        borderRadius: 12,
                        padding: 14,
                        borderWidth: 1,
                        borderColor: t.border,
                        borderLeftWidth: 3,
                        borderLeftColor: t.accent,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 6,
                        }}
                      >
                        <Text style={{ fontSize: 14, fontWeight: '700', color: t.text }}>
                          {interval.reason || 'Break'}
                        </Text>
                        <TouchableOpacity
                          onPress={() =>
                            Alert.alert(tr('subjects.deletePauseTitle'), tr('subjects.deletePauseDesc'), [
                              { text: tr('common.cancel'), style: 'cancel' },
                              {
                                text: tr('common.delete'),
                                style: 'destructive',
                                onPress: () => removePauseInterval(interval.id),
                              },
                            ])
                          }
                        >
                          <Trash2 size={16} color={t.red} />
                        </TouchableOpacity>
                      </View>
                      <Text style={{ fontSize: 11, color: t.textFaint, marginBottom: 6 }}>
                        {interval.startDate} → {interval.endDate}
                      </Text>
                      <View
                        style={{
                          backgroundColor: t.accentLight,
                          borderRadius: 6,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          alignSelf: 'flex-start',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: t.accentText }}>
                          {stratLabel}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {/* ── SUBJECT MODAL ── */}
      <Modal visible={subjectModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <ScrollView
            style={{
              backgroundColor: t.card,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              maxHeight: '85%',
            }}
            contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + 28 }}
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
                {editingSubject ? tr('subjects.editSubject') : tr('subjects.newSubject')}
              </Text>
              <TouchableOpacity onPress={() => setSubjectModal(false)}>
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
              {tr('subjects.subjectName')}
            </Text>
            <TextInput
              value={subjectName}
              onChangeText={setSubjectName}
              placeholder={tr('subjects.subjectNamePlaceholder')}
              placeholderTextColor={t.textFaint}
              style={{
                backgroundColor: t.cardAlt,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 13,
                fontSize: 15,
                color: t.text,
                marginBottom: 22,
              }}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: t.textMuted,
                marginBottom: 12,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('subjects.color')}
            </Text>
            <ColorPicker selectedColor={selectedColor} onSelectColor={setSelectedColor} />
            <TouchableOpacity
              onPress={saveSubject}
              style={{
                backgroundColor: t.accent,
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: 'center',
                marginTop: 26,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
                {editingSubject ? tr('settings.saveChanges') : tr('subjects.addSubjectBtn')}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* ── RULE MODAL ── */}
      <Modal visible={ruleModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <ScrollView
            style={{
              backgroundColor: t.card,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              maxHeight: '90%',
            }}
            contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + 28 }}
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
                {tr('subjects.addFrequencyRule')}
              </Text>
              <TouchableOpacity onPress={() => setRuleModal(false)}>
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
                    onPress={() => setRuleSubjectId(s.id)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: ruleSubjectId === s.id ? s.color : t.cardAlt,
                      borderWidth: 1,
                      borderColor: ruleSubjectId === s.id ? s.color : t.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: ruleSubjectId === s.id ? '#FFFFFF' : t.text,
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
              {tr('subjects.frequency')}
            </Text>
            <View style={{ gap: 7, marginBottom: 18 }}>
              {FREQUENCIES.map((f) => (
                <TouchableOpacity
                  key={f.value}
                  onPress={() => setRuleFreq(f.value)}
                  style={{
                    padding: 13,
                    borderRadius: 11,
                    borderWidth: 2,
                    borderColor: ruleFreq === f.value ? t.accent : t.border,
                    backgroundColor: ruleFreq === f.value ? t.accentLight : t.cardAlt,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: ruleFreq === f.value ? t.accentText : t.text,
                    }}
                  >
                    {f.label}
                  </Text>
                  {ruleFreq === f.value && (
                    <View
                      style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.accent }}
                    />
                  )}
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
              {tr('subjects.dateRange')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 24 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 5 }}>{tr('subjects.start')}</Text>
                <TextInput
                  value={ruleStart}
                  onChangeText={setRuleStart}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={t.textFaint}
                  style={inp()}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 5 }}>{tr('subjects.end')}</Text>
                <TextInput
                  value={ruleEnd}
                  onChangeText={setRuleEnd}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={t.textFaint}
                  style={inp()}
                />
              </View>
            </View>
            <TouchableOpacity
              onPress={saveRule}
              style={{
                backgroundColor: t.accent,
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>{tr('subjects.addRuleBtn')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* ── PAUSE MODAL ── */}
      <Modal visible={pauseModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <ScrollView
            style={{
              backgroundColor: t.card,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              maxHeight: '90%',
            }}
            contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + 28 }}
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
                {tr('subjects.addPausePeriod')}
              </Text>
              <TouchableOpacity onPress={() => setPauseModal(false)}>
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
              {tr('subjects.reasonOptional')}
            </Text>
            <TextInput
              value={pauseReason}
              onChangeText={setPauseReason}
              placeholder={tr('subjects.reasonPlaceholder')}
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
              {tr('subjects.dateRange')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 18 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 5 }}>{tr('subjects.start')}</Text>
                <TextInput
                  value={pauseStart}
                  onChangeText={setPauseStart}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={t.textFaint}
                  style={inp()}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 5 }}>{tr('subjects.end')}</Text>
                <TextInput
                  value={pauseEnd}
                  onChangeText={setPauseEnd}
                  placeholder="YYYY-MM-DD"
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
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('subjects.strategy')}
            </Text>
            <View style={{ gap: 7, marginBottom: 24 }}>
              {PAUSE_STRATEGIES.map((s) => (
                <TouchableOpacity
                  key={s.value}
                  onPress={() => setPauseStrategy(s.value)}
                  style={{
                    padding: 13,
                    borderRadius: 11,
                    borderWidth: 2,
                    borderColor: pauseStrategy === s.value ? t.accent : t.border,
                    backgroundColor: pauseStrategy === s.value ? t.accentLight : t.cardAlt,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '700',
                      color: pauseStrategy === s.value ? t.accentText : t.text,
                      marginBottom: 2,
                    }}
                  >
                    {s.label}
                  </Text>
                  <Text style={{ fontSize: 12, color: t.textFaint }}>{s.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={savePause}
              style={{
                backgroundColor: t.accent,
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>{tr('subjects.addPauseBtn')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
