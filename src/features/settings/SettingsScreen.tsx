import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Database,
  Globe,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  User,
  UserPlus,
} from 'lucide-react-native';

import { AppHeader } from '@/components/AppHeader';
import { NeonCard } from '@/components/NeonCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SpecBadge } from '@/components/SpecBadge';
import { setPersistedLanguage, type SupportedLanguage } from '@/i18n';
import { clearHardwareApiCache } from '@/services/hardwareApi';
import { isSupabaseConfigured } from '@/services/supabaseClient';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore, type ThemeMode } from '@/store/usePreferencesStore';
import { useRigStore } from '@/store/useRigStore';
import { GLOW_STYLES, TABULAR_NUMS_STYLE } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

export function SettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();

  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);

  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  const savedRigsCount = useRigStore((s) => s.savedRigs.length);
  const compareCount = useRigStore((s) => s.compareItems.length);
  const clearCompare = useRigStore((s) => s.clearCompare);

  const [cacheClearedFeedback, setCacheClearedFeedback] = useState(false);

  const currentLang: SupportedLanguage = i18n.language?.startsWith('en') ? 'en' : 'pt';

  const handleSelectLanguage = (lang: SupportedLanguage) => {
    void setPersistedLanguage(lang);
  };

  const handleSelectTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/');
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(user ? '/(tabs)/catalog' : '/');
    }
  };

  const handleClearCache = () => {
    clearHardwareApiCache();
    void queryClient.invalidateQueries({ queryKey: ['hardware-catalog'] });
    void queryClient.invalidateQueries({ queryKey: ['hardware-detail'] });
    setCacheClearedFeedback(true);
    setTimeout(() => setCacheClearedFeedback(false), 1800);
  };

  const formatMemberDate = (iso: string) => {
    try {
      const locale = currentLang === 'en' ? 'en-US' : 'pt-BR';
      return new Date(iso).toLocaleDateString(locale, {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <ScreenWrapper>
      <AppHeader
        title={t('settings.title')}
        onBackPress={handleBack}
        showSettingsAction={false}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Account & Authentication */}
        <View className="gap-2">
          <Text className="font-title text-title-md text-on-surface px-1">
            {t('settings.sections.account')}
          </Text>

          <NeonCard tone={user ? 'primary' : 'default'} className="p-4 gap-3.5">
            {user ? (
              <>
                <View className="flex-row items-center gap-3">
                  <View className="w-12 h-12 rounded-full bg-secondary-container border-2 border-primary items-center justify-center shrink-0">
                    <Text className="font-mono-bold text-title-lg text-on-secondary-container">
                      {user.username.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View className="flex-1 min-w-0 gap-0.5">
                    <Text className="font-label text-label-sm text-primary">
                      {t('auth.signedInAs')}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="font-headline text-title-lg text-on-surface"
                    >
                      @{user.username}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="font-mono text-mono-sm text-on-surface-variant"
                    >
                      {user.email}
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-2.5 pt-2.5 border-t border-outline-variant">
                  <View className="flex-1 p-2.5 rounded bg-surface border border-outline-variant gap-0.5">
                    <Text className="font-label text-label-sm text-on-surface-variant">
                      {t('auth.memberSince')}
                    </Text>
                    <Text
                      style={TABULAR_NUMS_STYLE}
                      className="font-mono text-mono-sm text-on-surface"
                    >
                      {formatMemberDate(user.createdAt)}
                    </Text>
                  </View>
                  <View className="flex-1 p-2.5 rounded bg-surface border border-outline-variant gap-0.5">
                    <Text className="font-label text-label-sm text-on-surface-variant">
                      {t('auth.savedBuildsMetric')}
                    </Text>
                    <Text
                      style={TABULAR_NUMS_STYLE}
                      className="font-mono-bold text-mono-md text-primary"
                    >
                      {savedRigsCount}
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => void handleSignOut()}
                  accessibilityRole="button"
                  className="min-h-[46px] rounded bg-error-container border border-error/70 flex-row items-center justify-center gap-2 active:opacity-80"
                >
                  <LogOut size={17} color={colors.onErrorContainer} />
                  <Text className="font-label text-label-lg text-on-error-container">
                    {t('auth.signOutButton')}
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <View className="flex-row items-center gap-3">
                  <View className="w-11 h-11 rounded-full bg-surface border border-outline-variant items-center justify-center shrink-0">
                    <User size={20} color={colors.onSurfaceVariant} />
                  </View>
                  <View className="flex-1 min-w-0 gap-0.5">
                    <Text className="font-title text-title-md text-on-surface">
                      {t('settings.guestTitle')}
                    </Text>
                    <Text className="font-body text-body-sm text-on-surface-variant">
                      {t('settings.guestSubtitle')}
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-2.5">
                  <Pressable
                    onPress={() => router.push('/login')}
                    accessibilityRole="button"
                    style={GLOW_STYLES.cyan}
                    className="flex-1 min-h-[46px] rounded bg-primary flex-row items-center justify-center gap-1.5 active:opacity-85"
                  >
                    <LogIn size={16} color={colors.onPrimary} />
                    <Text className="font-label text-label-md text-on-primary">
                      {t('auth.signInTab')}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => router.push('/register')}
                    accessibilityRole="button"
                    className="flex-1 min-h-[46px] rounded bg-secondary-container border border-secondary flex-row items-center justify-center gap-1.5 active:opacity-85"
                  >
                    <UserPlus size={16} color={colors.onSecondaryContainer} />
                    <Text className="font-label text-label-md text-on-secondary-container">
                      {t('auth.signUpTab')}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </NeonCard>
        </View>

        {/* 2. Appearance (Dark / Light Theme) */}
        <View className="gap-2">
          <Text className="font-title text-title-md text-on-surface px-1">
            {t('settings.sections.appearance')}
          </Text>

          <NeonCard className="p-3.5 gap-3">
            <Text className="font-label text-label-sm text-on-surface-variant">
              {t('settings.themeLabel')}
            </Text>

            <View
              accessibilityRole="radiogroup"
              className="flex-row p-1 rounded-md bg-surface border border-outline-variant gap-1"
            >
              {(['dark', 'light'] as const).map((option) => {
                const active = theme === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => handleSelectTheme(option)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    className={`flex-1 min-h-[44px] rounded flex-row items-center justify-center gap-2 ${
                      active ? 'bg-primary' : 'bg-transparent'
                    }`}
                  >
                    {option === 'dark' ? (
                      <Moon
                        size={16}
                        color={active ? colors.onPrimary : colors.onSurfaceVariant}
                      />
                    ) : (
                      <Sun
                        size={16}
                        color={active ? colors.onPrimary : colors.onSurfaceVariant}
                      />
                    )}
                    <Text
                      numberOfLines={1}
                      className={`font-label text-label-md ${
                        active ? 'text-on-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {option === 'dark'
                        ? t('settings.themeDark')
                        : t('settings.themeLight')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </NeonCard>
        </View>

        {/* 3. Language (PT / EN) */}
        <View className="gap-2">
          <Text className="font-title text-title-md text-on-surface px-1">
            {t('settings.sections.language')}
          </Text>

          <NeonCard className="p-3.5 gap-3">
            <View className="flex-row items-center gap-1.5">
              <Globe size={14} color={colors.primary} />
              <Text className="font-label text-label-sm text-on-surface-variant">
                {t('settings.languageLabel')}
              </Text>
            </View>

            <View
              accessibilityRole="radiogroup"
              className="flex-row p-1 rounded-md bg-surface border border-outline-variant gap-1"
            >
              {(['pt', 'en'] as const).map((lang) => {
                const active = currentLang === lang;
                return (
                  <Pressable
                    key={lang}
                    onPress={() => handleSelectLanguage(lang)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    className={`flex-1 min-h-[44px] rounded flex-row items-center justify-center gap-1.5 ${
                      active ? 'bg-primary' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      numberOfLines={1}
                      className={`font-label text-label-md ${
                        active ? 'text-on-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {lang === 'pt'
                        ? t('settings.languagePt')
                        : t('settings.languageEn')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </NeonCard>
        </View>

        {/* 4. Data & Cache */}
        <View className="gap-2">
          <Text className="font-title text-title-md text-on-surface px-1">
            {t('settings.sections.storage')}
          </Text>

          <NeonCard className="overflow-hidden">
            <Pressable
              onPress={handleClearCache}
              accessibilityRole="button"
              className="p-3.5 flex-row items-center justify-between gap-3 active:bg-surface-container-high"
            >
              <View className="flex-1 min-w-0 gap-0.5">
                <Text className="font-title text-title-md text-on-surface">
                  {t('settings.clearCatalogCache')}
                </Text>
                <Text className="font-body text-body-sm text-on-surface-variant">
                  {cacheClearedFeedback
                    ? t('settings.cacheCleared')
                    : t('settings.clearCatalogCacheDesc')}
                </Text>
              </View>
              <View className="w-10 h-10 rounded bg-surface border border-outline-variant items-center justify-center shrink-0">
                {cacheClearedFeedback ? (
                  <Check size={17} color={colors.success} />
                ) : (
                  <RefreshCw size={17} color={colors.primary} />
                )}
              </View>
            </Pressable>

            <View className="h-[1px] bg-outline-variant" />

            <Pressable
              onPress={clearCompare}
              disabled={compareCount === 0}
              accessibilityRole="button"
              className={`p-3.5 flex-row items-center justify-between gap-3 ${
                compareCount === 0 ? 'opacity-50' : 'active:bg-surface-container-high'
              }`}
            >
              <View className="flex-1 min-w-0 gap-0.5">
                <Text className="font-title text-title-md text-on-surface">
                  {t('settings.clearCompareList')}
                </Text>
                <Text className="font-body text-body-sm text-on-surface-variant">
                  {compareCount > 0
                    ? t('settings.clearCompareDesc', { count: compareCount })
                    : t('settings.compareEmpty')}
                </Text>
              </View>
              <View className="w-10 h-10 rounded bg-surface border border-outline-variant items-center justify-center shrink-0">
                <Trash2 size={17} color={colors.onSurfaceVariant} />
              </View>
            </Pressable>
          </NeonCard>
        </View>

        {/* 5. About */}
        <View className="gap-2">
          <Text className="font-title text-title-md text-on-surface px-1">
            {t('settings.sections.about')}
          </Text>

          <NeonCard className="overflow-hidden">
            <View className="px-3.5 py-2.5 flex-row items-center justify-between gap-2">
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('settings.versionLabel')}
              </Text>
              <Text style={TABULAR_NUMS_STYLE} className="font-mono text-mono-md text-on-surface">
                v1.0.0
              </Text>
            </View>

            <View className="h-[1px] bg-outline-variant" />

            <View className="px-3.5 py-2.5 flex-row items-center justify-between gap-2">
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('settings.catalogSourceLabel')}
              </Text>
              <Text className="font-mono text-mono-sm text-primary">
                {t('settings.catalogSourceValue')}
              </Text>
            </View>

            <View className="h-[1px] bg-outline-variant" />

            <View className="px-3.5 py-2.5 flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-1.5">
                <Database size={13} color={colors.onSurfaceVariant} />
                <Text className="font-body text-body-sm text-on-surface-variant">
                  {t('settings.supabaseStatusLabel')}
                </Text>
              </View>
              <SpecBadge
                label={
                  isSupabaseConfigured
                    ? t('settings.supabaseConnected')
                    : t('settings.supabasePending')
                }
                variant={isSupabaseConfigured ? 'success' : 'warning'}
                mono
              />
            </View>
          </NeonCard>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

