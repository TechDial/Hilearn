import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/utils/supabaseClient';
import { useTheme } from '@/utils/theme';
import { useTranslation } from '@/utils/i18n';
import { StatusBar } from 'expo-status-bar';

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const tr = useTranslation();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(tr('common.error'), 'Please fill in all fields');
      return;
    }
    if (isSignUp && !userName.trim()) {
      Alert.alert(tr('common.error'), 'Please enter your name');
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
          options: {
            data: {
              user_name: userName.trim(),
            },
          },
        });
        if (error) throw error;
        Alert.alert('Success', 'Check your email for confirmation link if required!');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim(),
        });
        if (error) throw error;
      }
    } catch (error: any) {
      Alert.alert('Auth Failed', error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View
          style={{
            backgroundColor: t.card,
            borderRadius: 24,
            padding: 24,
            borderWidth: 1,
            borderColor: t.border,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.05,
            shadowRadius: 12,
            elevation: 2,
          }}
        >
          <Text
            style={{
              fontSize: 28,
              fontWeight: '800',
              color: t.text,
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            {isSignUp ? 'Create Account' : 'Welcome Back'}
          </Text>
          <Text
            style={{
              fontSize: 15,
              color: t.textMuted,
              textAlign: 'center',
              marginBottom: 32,
            }}
          >
            {isSignUp ? 'Sign up to start planning studies' : 'Sign in to access your study schedules'}
          </Text>

          {isSignUp && (
            <View style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: t.text,
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                Name
              </Text>
              <TextInput
                value={userName}
                onChangeText={setUserName}
                placeholder="Your Name"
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
                }}
              />
            </View>
          )}

          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: t.text,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Email
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="email@example.com"
              placeholderTextColor={t.textFaint}
              autoCapitalize="none"
              keyboardType="email-address"
              style={{
                backgroundColor: t.cardAlt,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: t.text,
              }}
            />
          </View>

          <View style={{ marginBottom: 32 }}>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: t.text,
                marginBottom: 8,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              Password
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={t.textFaint}
              secureTextEntry
              autoCapitalize="none"
              style={{
                backgroundColor: t.cardAlt,
                borderWidth: 1,
                borderColor: t.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: t.text,
              }}
            />
          </View>

          <TouchableOpacity
            onPress={handleAuth}
            disabled={loading}
            style={{
              backgroundColor: t.accent,
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>
                {isSignUp ? 'Sign Up' : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsSignUp(!isSignUp)}
            style={{ padding: 4, alignItems: 'center' }}
          >
            <Text style={{ fontSize: 14, color: t.accentText, fontWeight: '600' }}>
              {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
