import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/utils/store';
import { useState } from 'react';
import { User, Calendar, BookOpen, Trash2, RotateCcw } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';

const DAYS = [
  { label: 'Sun', value: 0 },
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const resetApp = useStore((s) => s.resetApp);
  const reviews = useStore((s) => s.reviews);
  const sessions = useStore((s) => s.sessions);
  const subjects = useStore((s) => s.subjects);

  const [userName, setUserName] = useState(settings.userName || '');
  const [dailyLimit, setDailyLimit] = useState(settings.dailySubjectLimit.toString());
  const [startDate, setStartDate] = useState(settings.startDate);
  const [endDate, setEndDate] = useState(settings.endDate);
  const [studyDays, setStudyDays] = useState<number[]>(settings.studyDays || [1, 2, 3, 4, 5]);
  const [reviewAnyDay, setReviewAnyDay] = useState(settings.reviewAnyDay ?? true);
  const [saved, setSaved] = useState(false);

  const toggleDay = (day: number) => {
    if (studyDays.includes(day)) {
      setStudyDays(studyDays.filter((d) => d !== day));
    } else {
      setStudyDays([...studyDays, day].sort());
    }
  };

  const handleSave = () => {
    if (studyDays.length === 0) {
      Alert.alert('Required', 'Select at least one study day');
      return;
    }
    updateSettings({
      userName: userName.trim(),
      dailySubjectLimit: parseInt(dailyLimit) || 3,
      startDate,
      endDate,
      studyDays,
      reviewAnyDay,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    Alert.alert(
      '⚠️ Reset App',
      'This permanently deletes ALL your data including subjects, schedules, and sessions. Cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset Everything', style: 'destructive', onPress: resetApp },
      ]
    );
  };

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
        <Text style={{ fontSize: 26, fontWeight: '800', color: '#111827' }}>⚙️ Settings</Text>
        <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 4 }}>
          Manage your study preferences
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32 }}
      >
        {/* Stats overview */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: '#EDE9FE',
              borderRadius: 14,
              padding: 14,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#7C3AED' }}>
              {subjects.length}
            </Text>
            <Text style={{ fontSize: 11, color: '#7C3AED', fontWeight: '600', marginTop: 3 }}>
              Subjects
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: '#D1FAE5',
              borderRadius: 14,
              padding: 14,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#065F46' }}>
              {sessions.length}
            </Text>
            <Text style={{ fontSize: 11, color: '#065F46', fontWeight: '600', marginTop: 3 }}>
              Sessions
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: '#FEF3C7',
              borderRadius: 14,
              padding: 14,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#92400E' }}>
              {reviews.filter((r) => r.status === 'completed').length}
            </Text>
            <Text style={{ fontSize: 11, color: '#92400E', fontWeight: '600', marginTop: 3 }}>
              Reviews Done
            </Text>
          </View>
        </View>

        {/* Profile section */}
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <View style={{ backgroundColor: '#EDE9FE', borderRadius: 10, padding: 8 }}>
              <User size={20} color="#8B5CF6" />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>Profile</Text>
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
            Your Name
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
              paddingVertical: 13,
              fontSize: 15,
              color: '#111827',
            }}
          />
        </View>

        {/* Study schedule section */}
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <View style={{ backgroundColor: '#D1FAE5', borderRadius: 10, padding: 8 }}>
              <Calendar size={20} color="#10B981" />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>
              Study Schedule
            </Text>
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
            Daily Subject Limit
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
              paddingVertical: 13,
              fontSize: 15,
              color: '#111827',
              marginBottom: 20,
            }}
          />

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
            Study Period
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
            <View style={{ flex: 1 }}>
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
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 14,
                  color: '#111827',
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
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
              marginBottom: 12,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Study Days
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 20 }}>
            {DAYS.map((day) => (
              <TouchableOpacity
                key={day.value}
                onPress={() => toggleDay(day.value)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 10,
                  backgroundColor: studyDays.includes(day.value) ? '#8B5CF6' : '#F3F4F6',
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: studyDays.includes(day.value) ? '#FFFFFF' : '#6B7280',
                  }}
                >
                  {day.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 4,
            }}
          >
            <View>
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#111827' }}>
                Reviews on any day
              </Text>
              <Text style={{ fontSize: 12, color: '#9CA3AF', marginTop: 2 }}>
                Allow reviews outside study days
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

        {/* Save button */}
        <TouchableOpacity
          onPress={handleSave}
          style={{
            backgroundColor: saved ? '#10B981' : '#8B5CF6',
            borderRadius: 14,
            paddingVertical: 16,
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>
            {saved ? '✅ Saved!' : 'Save Changes'}
          </Text>
        </TouchableOpacity>

        {/* About */}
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
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 12 }}>
            About HiLearn
          </Text>
          <Text style={{ fontSize: 14, color: '#6B7280', lineHeight: 22, marginBottom: 8 }}>
            HiLearn uses Spaced Repetition (SRS) to schedule your reviews at optimal intervals based
            on the Ebbinghaus Forgetting Curve — so you remember more with less effort.
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: '#F9FAFB',
                borderRadius: 10,
                padding: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>v2.0</Text>
              <Text style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>Version</Text>
            </View>
            <View
              style={{
                flex: 1,
                backgroundColor: '#F9FAFB',
                borderRadius: 10,
                padding: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>SRS</Text>
              <Text style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>Algorithm</Text>
            </View>
          </View>
        </View>

        {/* Danger zone */}
        <View
          style={{
            backgroundColor: '#FFF5F5',
            borderRadius: 20,
            padding: 20,
            borderWidth: 1,
            borderColor: '#FCA5A5',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Trash2 size={20} color="#EF4444" />
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#EF4444' }}>Danger Zone</Text>
          </View>
          <Text style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 16, lineHeight: 20 }}>
            Resetting deletes all subjects, schedules, sessions, and settings permanently. This
            cannot be undone.
          </Text>
          <TouchableOpacity
            onPress={handleReset}
            style={{
              backgroundColor: '#FEE2E2',
              borderWidth: 1,
              borderColor: '#FCA5A5',
              borderRadius: 12,
              paddingVertical: 13,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <RotateCcw size={18} color="#EF4444" />
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#EF4444' }}>
              Reset All Data
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
