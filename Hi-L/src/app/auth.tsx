import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ScrollView, ActivityIndicator, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/utils/supabaseClient';
import { useTheme } from '@/utils/theme';
import { useTranslation, useLanguageStore } from '@/utils/i18n';
import { StatusBar } from 'expo-status-bar';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect, Path, G, Circle } from 'react-native-svg';
import * as WebBrowser from 'expo-web-browser';
import { Mail, Lock, ShieldCheck, User as UserIcon } from 'lucide-react-native';

WebBrowser.maybeCompleteAuthSession();

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const tr = useTranslation();
  const language = useLanguageStore((s) => s.language);

  const [isSignUp, setIsSignUp] = useState(false);
  const [useOtp, setUseOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userName, setUserName] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePasswordAuth = async () => {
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
              language: language,
            },
          },
        });
        if (error) throw error;
        Alert.alert('Success', 'Check your email for the confirmation link!');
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

  const handleSendOtp = async () => {
    if (!email.trim()) {
      Alert.alert(tr('common.error'), 'Please enter your email');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          data: {
            user_name: 'Student',
            language: language,
          }
        }
      });
      if (error) throw error;
      setOtpSent(true);
      Alert.alert('Code Sent', 'Please check your email for the 6-digit verification code!');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpToken.trim()) {
      Alert.alert(tr('common.error'), 'Please enter the verification code');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otpToken.trim(),
        type: 'email',
      });
      if (error) throw error;
    } catch (error: any) {
      Alert.alert('Verification Failed', error.message || 'Invalid or expired code');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'hilearn://',
        },
      });
      if (error) throw error;
    } catch (error: any) {
      Alert.alert('Google Sign-In Failed', error.message || 'An error occurred during authentication');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#7C3AED' }}>
      <StatusBar style="light" />

      {/* Purple Gradient SVG Background */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT}>
          <Defs>
            <SvgLinearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#DDD6FE" />
              <Stop offset="50%" stopColor="#A78BFA" />
              <Stop offset="100%" stopColor="#7C3AED" />
            </SvgLinearGradient>
          </Defs>
          <Rect width={SCREEN_WIDTH} height={SCREEN_HEIGHT} fill="url(#bgGrad)" />
        </Svg>
      </View>

      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingTop: insets.top + 40,
          paddingBottom: insets.bottom + 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimalist Icon and App Name Logo */}
        <View style={{ alignItems: 'center', marginBottom: 36 }}>
          <Svg width={80} height={80} viewBox="0 0 100 100">
            <Defs>
              <SvgLinearGradient id="bubbleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFFFFF" />
                <Stop offset="100%" stopColor="#F3E8FF" />
              </SvgLinearGradient>
            </Defs>
            {/* Friendly rounded speech bubble representing "Hi" */}
            <Path
              d="M 50 15 C 75 15 90 32 90 50 C 90 65 77 77 62 81 L 65 91 L 52 85 C 51.3 85 50.6 85 50 85 C 25 85 10 68 10 50 C 10 32 25 15 50 15 Z"
              fill="url(#bubbleGrad)"
            />
            {/* Minimalist open book symbol representing "learn" */}
            <Path
              d="M 30 45 C 40 37 49 43 49 43 C 49 43 58 37 68 45 L 68 63 C 58 55 49 61 49 61 C 49 61 40 55 30 63 Z"
              fill="#7C3AED"
            />
            {/* Center line separator for pages */}
            <Path
              d="M 49 43 L 49 61"
              stroke="#F3E8FF"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            {/* Floating knowledge spark above the book */}
            <Path
              d="M 49 25 L 51 30 L 56 31.5 L 51 33 L 49 38 L 47 33 L 42 31.5 L 47 30 Z"
              fill="#7C3AED"
            />
          </Svg>
          <Text
            style={{
              fontSize: 38,
              marginTop: 16,
              letterSpacing: -1,
              textAlign: 'center',
            }}
          >
            <Text style={{ fontWeight: '900', color: '#FFFFFF' }}>Hi</Text>
            <Text style={{ fontWeight: '300', color: '#F3E8FF' }}>Learn</Text>
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: '#F3E8FF',
              marginTop: 4,
              fontWeight: '500',
            }}
          >
            Smart Study Planning & SRS Reviews
          </Text>
        </View>

        {/* Main Card */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.15,
            shadowRadius: 20,
            elevation: 10,
          }}
        >
          <Text
            style={{
              fontSize: 22,
              fontWeight: '800',
              color: '#1F2937',
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            {useOtp ? 'Email Code Login' : isSignUp ? 'Create Account' : 'Welcome Back'}
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: '#6B7280',
              textAlign: 'center',
              marginBottom: 24,
            }}
          >
            {useOtp
              ? 'Receive a 6-digit code in your email to login'
              : isSignUp
              ? 'Sign up to start planning your studies'
              : 'Sign in to access your study schedules'}
          </Text>

          {/* Form Fields */}
          {isSignUp && !useOtp && (
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 6 }}>
                NAME
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 14 }}>
                <UserIcon size={18} color="#9CA3AF" style={{ marginRight: 10 }} />
                <TextInput
                  value={userName}
                  onChangeText={setUserName}
                  placeholder="Your Name"
                  placeholderTextColor="#9CA3AF"
                  style={{ flex: 1, paddingVertical: 12, fontSize: 15, color: '#1F2937' }}
                />
              </View>
            </View>
          )}

          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 6 }}>
              EMAIL
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 14 }}>
              <Mail size={18} color="#9CA3AF" style={{ marginRight: 10 }} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="email@example.com"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                keyboardType="email-address"
                style={{ flex: 1, paddingVertical: 12, fontSize: 15, color: '#1F2937' }}
              />
            </View>
          </View>

          {!useOtp && (
            <View style={{ marginBottom: 24 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 6 }}>
                PASSWORD
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 14 }}>
                <Lock size={18} color="#9CA3AF" style={{ marginRight: 10 }} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry
                  autoCapitalize="none"
                  style={{ flex: 1, paddingVertical: 12, fontSize: 15, color: '#1F2937' }}
                />
              </View>
            </View>
          )}

          {useOtp && otpSent && (
            <View style={{ marginBottom: 24 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 6 }}>
                VERIFICATION CODE (6-DIGITS)
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 14 }}>
                <ShieldCheck size={18} color="#9CA3AF" style={{ marginRight: 10 }} />
                <TextInput
                  value={otpToken}
                  onChangeText={setOtpToken}
                  placeholder="123456"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  style={{ flex: 1, paddingVertical: 12, fontSize: 15, color: '#1F2937', letterSpacing: 2 }}
                />
              </View>
            </View>
          )}

          {/* Primary Action Button */}
          <TouchableOpacity
            onPress={
              useOtp
                ? otpSent
                  ? handleVerifyOtp
                  : handleSendOtp
                : handlePasswordAuth
            }
            disabled={loading}
            style={{
              backgroundColor: '#8B5CF6',
              borderRadius: 12,
              paddingVertical: 14,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>
                {useOtp
                  ? otpSent
                    ? 'Verify & Sign In'
                    : 'Send Verification Code'
                  : isSignUp
                  ? 'Sign Up'
                  : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Switch between Password and OTP */}
          <TouchableOpacity
            onPress={() => {
              setUseOtp(!useOtp);
              setOtpSent(false);
            }}
            style={{ alignSelf: 'center', paddingVertical: 6, marginBottom: 16 }}
          >
            <Text style={{ fontSize: 13, color: '#6D28D9', fontWeight: '600' }}>
              {useOtp ? 'Use Password Sign In' : 'Use Email Verification Code'}
            </Text>
          </TouchableOpacity>

          {/* Divider */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: '#E5E7EB' }} />
            <Text style={{ marginHorizontal: 12, fontSize: 12, color: '#9CA3AF', fontWeight: '600' }}>OR</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: '#E5E7EB' }} />
          </View>

          {/* Google Auth Button */}
          <TouchableOpacity
            onPress={handleGoogleAuth}
            disabled={loading}
            style={{
              flexDirection: 'row',
              borderWidth: 1,
              borderColor: '#D1D5DB',
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
              backgroundColor: '#FFFFFF',
            }}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" style={{ marginRight: 10 }}>
              <Path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <Path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <Path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                fill="#FBBC05"
              />
              <Path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                fill="#EA4335"
              />
            </Svg>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#374151' }}>
              Continue with Google
            </Text>
          </TouchableOpacity>

          {/* Toggle between Sign In / Sign Up */}
          {!useOtp && (
            <TouchableOpacity
              onPress={() => setIsSignUp(!isSignUp)}
              style={{ padding: 4, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 13, color: '#6D28D9', fontWeight: '600' }}>
                {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
