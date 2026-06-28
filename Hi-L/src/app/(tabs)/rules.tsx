import { View, Text, ScrollView, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/utils/store';
import { useTranslation } from '@/utils/i18n';
import { useState } from 'react';
import { Plus, Zap, Pause, Trash2, X } from 'lucide-react-native';
import { WeightRule, PauseInterval, PauseStrategy } from '@/types';
import { StatusBar } from 'expo-status-bar';
import { format } from 'date-fns';

const FREQUENCIES = [
  { label: 'Every day', value: 'every-day' },
  { label: 'Every 2 days', value: 'every-2-days' },
  { label: 'Every 3 days', value: 'every-3-days' },
  { label: 'Once a week', value: 'once-a-week' },
] as const;

const PAUSE_STRATEGIES: { label: string; value: PauseStrategy; desc: string }[] = [
  { label: '⏭ Skip', value: 'skip', desc: 'Remove sessions in the break period' },
  { label: '➡ Shift', value: 'extend', desc: 'Push all sessions forward' },
  { label: '✂ Cut', value: 'cut', desc: 'Delete sessions without rescheduling' },
  { label: '🔄 Compensate', value: 'compensate', desc: 'Double up before/after the break' },
];

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function RulesScreen() {
  const insets = useSafeAreaInsets();
  const tr = useTranslation();
  const settings = useStore((s) => s.settings);
  const subjects = useStore((s) => s.subjects);
  const addWeightRule = useStore((s) => s.addWeightRule);
  const removeWeightRule = useStore((s) => s.removeWeightRule);
  const addPauseInterval = useStore((s) => s.addPauseInterval);
  const removePauseInterval = useStore((s) => s.removePauseInterval);

  const weightRules = settings.weightRules || [];
  const pauseIntervals = settings.pauseIntervals || [];

  const [ruleModal, setRuleModal] = useState(false);
  const [ruleSubjectId, setRuleSubjectId] = useState('');
  const [ruleFreq, setRuleFreq] = useState<WeightRule['frequency']>('every-2-days');
  const [ruleStart, setRuleStart] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [ruleEnd, setRuleEnd] = useState('');

  const [pauseModal, setPauseModal] = useState(false);
  const [pauseStart, setPauseStart] = useState('');
  const [pauseEnd, setPauseEnd] = useState('');
  const [pauseReason, setPauseReason] = useState('');
  const [pauseStrategy, setPauseStrategy] = useState<PauseStrategy>('skip');

  const openRuleModal = () => {
    setRuleSubjectId(subjects[0]?.id || '');
    setRuleFreq('every-2-days');
    setRuleStart(format(new Date(), 'yyyy-MM-dd'));
    setRuleEnd('');
    setRuleModal(true);
  };

  const handleAddRule = () => {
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

  const handleDeleteRule = (id: string) => {
    Alert.alert(tr('subjects.deleteRuleTitle'), tr('subjects.deleteRuleDesc'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('common.delete'), style: 'destructive', onPress: () => removeWeightRule(id) },
    ]);
  };

  const openPauseModal = () => {
    setPauseStart('');
    setPauseEnd('');
    setPauseReason('');
    setPauseStrategy('skip');
    setPauseModal(true);
  };

  const handleAddPause = () => {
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

  const handleDeletePause = (id: string) => {
    Alert.alert(tr('subjects.deletePauseTitle'), tr('subjects.deletePauseDesc'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('common.delete'), style: 'destructive', onPress: () => removePauseInterval(id) },
    ]);
  };

  const getSubject = (id: string) => subjects.find((s) => s.id === id);

  return (
    <View style={{ flex: 1, backgroundColor: '#F5F3FF', paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View
        style={{
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 24,
          paddingVertical: 20,
          borderBottomWidth: 1,
          borderBottomColor: '#F3F4F6',
        }}
      >
        <Text style={{ fontSize: 26, fontWeight: '800', color: '#111827' }}>⚙️ {tr('tabs.rules')}</Text>
        <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 4 }}>
          {tr('subjects.rulesAndPauses')}
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24 }}
      >
        {/* Frequency Rules */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 20,
            padding: 20,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: '#E5E7EB',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ backgroundColor: '#FEF3C7', borderRadius: 10, padding: 8 }}>
                <Zap size={20} color="#F59E0B" />
              </View>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>
                {tr('subjects.frequencyRules')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={openRuleModal}
              style={{
                backgroundColor: '#8B5CF6',
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>{tr('common.add')}</Text>
            </TouchableOpacity>
          </View>
          <Text style={{ fontSize: 13, color: '#6B7280', marginBottom: 16, lineHeight: 18 }}>
            {tr('subjects.frequencyRulesDesc')}
          </Text>
          {weightRules.length === 0 ? (
            <View
              style={{
                backgroundColor: '#F9FAFB',
                borderRadius: 12,
                padding: 20,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 32, marginBottom: 8 }}>⚡</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151' }}>
                {tr('subjects.noFrequencyRules')}
              </Text>
              <Text style={{ fontSize: 13, color: '#9CA3AF', textAlign: 'center', marginTop: 4 }}>
                {tr('subjects.frequencyRulesDesc')}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {weightRules.map((rule) => {
                const subject = getSubject(rule.subjectId);
                const freqLabel =
                  FREQUENCIES.find((f) => f.value === rule.frequency)?.label || rule.frequency;
                return (
                  <View
                    key={rule.id}
                    style={{
                      backgroundColor: '#F9FAFB',
                      borderRadius: 14,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: '#E5E7EB',
                      borderLeftWidth: 4,
                      borderLeftColor: subject?.color || '#8B5CF6',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 8,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 5,
                            backgroundColor: subject?.color || '#8B5CF6',
                          }}
                        />
                        <Text style={{ fontSize: 15, fontWeight: '700', color: '#111827' }}>
                          {subject?.name || 'Unknown'}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleDeleteRule(rule.id)}
                        style={{ padding: 4 }}
                      >
                        <Trash2 size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <View
                        style={{
                          backgroundColor: '#EDE9FE',
                          borderRadius: 8,
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#7C3AED' }}>
                          {freqLabel}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 12, color: '#6B7280', alignSelf: 'center' }}>
                        {rule.startDate} → {rule.endDate}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Pause Intervals */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 20,
            padding: 20,
            borderWidth: 1,
            borderColor: '#E5E7EB',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ backgroundColor: '#EDE9FE', borderRadius: 10, padding: 8 }}>
                <Pause size={20} color="#8B5CF6" />
              </View>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>
                {tr('subjects.pausePeriods')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={openPauseModal}
              style={{
                backgroundColor: '#8B5CF6',
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>{tr('common.add')}</Text>
            </TouchableOpacity>
          </View>
          <Text style={{ fontSize: 13, color: '#6B7280', marginBottom: 16, lineHeight: 18 }}>
            {tr('subjects.pausePeriodsDesc')}
          </Text>
          {pauseIntervals.length === 0 ? (
            <View
              style={{
                backgroundColor: '#F9FAFB',
                borderRadius: 12,
                padding: 20,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 32, marginBottom: 8 }}>🏖</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151' }}>
                {tr('subjects.noPauses')}
              </Text>
              <Text style={{ fontSize: 13, color: '#9CA3AF', textAlign: 'center', marginTop: 4 }}>
                {tr('subjects.pausePeriodsDesc')}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {pauseIntervals.map((interval) => {
                const stratLabel =
                  PAUSE_STRATEGIES.find((s) => s.value === interval.strategy)?.label || 'Skip';
                return (
                  <View
                    key={interval.id}
                    style={{
                      backgroundColor: '#F9FAFB',
                      borderRadius: 14,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: '#E5E7EB',
                      borderLeftWidth: 4,
                      borderLeftColor: '#8B5CF6',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 8,
                      }}
                    >
                      <Text style={{ fontSize: 15, fontWeight: '700', color: '#111827' }}>
                        {interval.reason || 'Break'}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleDeletePause(interval.id)}
                        style={{ padding: 4 }}
                      >
                        <Trash2 size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                    <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 8 }}>
                      {interval.startDate} → {interval.endDate}
                    </Text>
                    <View
                      style={{
                        backgroundColor: '#EDE9FE',
                        borderRadius: 8,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        alignSelf: 'flex-start',
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#7C3AED' }}>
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

      {/* Add Rule Modal */}
      <Modal visible={ruleModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <ScrollView
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              maxHeight: '90%',
            }}
            contentContainerStyle={{ padding: 24, paddingBottom: insets.bottom + 32 }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 24,
              }}
            >
              <Text style={{ fontSize: 22, fontWeight: '800', color: '#111827' }}>
                ⚡ {tr('subjects.addFrequencyRule')}
              </Text>
              <TouchableOpacity onPress={() => setRuleModal(false)}>
                <X size={26} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: '#374151',
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('today.subject')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 22 }}
            >
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {subjects.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => setRuleSubjectId(s.id)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: 20,
                      backgroundColor: ruleSubjectId === s.id ? s.color : '#F3F4F6',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '700',
                        color: ruleSubjectId === s.id ? '#FFFFFF' : '#374151',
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
                fontSize: 13,
                fontWeight: '700',
                color: '#374151',
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('subjects.frequency')}
            </Text>
            <View style={{ gap: 8, marginBottom: 22 }}>
              {FREQUENCIES.map((f) => (
                <TouchableOpacity
                  key={f.value}
                  onPress={() => setRuleFreq(f.value)}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: ruleFreq === f.value ? '#8B5CF6' : '#E5E7EB',
                    backgroundColor: ruleFreq === f.value ? '#EDE9FE' : '#FFFFFF',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '600',
                      color: ruleFreq === f.value ? '#7C3AED' : '#374151',
                    }}
                  >
                    {f.label}
                  </Text>
                  {ruleFreq === f.value && (
                    <View
                      style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#8B5CF6' }}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </View>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: '#374151',
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('subjects.dateRange')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 28 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>
                  {tr('subjects.start')} (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={ruleStart}
                  onChangeText={setRuleStart}
                  placeholder="2026-01-01"
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 14,
                    color: '#111827',
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>
                  {tr('subjects.end')} (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={ruleEnd}
                  onChangeText={setRuleEnd}
                  placeholder="2026-12-31"
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 14,
                    color: '#111827',
                  }}
                />
              </View>
            </View>
            <TouchableOpacity
              onPress={handleAddRule}
              style={{
                backgroundColor: '#8B5CF6',
                borderRadius: 14,
                paddingVertical: 16,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>{tr('subjects.addRuleBtn')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Add Pause Modal */}
      <Modal visible={pauseModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <ScrollView
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              maxHeight: '90%',
            }}
            contentContainerStyle={{ padding: 24, paddingBottom: insets.bottom + 32 }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 24,
              }}
            >
              <Text style={{ fontSize: 22, fontWeight: '800', color: '#111827' }}>
                🏖 {tr('subjects.addPausePeriod')}
              </Text>
              <TouchableOpacity onPress={() => setPauseModal(false)}>
                <X size={26} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: '#374151',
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
              style={{
                backgroundColor: '#F9FAFB',
                borderWidth: 1,
                borderColor: '#E5E7EB',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 13,
                fontSize: 15,
                color: '#111827',
                marginBottom: 22,
              }}
            />
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: '#374151',
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('subjects.dateRange')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 22 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>
                  {tr('subjects.start')} (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={pauseStart}
                  onChangeText={setPauseStart}
                  placeholder="2026-07-01"
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 14,
                    color: '#111827',
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>
                  {tr('subjects.end')} (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={pauseEnd}
                  onChangeText={setPauseEnd}
                  placeholder="2026-07-15"
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 14,
                    color: '#111827',
                  }}
                />
              </View>
            </View>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: '#374151',
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {tr('subjects.strategy')}
            </Text>
            <View style={{ gap: 8, marginBottom: 28 }}>
              {PAUSE_STRATEGIES.map((s) => (
                <TouchableOpacity
                  key={s.value}
                  onPress={() => setPauseStrategy(s.value)}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    borderWidth: 2,
                    borderColor: pauseStrategy === s.value ? '#8B5CF6' : '#E5E7EB',
                    backgroundColor: pauseStrategy === s.value ? '#EDE9FE' : '#FFFFFF',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '700',
                      color: pauseStrategy === s.value ? '#7C3AED' : '#374151',
                      marginBottom: 3,
                    }}
                  >
                    {s.label}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#9CA3AF' }}>{s.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={handleAddPause}
              style={{
                backgroundColor: '#8B5CF6',
                borderRadius: 14,
                paddingVertical: 16,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>{tr('subjects.addPauseBtn')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
