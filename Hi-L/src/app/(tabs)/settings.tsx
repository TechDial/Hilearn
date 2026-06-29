import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Switch, Modal, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/utils/store';
import { useState } from 'react';
import { User, Calendar, BookOpen, Trash2, RotateCcw, Globe, Download, Database, LogOut } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useTranslation, useLanguageStore, LANGUAGES, SupportedLanguage } from '@/utils/i18n';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { supabase } from '@/utils/supabaseClient';

const DAY_KEYS = [
  { key: 'days.sun', value: 0 },
  { key: 'days.mon', value: 1 },
  { key: 'days.tue', value: 2 },
  { key: 'days.wed', value: 3 },
  { key: 'days.thu', value: 4 },
  { key: 'days.fri', value: 5 },
  { key: 'days.sat', value: 6 },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const tr = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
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
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      await supabase.auth.signOut();
      setShowLogoutModal(false);
    } catch (error: any) {
      Alert.alert('Logout Error', error.message || 'An error occurred during logout');
    } finally {
      setLogoutLoading(false);
    }
  };

  const toggleDay = (day: number) => {
    if (studyDays.includes(day)) {
      setStudyDays(studyDays.filter((d) => d !== day));
    } else {
      setStudyDays([...studyDays, day].sort());
    }
  };

  const handleSave = () => {
    if (studyDays.length === 0) {
      Alert.alert(tr('common.required'), tr('settings_alerts.studyDayRequired'));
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

  const changeLanguage = async (code: SupportedLanguage) => {
    setLanguage(code);
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      await supabase.from('profiles').update({ language: code }).eq('id', session.user.id);
    }
  };

  const handleReset = () => {
    Alert.alert(
      tr('settings_alerts.resetTitle'),
      tr('settings_alerts.resetMessage'),
      [
        { text: tr('common.cancel'), style: 'cancel' },
        { text: tr('common.reset'), style: 'destructive', onPress: resetApp },
      ]
    );
  };

  const handleExport = async (type: 'sessions' | 'reviews' | 'all') => {
    try {
      let csv = '';
      if (type === 'sessions' || type === 'all') {
        if (type === 'all') csv += '--- SESSIONS ---\n';
        csv += 'id,subjectId,date,duration,type,topic,stats.correct,stats.total,tags\n';
        sessions.forEach(s => {
          csv += `${s.id},${s.subjectId},${s.date},${s.duration || ''},${s.type},"${s.topic || ''}",${s.stats?.correct || ''},${s.stats?.total || ''},"${(s.tags || []).join(';')}"\n`;
        });
      }
      if (type === 'reviews' || type === 'all') {
        if (type === 'all') csv += '\n--- REVIEWS ---\n';
        csv += 'id,subjectId,sessionId,status,originalDate,title\n';
        reviews.forEach(r => {
          csv += `${r.id},${r.subjectId},${r.sessionId},${r.status},${r.originalDate},"${r.title || ''}"\n`;
        });
      }
      const filename = `hilearn_export_${type}_${Date.now()}.csv`;
      const fileUri = `${FileSystem.documentDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Alert.alert('Error', 'Sharing is not available on this device');
      }
    } catch (e) {
      Alert.alert('Export Failed', String(e));
    }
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
        <Text style={{ fontSize: 26, fontWeight: '800', color: '#111827' }}>⚙️ {tr('settings.title')}</Text>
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
              {tr('tabs.subjects')}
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
              {tr('subjects.sessions')}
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
              {tr('progress.completed')}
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
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>{tr('settings.profile')}</Text>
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
            {tr('settings.yourName')}
          </Text>
          <TextInput
            value={userName}
            onChangeText={setUserName}
            placeholder={tr('settings.namePlaceholder')}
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
              {tr('settings.studySchedule')}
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
            {tr('settings.dailySubjectLimit')}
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
            {tr('settings.studyPeriod')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>{tr('subjects.startDate')}</Text>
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
              <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 6 }}>{tr('subjects.endDate')}</Text>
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
            {tr('settings.studyDays')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 20 }}>
            {DAY_KEYS.map((day) => (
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
                  {tr(day.key)}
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
                {tr('settings.reviewsAnyDay')}
              </Text>
              <Text style={{ fontSize: 12, color: '#9CA3AF', marginTop: 2 }}>
                {tr('settings.reviewsAnyDayDesc')}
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

        {/* Language section */}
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
            <View style={{ backgroundColor: '#DBEAFE', borderRadius: 10, padding: 8 }}>
              <Globe size={20} color="#3B82F6" />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>
              {tr('settings.language')}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {LANGUAGES.map((lang) => (
              <TouchableOpacity
                key={lang.code}
                onPress={() => changeLanguage(lang.code)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: language === lang.code ? '#DBEAFE' : '#F3F4F6',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: language === lang.code ? '#3B82F6' : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '700',
                    color: language === lang.code ? '#2563EB' : '#4B5563',
                  }}
                >
                  {lang.nativeLabel}
                </Text>
              </TouchableOpacity>
            ))}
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
            {saved ? `✅ ${tr('common.saved')}` : tr('settings.saveChanges')}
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
              <Text style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{tr('settings.version')}</Text>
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

        {/* Account Settings */}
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
            <View style={{ backgroundColor: '#F3E8FF', borderRadius: 10, padding: 8 }}>
              <User size={20} color="#8B5CF6" />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>
              Account
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowLogoutModal(true)}
            style={{
              backgroundColor: '#F3F4F6',
              borderRadius: 12,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <LogOut size={16} color="#EF4444" />
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#EF4444' }}>
              Log Out
            </Text>
          </TouchableOpacity>
        </View>

        {/* Export Data */}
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
            <View style={{ backgroundColor: '#E0F2FE', borderRadius: 10, padding: 8 }}>
              <Database size={20} color="#0284C7" />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>
              {tr('settings.exportData')}
            </Text>
          </View>

          <View style={{ gap: 12 }}>
            <TouchableOpacity
              onPress={() => handleExport('sessions')}
              style={{
                backgroundColor: '#F3F4F6',
                borderRadius: 12,
                paddingVertical: 14,
                paddingHorizontal: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Download size={16} color="#4B5563" />
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#4B5563' }}>
                {tr('settings.exportSessions')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleExport('reviews')}
              style={{
                backgroundColor: '#F3F4F6',
                borderRadius: 12,
                paddingVertical: 14,
                paddingHorizontal: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Download size={16} color="#4B5563" />
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#4B5563' }}>
                {tr('settings.exportReviews')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleExport('all')}
              style={{
                backgroundColor: '#0284C7',
                borderRadius: 12,
                paddingVertical: 14,
                paddingHorizontal: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Database size={16} color="#FFFFFF" />
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
                {tr('settings.exportAll')}
              </Text>
            </TouchableOpacity>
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
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#EF4444' }}>{tr('settings.dangerZone')}</Text>
          </View>
          <Text style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 16, lineHeight: 20 }}>
            {tr('settings.resetAppDescription')}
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
              {tr('settings.resetApp')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 24,
              width: '100%',
              maxWidth: 320,
              borderWidth: 1,
              borderColor: '#E5E7EB',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.1,
              shadowRadius: 20,
              elevation: 5,
            }}
          >
            <Text
              style={{
                fontSize: 20,
                fontWeight: '800',
                color: '#111827',
                textAlign: 'center',
                marginBottom: 8,
              }}
            >
              Log Out
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: '#6B7280',
                textAlign: 'center',
                marginBottom: 24,
                lineHeight: 20,
              }}
            >
              Are you sure you want to log out of your HiLearn account?
            </Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
                onPress={() => setShowLogoutModal(false)}
                style={{
                  flex: 1,
                  backgroundColor: '#F3F4F6',
                  borderRadius: 12,
                  paddingVertical: 14,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#4B5563' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleLogout}
                disabled={logoutLoading}
                style={{
                  flex: 1,
                  backgroundColor: '#EF4444',
                  borderRadius: 12,
                  paddingVertical: 14,
                  alignItems: 'center',
                  opacity: logoutLoading ? 0.7 : 1,
                }}
              >
                {logoutLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>Log Out</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
