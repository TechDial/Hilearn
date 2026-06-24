import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Plus, X } from 'lucide-react-native';
import { useStore } from '@/utils/store';
import { generateInitialSchedule } from '@/utils/scheduler';
import { Subject, Settings } from '@/types';
import ColorPicker from '@/components/ColorPicker';
import { StatusBar } from 'expo-status-bar';

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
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
    { label: 'Sun', value: 0 },
    { label: 'Mon', value: 1 },
    { label: 'Tue', value: 2 },
    { label: 'Wed', value: 3 },
    { label: 'Thu', value: 4 },
    { label: 'Fri', value: 5 },
    { label: 'Sat', value: 6 },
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
      Alert.alert('Error', 'Please enter a subject name');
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
        Alert.alert('Required', 'Please enter your name');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (studyDays.length === 0) {
        Alert.alert('Required', 'Please select at least one study day');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (subjects.length === 0) {
        Alert.alert('Required', 'Please add at least one subject');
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
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top }}>
      <StatusBar style="dark" />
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
                backgroundColor: s <= step ? '#8B5CF6' : '#E5E7EB',
              }}
            />
          ))}
        </View>

        {/* Step 1: Welcome */}
        {step === 1 && (
          <View>
            <Text style={{ fontSize: 32, fontWeight: '600', color: '#111827', marginBottom: 8 }}>
              Welcome! 👋
            </Text>
            <Text style={{ fontSize: 16, color: '#6B7280', marginBottom: 32 }}>
              Let's set up your study schedule
            </Text>

            <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827', marginBottom: 8 }}>
              What's your name?
            </Text>
            <TextInput
              value={userName}
              onChangeText={setUserName}
              placeholder="Enter your name"
              style={{
                backgroundColor: '#F9FAFB',
                borderWidth: 1,
                borderColor: '#E5E7EB',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: '#111827',
                marginBottom: 24,
              }}
            />

            <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827', marginBottom: 8 }}>
              Study period
            </Text>
            <View style={{ gap: 12 }}>
              <View>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>Start Date</Text>
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-MM-DD"
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    color: '#111827',
                  }}
                />
              </View>
              <View>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>End Date</Text>
                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-MM-DD"
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    color: '#111827',
                  }}
                />
              </View>
            </View>
          </View>
        )}

        {/* Step 2: Study Preferences */}
        {step === 2 && (
          <View>
            <Text style={{ fontSize: 32, fontWeight: '600', color: '#111827', marginBottom: 8 }}>
              Study Preferences 📚
            </Text>
            <Text style={{ fontSize: 16, color: '#6B7280', marginBottom: 32 }}>
              Configure your daily schedule
            </Text>

            <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827', marginBottom: 8 }}>
              Daily subject limit
            </Text>
            <TextInput
              value={dailyLimit}
              onChangeText={setDailyLimit}
              keyboardType="number-pad"
              placeholder="3"
              style={{
                backgroundColor: '#F9FAFB',
                borderWidth: 1,
                borderColor: '#E5E7EB',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: '#111827',
                marginBottom: 24,
              }}
            />

            <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827', marginBottom: 12 }}>
              Which days do you study?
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
                    backgroundColor: studyDays.includes(day.value) ? '#8B5CF6' : '#F9FAFB',
                    borderWidth: 1,
                    borderColor: studyDays.includes(day.value) ? '#8B5CF6' : '#E5E7EB',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: studyDays.includes(day.value) ? '#FFFFFF' : '#6B7280',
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
                backgroundColor: '#F9FAFB',
                borderRadius: 12,
                padding: 16,
                borderWidth: 1,
                borderColor: '#E5E7EB',
              }}
            >
              <View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>
                  Reviews on any day
                </Text>
                <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                  Reviews can fall on non-study days
                </Text>
              </View>
              <Switch
                value={reviewAnyDay}
                onValueChange={setReviewAnyDay}
                trackColor={{ false: '#E5E7EB', true: '#8B5CF6' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        )}

        {/* Step 3: Add Subjects */}
        {step === 3 && (
          <View>
            <Text style={{ fontSize: 32, fontWeight: '600', color: '#111827', marginBottom: 8 }}>
              Add Subjects 📖
            </Text>
            <Text style={{ fontSize: 16, color: '#6B7280', marginBottom: 32 }}>
              What subjects will you study?
            </Text>

            <View
              style={{
                backgroundColor: '#F9FAFB',
                borderWidth: 1,
                borderColor: '#E5E7EB',
                borderRadius: 12,
                padding: 16,
                marginBottom: 24,
              }}
            >
              <TextInput
                value={newSubjectName}
                onChangeText={setNewSubjectName}
                placeholder="Subject name"
                style={{
                  fontSize: 16,
                  color: '#111827',
                  marginBottom: 16,
                }}
              />
              <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827', marginBottom: 12 }}>
                Pick a color
              </Text>
              <ColorPicker selectedColor={selectedColor} onSelectColor={setSelectedColor} />
              <TouchableOpacity
                onPress={addSubject}
                style={{
                  backgroundColor: '#8B5CF6',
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
                  Add Subject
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
                      backgroundColor: '#FFFFFF',
                      borderWidth: 1,
                      borderColor: '#E5E7EB',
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
                    <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: '#111827' }}>
                      {subject.name}
                    </Text>
                    <TouchableOpacity onPress={() => removeSubject(subject.id)}>
                      <X size={24} color="#6B7280" />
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
            <Text style={{ fontSize: 32, fontWeight: '600', color: '#111827', marginBottom: 8 }}>
              All Set! 🎉
            </Text>
            <Text style={{ fontSize: 16, color: '#6B7280', marginBottom: 32 }}>
              Review your configuration
            </Text>

            <View
              style={{
                backgroundColor: '#F9FAFB',
                borderWidth: 1,
                borderColor: '#E5E7EB',
                borderRadius: 12,
                padding: 20,
                gap: 16,
              }}
            >
              <View>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Name</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                  {userName}
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Period</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                  {startDate} → {endDate}
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Daily Limit</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                  {dailyLimit} subjects/day
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Subjects</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                  {subjects.length} subjects
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleFinish}
              style={{
                backgroundColor: '#8B5CF6',
                borderRadius: 12,
                paddingVertical: 16,
                alignItems: 'center',
                marginTop: 32,
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: '600', color: '#FFFFFF' }}>
                Generate Schedule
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
            borderTopColor: '#E5E7EB',
          }}
        >
          <TouchableOpacity
            onPress={handleNext}
            style={{
              backgroundColor: '#8B5CF6',
              borderRadius: 12,
              paddingVertical: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#FFFFFF' }}>Next</Text>
            <ChevronRight size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
