import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  AtSign,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SpecBadge } from '@/components/SpecBadge';
import { useAuthStore } from '@/store/useAuthStore';
import { GLOW_STYLES } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

export function RegisterScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const colors = useThemeColors();

  const user = useAuthStore((s) => s.user);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const lastError = useAuthStore((s) => s.lastError);
  const signUp = useAuthStore((s) => s.signUp);
  const clearError = useAuthStore((s) => s.clearError);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (user) {
      router.replace('/(tabs)/catalog');
    }
  }, [user, router]);

  const handleBack = () => {
    clearError();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleSignUp = async () => {
    const res = await signUp({
      username,
      email,
      password,
      confirmPassword,
    });
    if (res.ok && res.user) {
      router.replace('/(tabs)/catalog');
    } else if (res.ok && res.requiresEmailConfirmation) {
      router.replace('/login');
    }
  };

  const handleGoToLogin = () => {
    clearError();
    router.replace('/login');
  };

  return (
    <ScreenWrapper>
      <AppHeader
        title={t('auth.signUpTitle')}
        onBackPress={handleBack}
        showSettingsAction={false}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <NeonCard tone="secondary" className="p-4 gap-4">
            {/* Header */}
            <View className="gap-1">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-headline text-headline-md text-on-surface">
                  {t('auth.signUpTitle')}
                </Text>
                <SpecBadge
                  label={t('auth.supabaseBadge')}
                  variant="secondary"
                  mono
                  icon={<ShieldCheck size={11} color={colors.onSecondaryContainer} />}
                />
              </View>
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('auth.signUpSubtitle')}
              </Text>
            </View>

            {/* Error Banner */}
            {lastError ? (
              <View className="p-3 rounded bg-error-container border border-error/70 flex-row items-center gap-2">
                <AlertCircle size={16} color={colors.error} />
                <Text className="font-body text-body-sm text-on-error-container flex-1">
                  {t(`auth.errors.${lastError}`)}
                </Text>
              </View>
            ) : null}

            {/* Username Field */}
            <View className="gap-1.5">
              <Text className="font-label text-label-sm text-primary">
                {t('auth.usernameLabel')}
              </Text>
              <View className="flex-row items-center gap-2 px-3 rounded bg-surface border border-outline-variant">
                <AtSign size={16} color={colors.primary} />
                <TextInput
                  value={username}
                  onChangeText={(val) => {
                    setUsername(val);
                    if (lastError) clearError();
                  }}
                  placeholder={t('auth.usernamePlaceholder')}
                  placeholderTextColor={colors.onSurfaceVariant}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="username"
                  accessibilityLabel={t('auth.usernameLabel')}
                  className="flex-1 min-h-[46px] font-body text-body-md text-on-surface py-0"
                />
              </View>
              <Text className="font-mono text-mono-sm text-on-surface-variant">
                {t('auth.usernameHint')}
              </Text>
            </View>

            {/* Email Field */}
            <View className="gap-1.5">
              <Text className="font-label text-label-sm text-primary">
                {t('auth.emailLabel')}
              </Text>
              <View className="flex-row items-center gap-2 px-3 rounded bg-surface border border-outline-variant">
                <Mail size={16} color={colors.primary} />
                <TextInput
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (lastError) clearError();
                  }}
                  placeholder={t('auth.emailPlaceholder')}
                  placeholderTextColor={colors.onSurfaceVariant}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  accessibilityLabel={t('auth.emailLabel')}
                  className="flex-1 min-h-[46px] font-body text-body-md text-on-surface py-0"
                />
              </View>
            </View>

            {/* Password Field */}
            <View className="gap-1.5">
              <Text className="font-label text-label-sm text-primary">
                {t('auth.passwordLabel')}
              </Text>
              <View className="flex-row items-center gap-2 pl-3 pr-1 rounded bg-surface border border-outline-variant">
                <Lock size={16} color={colors.primary} />
                <TextInput
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (lastError) clearError();
                  }}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor={colors.onSurfaceVariant}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  returnKeyType="next"
                  accessibilityLabel={t('auth.passwordLabel')}
                  className="flex-1 min-h-[46px] font-body text-body-md text-on-surface py-0"
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? t('auth.hidePassword') : t('auth.showPassword')
                  }
                  className="w-11 h-11 items-center justify-center"
                >
                  {showPassword ? (
                    <EyeOff size={17} color={colors.onSurfaceVariant} />
                  ) : (
                    <Eye size={17} color={colors.onSurfaceVariant} />
                  )}
                </Pressable>
              </View>
            </View>

            {/* Confirm Password Field */}
            <View className="gap-1.5">
              <Text className="font-label text-label-sm text-primary">
                {t('auth.confirmPasswordLabel')}
              </Text>
              <View className="flex-row items-center gap-2 px-3 rounded bg-surface border border-outline-variant">
                <Lock size={16} color={colors.secondary} />
                <TextInput
                  value={confirmPassword}
                  onChangeText={(val) => {
                    setConfirmPassword(val);
                    if (lastError) clearError();
                  }}
                  placeholder={t('auth.confirmPasswordPlaceholder')}
                  placeholderTextColor={colors.onSurfaceVariant}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSignUp()}
                  accessibilityLabel={t('auth.confirmPasswordLabel')}
                  className="flex-1 min-h-[46px] font-body text-body-md text-on-surface py-0"
                />
              </View>
            </View>

            {/* Primary Submit Button */}
            <Pressable
              onPress={() => void handleSignUp()}
              disabled={isSubmitting}
              accessibilityRole="button"
              style={GLOW_STYLES.cyan}
              className="min-h-[48px] mt-1 rounded bg-primary flex-row items-center justify-center gap-2 active:opacity-85"
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <UserPlus size={18} color={colors.onPrimary} />
              )}
              <Text className="font-label text-label-lg text-on-primary">
                {t('auth.signUpButton')}
              </Text>
            </Pressable>

            {/* Navigate to dedicated Login screen */}
            <Pressable
              onPress={handleGoToLogin}
              accessibilityRole="button"
              className="min-h-[44px] items-center justify-center"
            >
              <Text className="font-body text-body-sm text-primary">
                {t('auth.switchToSignIn')}
              </Text>
            </Pressable>
          </NeonCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

