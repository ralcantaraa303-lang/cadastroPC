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
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SpecBadge } from '@/components/SpecBadge';
import { useAuthStore } from '@/store/useAuthStore';
import { GLOW_STYLES } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

export function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const colors = useThemeColors();

  const user = useAuthStore((s) => s.user);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const lastError = useAuthStore((s) => s.lastError);
  const confirmationPending = useAuthStore((s) => s.confirmationPending);
  const signIn = useAuthStore((s) => s.signIn);
  const clearError = useAuthStore((s) => s.clearError);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    // Clear stale error messages when entering Login screen, keeping confirmation banner if redirected from Register
    if (useAuthStore.getState().lastError) {
      useAuthStore.setState({ lastError: null });
    }
  }, []);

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

  const handleSignIn = async () => {
    const res = await signIn({ email, password });
    if (res.ok && res.user) {
      router.replace('/(tabs)/catalog');
    }
  };

  const handleGoToRegister = () => {
    clearError();
    router.replace('/register');
  };

  return (
    <ScreenWrapper>
      <AppHeader
        title={t('auth.signInTitle')}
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
          <NeonCard tone="primary" className="p-4 gap-4">
            {/* Header */}
            <View className="gap-1">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-headline text-headline-md text-on-surface">
                  {t('auth.signInTitle')}
                </Text>
                <SpecBadge
                  label={t('auth.supabaseBadge')}
                  variant="secondary"
                  mono
                  icon={<ShieldCheck size={11} color={colors.onSecondaryContainer} />}
                />
              </View>
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('auth.signInSubtitle')}
              </Text>
            </View>

            {/* Email Confirmation Notice (when redirected from Register) */}
            {confirmationPending ? (
              <View className="p-3 rounded bg-success-container border border-success/70 gap-1">
                <Text className="font-label text-label-md text-on-success-container">
                  {t('auth.confirmationPendingTitle')}
                </Text>
                <Text className="font-body text-body-sm text-on-success-container">
                  {t('auth.confirmationPendingMessage')}
                </Text>
              </View>
            ) : null}

            {/* Error Banner */}
            {lastError ? (
              <View className="p-3 rounded bg-error-container border border-error/70 flex-row items-center gap-2">
                <AlertCircle size={16} color={colors.error} />
                <Text className="font-body text-body-sm text-on-error-container flex-1">
                  {t(`auth.errors.${lastError}`)}
                </Text>
              </View>
            ) : null}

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
                  textContentType="password"
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSignIn()}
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

            {/* Primary Submit Button */}
            <Pressable
              onPress={() => void handleSignIn()}
              disabled={isSubmitting}
              accessibilityRole="button"
              style={GLOW_STYLES.cyan}
              className="min-h-[48px] mt-1 rounded bg-primary flex-row items-center justify-center gap-2 active:opacity-85"
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <LogIn size={18} color={colors.onPrimary} />
              )}
              <Text className="font-label text-label-lg text-on-primary">
                {t('auth.signInButton')}
              </Text>
            </Pressable>

            {/* Navigate to dedicated Register screen */}
            <Pressable
              onPress={handleGoToRegister}
              accessibilityRole="button"
              className="min-h-[44px] items-center justify-center"
            >
              <Text className="font-body text-body-sm text-primary">
                {t('auth.switchToSignUp')}
              </Text>
            </Pressable>
          </NeonCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

