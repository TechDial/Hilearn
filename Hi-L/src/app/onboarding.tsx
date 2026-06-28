import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Plus, X } from 'lucide-react-native';
import { useStore } from '@/utils/store';
import { useTranslation } from '@/utils/i18n';
import { generateInitialSchedule } from '@/utils/scheduler';
import { Subject, Settings } from '@/types';
import ColorPicker from '@/components/ColorPicker';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@/utils/theme';

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const tr = useTranslation();
  const t = useTheme();
  const completeSetup = useStore((state) => state.completeSetup);

  const [step, setStep] = useState(1);
  const [userName, setUserName] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [dailyLimit, setDailyLimit] = useState('3');
  const [studyDays, setStudyDays] = useState([1, 2, 3, 4, 5]); // Mon-Fri
  // NEW: separate review days configuration
  const [reviewAnyDay, setReviewAnyDay] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [selectedColor, setSelectedColor] = useState('#8B5CF6');

  const daysOfWeek = [
    { label: tr('days.sun'), value: 0 },
    { label: tr('days.mon'), value: 1 },
    { label: tr('days.tue'), value: 2 },
    { label: tr('days.wed'), value: 3 },
    { label: tr('days.thu'), value: 4 },
    { label: tr('days.fri'), value: 5 },
    { label: tr('days.sat'), value: 6 },
  ];

  const toggleDay = (day: number) => {
    if (studyDays.includes(day)) {
      setStudyDays(studyDays.filter((d) => d !== day));
    } else {
      setStudyDays([...studyDays, day].sort());
    }
  };

  const addSubject = () => {
    if (!newSubjectName.trim()) {
      Alert.alert(tr('common.error'), tr('subjects.enterSubjectName'));
      return;
    }
    const newSubject: Subject = {
      id: `${Date.now()}-${Math.random()}`,
      name: newSubjectName.trim(),
      color: selectedColor,
    };
    setSubjects([...subjects, newSubject]);
    setNewSubjectName('');
    setSelectedColor('#8B5CF6');
  };

  const removeSubject = (id: string) => {
    setSubjects(subjects.filter((s) => s.id !== id));
  };

  const handleNext = () => {
    if (step === 1) {
      if (!userName.trim()) {
        Alert.alert(tr('common.required'), tr('onboarding.enterName'));
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (studyDays.length === 0) {
        Alert.alert(tr('common.required'), tr('onboarding.selectStudyDay'));
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (subjects.length === 0) {
        Alert.alert(tr('common.required'), tr('onboarding.addSubject'));
        return;
      }
      setStep(4);
    }
  };

  const handleFinish = () => {
    const settings: Settings = {
      userName: userName.trim(),
      startDate,
      endDate,
      dailySubjectLimit: parseInt(dailyLimit) || 3,
      subjectWeights: {},
      studyDays,
      studyHolidays: false,
      reviewAnyDay,
      reviewHolidays: false,
    };

    const schedule = generateInitialSchedule(subjects, settings);
    completeSetup(subjects, settings, schedule);
    router.replace('/(tabs)' as any);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }}
      >
        {/* Progress Indicator */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 24, marginBottom: 32 }}>
          {[1, 2, 3, 4].map((s) => (
            <View
              key={s}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                backgroundColor: s <= step ? t.accent : t.border,
              }}
            />
          ))}
        </View>

        {/* Step 1: Welcome */}
        {step === 1 && (
          <View>
            <Text style={{ fontSize: 26, fontWeight: '800', color: t.text, marginBottom: 8 }}>
              {tr('onboarding.welcome')} 👋
            </Text>
            <Text style={{ fontSize: 16, color: t.textMuted, marginBottom: 32 }}>
              {tr('onboarding.welcomeDesc')}
            </Text>

            <Text style={{ fontSize: 13, fontWeight: '700', color: t.text, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {tr('onboarding.whatIsName')}
            </Text>
            <TextInput
              value={userName}
              onChangeText={setUserName}
              placeholder={tr('onboarding.namePlaceholder')}
              placeholderTextColor={t.textFaint}
              style={{
                backgroundColor: t.card,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: t.text,
                marginBottom: 24,
              }}
            />

            <Text style={{ fontSize: 13, fontWeight: '700', color: t.text, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {tr('onboarding.studyPeriod')}
            </Text>
            <View style={{ gap: 12 }}>
              <View>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 6 }}>{tr('subjects.start')}</Text>
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={t.textFaint}
                  style={{
                    backgroundColor: t.card,
                    borderWidth: 1,
                    borderColor: t.border,
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    color: t.text,
                  }}
                />
              </View>
              <View>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 6 }}>{tr('subjects.end')}</Text>
                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={t.textFaint}
                  style={{
                    backgroundColor: t.card,
                    borderWidth: 1,
                    borderColor: t.border,
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    color: t.text,
                  }}
                />
              </View>
            </View>
          </View>
        )}

        {/* Step 2: Study Preferences */}
        {step === 2 && (
          <View>
            <Text style={{ fontSize: 26, fontWeight: '800', color: t.text, marginBottom: 8 }}>
              {tr('onboarding.studyPrefs')} 📚
            </Text>
            <Text style={{ fontSize: 16, color: t.textMuted, marginBottom: 32 }}>
              {tr('onboarding.studyPrefsDesc')}
            </Text>

            <Text style={{ fontSize: 13, fontWeight: '700', color: t.text, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {tr('onboarding.dailyLimit')}
            </Text>
            <TextInput
              value={dailyLimit}
              onChangeText={setDailyLimit}
              keyboardType="number-pad"
              placeholder="3"
              placeholderTextColor={t.textFaint}
              style={{
                backgroundColor: t.card,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: t.text,
                marginBottom: 24,
              }}
            />

            <Text style={{ fontSize: 13, fontWeight: '700', color: t.text, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {tr('onboarding.whichDays')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {daysOfWeek.map((day) => (
                <TouchableOpacity
                  key={day.value}
                  onPress={() => toggleDay(day.value)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 8,
                    backgroundColor: studyDays.includes(day.value) ? t.accent : t.card,
                    borderWidth: 1,
                    borderColor: studyDays.includes(day.value) ? t.accent : t.border,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: studyDays.includes(day.value) ? '#FFFFFF' : t.textMuted,
                    }}
                  >
                    {day.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Reviews on any day toggle */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 24,
                backgroundColor: t.card,
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: t.border,
              }}
            >
              <View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: t.text }}>
                  {tr('settings.reviewsAnyDay')}
                </Text>
                <Text style={{ fontSize: 12, color: t.textMuted, marginTop: 2 }}>
                  {tr('settings.reviewsAnyDayDesc')}
                </Text>
              </View>
              <Switch
                value={reviewAnyDay}
                onValueChange={setReviewAnyDay}
                trackColor={{ false: t.border, true: t.accent }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        )}

        {/* Step 3: Add Subjects */}
        {step === 3 && (
          <View>
            <Text style={{ fontSize: 26, fontWeight: '800', color: t.text, marginBottom: 8 }}>
              {tr('onboarding.addSubjects')} 📖
            </Text>
            <Text style={{ fontSize: 16, color: t.textMuted, marginBottom: 32 }}>
              {tr('onboarding.addSubjectsDesc')}
            </Text>

            <View
              style={{
                backgroundColor: t.card,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 12,
                padding: 16,
                marginBottom: 24,
              }}
            >
              <TextInput
                value={newSubjectName}
                onChangeText={setNewSubjectName}
                placeholder={tr('subjects.subjectNamePlaceholder')}
                placeholderTextColor={t.textFaint}
                style={{
                  fontSize: 16,
                  color: t.text,
                  marginBottom: 16,
                }}
              />
              <Text style={{ fontSize: 13, fontWeight: '700', color: t.text, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                {tr('onboarding.pickColor')}
              </Text>
              <ColorPicker selectedColor={selectedColor} onSelectColor={setSelectedColor} />
              <TouchableOpacity
                onPress={addSubject}
                style={{
                  backgroundColor: t.accent,
                  borderRadius: 8,
                  paddingVertical: 12,
                  alignItems: 'center',
                  marginTop: 16,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Plus size={20} color="#FFFFFF" />
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#FFFFFF' }}>
                  {tr('subjects.addSubjectBtn')}
                </Text>
              </TouchableOpacity>
            </View>

            {subjects.length > 0 && (
              <View style={{ gap: 12 }}>
                {subjects.map((subject) => (
                  <View
                    key={subject.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: t.card,
                      borderWidth: 1,
                      borderColor: t.border,
                      borderRadius: 12,
                      padding: 16,
                    }}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: subject.color,
                        marginRight: 12,
                      }}
                    />
                    <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: t.text }}>
                      {subject.name}
                    </Text>
                    <TouchableOpacity onPress={() => removeSubject(subject.id)}>
                      <X size={24} color={t.textMuted} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Step 4: Preview */}
        {step === 4 && (
          <View>
            <Text style={{ fontSize: 26, fontWeight: '800', color: t.text, marginBottom: 8 }}>
              {tr('onboarding.allSet')} 🎉
            </Text>
            <Text style={{ fontSize: 16, color: t.textMuted, marginBottom: 32 }}>
              {tr('onboarding.allSetDesc')}
            </Text>

            <View
              style={{
                backgroundColor: t.card,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 12,
                padding: 20,
                gap: 16,
              }}
            >
              <View>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 4 }}>{tr('onboarding.namePlaceholder')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: t.text }}>
                  {userName}
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 4 }}>{tr('onboarding.studyPeriod')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: t.text }}>
                  {startDate} → {endDate}
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 4 }}>{tr('onboarding.dailyLimit')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: t.text }}>
                  {dailyLimit} subjects/day
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 12, color: t.textMuted, marginBottom: 4 }}>{tr('tabs.subjects')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: t.text }}>
                  {subjects.length} subjects
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleFinish}
              style={{
                backgroundColor: t.accent,
                borderRadius: 12,
                paddingVertical: 16,
                alignItems: 'center',
                marginTop: 32,
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: '600', color: '#FFFFFF' }}>
                {tr('onboarding.generateSchedule')}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Next Button */}
      {step < 4 && (
        <View
          style={{
            padding: 24,
            paddingBottom: insets.bottom + 24,
            borderTopWidth: 1,
            borderTopColor: t.border,
            backgroundColor: t.bg,
          }}
        >
          <TouchableOpacity
            onPress={handleNext}
            style={{
              backgroundColor: t.accent,
              borderRadius: 12,
              paddingVertical: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#FFFFFF' }}>{tr('onboarding.next')}</Text>
            <ChevronRight size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
