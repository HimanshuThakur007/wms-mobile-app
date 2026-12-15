import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth, CREDENTIALS_STORAGE_KEY } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { ThemeToggle } from '../../src/components/common/ThemeToggle';
import { LanguageToggle } from '../../src/components/common/LanguageToggle';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { SafeStorage } from '../../src/utils/storage';
import { getAppVersionInfo } from '../../src/utils/appVersion';
import { borderRadius, spacing } from '../../src/constants/theme';

const REMEMBER_EMAIL_KEY = 'wms_remembered_email';
const REMEMBER_PASS_KEY = 'wms_remembered_pass';
const REMEMBER_TOGGLE_KEY = 'wms_remember_me_toggle';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const isCompact = height < 720;
  const { login, isLoading } = useAuth();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const { versionName, buildNumber } = getAppVersionInfo();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    loadSavedCredentials();
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const loadSavedCredentials = async () => {
    try {
      const savedToggle = await SafeStorage.getItem(REMEMBER_TOGGLE_KEY);
      if (savedToggle === 'false') {
        setRememberMe(false);
        return;
      }
      setRememberMe(true);

      const credsStr = await SafeStorage.getItem(CREDENTIALS_STORAGE_KEY);
      if (credsStr) {
        try {
          const parsed = JSON.parse(credsStr);
          if (parsed.email) setEmail(parsed.email);
          if (parsed.password) setPassword(parsed.password);
          return;
        } catch (e) {}
      }
      const savedEmail = await SafeStorage.getItem(REMEMBER_EMAIL_KEY);
      const savedPass = await SafeStorage.getItem(REMEMBER_PASS_KEY);
      if (savedEmail) setEmail(savedEmail);
      if (savedPass) setPassword(savedPass);
    } catch (e) {
      console.log('LOAD SAVED LOGIN ERROR:', e);
    }
  };

  const toggleRememberMe = async () => {
    const nextVal = !rememberMe;
    setRememberMe(nextVal);
    try {
      if (!nextVal) {
        await SafeStorage.setItem(REMEMBER_TOGGLE_KEY, 'false');
        await SafeStorage.removeItem(REMEMBER_EMAIL_KEY);
        await SafeStorage.removeItem(REMEMBER_PASS_KEY);
        await SafeStorage.removeItem(CREDENTIALS_STORAGE_KEY);
      } else {
        await SafeStorage.setItem(REMEMBER_TOGGLE_KEY, 'true');
      }
    } catch (e) {
      console.log('TOGGLE REMEMBER ERROR:', e);
    }
  };

  const handleLogin = async () => {
    setErrorMsg('');
    const trimmedEmail = email.trim();
    const trimmedPass = password.trim();
    if (!trimmedEmail) {
      setErrorMsg(t('Please enter your Operator / Employee ID or Email'));
      return;
    }
    if (!trimmedPass) {
      setErrorMsg(t('Please enter your password'));
      return;
    }
    try {
      const success = await login(trimmedEmail, trimmedPass, rememberMe);
      if (success) {
        if (rememberMe) {
          await SafeStorage.setItem(REMEMBER_EMAIL_KEY, trimmedEmail);
          await SafeStorage.setItem(REMEMBER_PASS_KEY, trimmedPass);
          await SafeStorage.setItem(REMEMBER_TOGGLE_KEY, 'true');
          await SafeStorage.setItem(
            CREDENTIALS_STORAGE_KEY,
            JSON.stringify({ email: trimmedEmail, password: trimmedPass })
          );
        } else {
          await SafeStorage.removeItem(REMEMBER_EMAIL_KEY);
          await SafeStorage.removeItem(REMEMBER_PASS_KEY);
          await SafeStorage.setItem(REMEMBER_TOGGLE_KEY, 'false');
          await SafeStorage.removeItem(CREDENTIALS_STORAGE_KEY);
        }
        router.replace('/(tabs)');
      } else {
        setErrorMsg(t('Invalid User ID or Password. Please try again.'));
      }
    } catch (err: any) {
      setErrorMsg(
        err?.message
          ? t(err.message, err.message)
          : t('Authentication error. Please check your connection.')
      );
    }
  };

  const bgGradient: [string, string, string] = isDark
    ? ['#091513', '#0B0F14', '#0E141D']
    : ['#E2F5EE', '#F1F5F9', '#E8EEF5'];

  const ctaGradient: [string, string] = isDark
    ? ['#00E59B', '#00A86B']
    : ['#00A86B', '#007A50'];

  const cardBg = isDark ? '#131B24' : '#FFFFFF';
  const inputBg = isDark ? '#1A2431' : '#F4F7FA';
  const subtleBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const accentSoft = isDark ? 'rgba(0,214,143,0.14)' : 'rgba(0,150,96,0.10)';
  const accentBorder = isDark ? 'rgba(0,214,143,0.35)' : 'rgba(0,150,96,0.28)';

  return (
    <LinearGradient colors={bgGradient} style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View
          style={[
            styles.screenContainer,
            {
              paddingTop: Math.max(insets.top, isCompact ? 8 : 14),
              paddingBottom: Math.max(insets.bottom, isCompact ? 10 : 16),
            },
          ]}
        >
          {/* ── TOP UTILITY BAR ── */}
          <View style={styles.topBar}>
            <View
              style={[
                styles.livePill,
                { backgroundColor: accentSoft, borderColor: accentBorder },
              ]}
            >
              <View style={[styles.liveDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.liveText, { color: colors.primary }]}>
                {t('TERMINAL ONLINE')}
              </Text>
            </View>
            <View style={styles.topControls}>
              <LanguageToggle />
              <ThemeToggle />
            </View>
          </View>

          {/* ── HERO BRANDING (Hidden when keyboard is open so form + CTA stay visible) ── */}
          {!keyboardOpen && (
          <View style={[styles.heroSection, isCompact && { gap: 6 }]}>
            <View
              style={[
                styles.logoGlowWrap,
                {
                  backgroundColor: accentSoft,
                  borderColor: accentBorder,
                  shadowColor: colors.primary,
                },
                isCompact && { width: 54, height: 54, borderRadius: 16 },
              ]}
            >
              <BrandLogo size={isCompact ? 38 : 46} rounded disableNavigation />
            </View>

            <View style={styles.heroTextBlock}>
              <View style={styles.heroTitleRow}>
                <Text
                  style={[
                    styles.brandTitle,
                    { color: colors.textPrimary },
                    isCompact && { fontSize: 20 },
                  ]}
                >
                  MARKET99
                </Text>
                <View style={[styles.wmsBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.wmsBadgeText}>WMS</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.brandSubtitle,
                  { color: colors.textSecondary },
                  isCompact && { fontSize: 13.5 },
                ]}
              >
                {t('Enterprise Warehouse Terminal')} · v{versionName}
              </Text>
            </View>
          </View>
          )}

          {/* ── SIGN-IN CARD ── */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: cardBg,
                borderColor: subtleBorder,
                shadowColor: isDark ? '#000' : '#64748B',
              },
            ]}
          >
            {/* Gradient Accent Top Strip */}
            <LinearGradient
              colors={[colors.primary, '#0EA5E9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.cardAccentBar}
            />

            <View style={[styles.cardBody, isCompact && { padding: 14, gap: 10 }]}>
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.cardTitle,
                      { color: colors.textPrimary },
                      isCompact && { fontSize: 17 },
                    ]}
                  >
                    {t('Operator Sign In')}
                  </Text>
                  <Text
                    style={[
                      styles.cardSub,
                      { color: colors.textMuted },
                      isCompact && { fontSize: 13.5 },
                    ]}
                    numberOfLines={1}
                  >
                    {t('Enter operator credentials for this terminal')}
                  </Text>
                </View>
                <View
                  style={[
                    styles.shieldBadge,
                    { backgroundColor: accentSoft, borderColor: accentBorder },
                  ]}
                >
                  <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
                </View>
              </View>

              {/* Error Banner */}
              {errorMsg ? (
                <View
                  style={[
                    styles.errorBox,
                    {
                      backgroundColor: colors.redMuted,
                      borderColor: `${colors.red}45`,
                    },
                  ]}
                >
                  <Ionicons name="alert-circle" size={16} color={colors.red} />
                  <Text style={[styles.errorText, { color: colors.red }]} numberOfLines={2}>
                    {errorMsg}
                  </Text>
                </View>
              ) : null}

              {/* User ID / Email Field */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  {t('USER ID / EMAIL')} <Text style={{ color: colors.red }}>*</Text>
                </Text>
                <Pressable
                  onPress={() => emailRef.current?.focus()}
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: inputBg,
                      borderColor: emailFocused ? colors.primary : subtleBorder,
                    },
                    emailFocused && {
                      borderWidth: 1.5,
                      shadowColor: colors.primary,
                      shadowOpacity: 0.2,
                      shadowRadius: 6,
                      elevation: 3,
                    },
                    isCompact && { height: 42 },
                  ]}
                >
                  <View
                    style={[
                      styles.inputIconBox,
                      {
                        backgroundColor: emailFocused
                          ? accentSoft
                          : isDark
                          ? 'rgba(255,255,255,0.04)'
                          : 'rgba(15,23,42,0.04)',
                      },
                    ]}
                  >
                    <Ionicons
                      name="person"
                      size={15}
                      color={emailFocused ? colors.primary : colors.textMuted}
                    />
                  </View>
                  <TextInput
                    ref={emailRef}
                    style={[styles.input, { color: colors.textPrimary }]}
                    placeholder={t('User ID or email')}
                    placeholderTextColor={colors.textMuted}
                    value={email}
                    onChangeText={(v) => {
                      setEmail(v);
                      if (errorMsg) setErrorMsg('');
                    }}
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="next"
                    showSoftInputOnFocus={true}
                    onSubmitEditing={() => passRef.current?.focus()}
                  />
                  {email.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setEmail('')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </Pressable>
              </View>

              {/* Password Field */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  {t('PASSWORD')} <Text style={{ color: colors.red }}>*</Text>
                </Text>
                <Pressable
                  onPress={() => passRef.current?.focus()}
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: inputBg,
                      borderColor: passFocused ? colors.primary : subtleBorder,
                    },
                    passFocused && {
                      borderWidth: 1.5,
                      shadowColor: colors.primary,
                      shadowOpacity: 0.2,
                      shadowRadius: 6,
                      elevation: 3,
                    },
                    isCompact && { height: 42 },
                  ]}
                >
                  <View
                    style={[
                      styles.inputIconBox,
                      {
                        backgroundColor: passFocused
                          ? accentSoft
                          : isDark
                          ? 'rgba(255,255,255,0.04)'
                          : 'rgba(15,23,42,0.04)',
                      },
                    ]}
                  >
                    <Ionicons
                      name="lock-closed"
                      size={15}
                      color={passFocused ? colors.primary : colors.textMuted}
                    />
                  </View>
                  <TextInput
                    ref={passRef}
                    style={[styles.input, { color: colors.textPrimary }]}
                    placeholder={t('Terminal password')}
                    placeholderTextColor={colors.textMuted}
                    value={password}
                    onChangeText={(v) => {
                      setPassword(v);
                      if (errorMsg) setErrorMsg('');
                    }}
                    onFocus={() => setPassFocused(true)}
                    onBlur={() => setPassFocused(false)}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    showSoftInputOnFocus={true}
                    onSubmitEditing={handleLogin}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={passFocused ? colors.primary : colors.textMuted}
                    />
                  </TouchableOpacity>
                </Pressable>
              </View>

              {/* Remember Me */}
              <TouchableOpacity
                style={styles.rememberRow}
                activeOpacity={0.7}
                onPress={toggleRememberMe}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: rememberMe ? colors.primary : 'transparent',
                      borderColor: rememberMe ? colors.primary : colors.borderActive,
                    },
                  ]}
                >
                  {rememberMe && <Ionicons name="checkmark" size={12} color="#06120E" />}
                </View>
                <Text style={[styles.rememberText, { color: colors.textSecondary }]}>
                  {t('Remember credentials on this terminal')}
                </Text>
              </TouchableOpacity>

              {/* Gradient Submit CTA */}
              <TouchableOpacity
                disabled={isLoading}
                onPress={handleLogin}
                activeOpacity={0.85}
                style={[styles.submitShadow, { shadowColor: colors.primary }, isLoading && { opacity: 0.7 }]}
              >
                <LinearGradient
                  colors={ctaGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.submitBtn, isCompact && { height: 44 }]}
                >
                  {isLoading ? (
                    <>
                      <ActivityIndicator size="small" color="#06120E" />
                      <Text style={styles.submitText}>{t('Authenticating...')}</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="log-in-outline" size={19} color="#06120E" />
                      <Text style={styles.submitText}>{t('Sign In to Terminal')}</Text>
                      <View style={styles.submitArrow}>
                        <Ionicons name="arrow-forward" size={13} color="#06120E" />
                      </View>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── BOTTOM TELEMETRY STRIP + SECURITY NOTE ── */}
          <View style={styles.bottomSection}>
            <View
              style={[
                styles.telemetryBar,
                { backgroundColor: cardBg, borderColor: subtleBorder },
              ]}
            >
              <View style={styles.telemetryItem}>
                <View style={[styles.telemetryDot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.telemetryLabel, { color: colors.textMuted }]}>
                  {t('FACILITY')}
                </Text>
                <Text style={[styles.telemetryVal, { color: colors.textPrimary }]}>
                  {t('WH-01 MAIN')}
                </Text>
              </View>

              <View style={[styles.telemetrySep, { backgroundColor: subtleBorder }]} />

              <View style={styles.telemetryItem}>
                <View style={[styles.telemetryDot, { backgroundColor: colors.amber }]} />
                <Text style={[styles.telemetryLabel, { color: colors.textMuted }]}>
                  {t('GATEWAY')}
                </Text>
                <Text style={[styles.telemetryVal, { color: colors.textPrimary }]}>
                  10.12.0.1
                </Text>
              </View>

              <View style={[styles.telemetrySep, { backgroundColor: subtleBorder }]} />

              <View style={styles.telemetryItem}>
                <View style={[styles.telemetryDot, { backgroundColor: colors.violet }]} />
                <Text style={[styles.telemetryLabel, { color: colors.textMuted }]}>
                  {t('MODE')}
                </Text>
                <Text style={[styles.telemetryVal, { color: colors.textPrimary }]}>
                  {t('LASER/SYNC')}
                </Text>
              </View>
            </View>

            <Text style={[styles.footerNote, { color: colors.textMuted }]}>
              {t('Secure access · Authorized personnel only')}
            </Text>
            <Text style={[styles.versionText, { color: colors.textMuted }]}>
              WMS Pro v{versionName} • Build {buildNumber}
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'space-between',
  },

  /* Top Utility Bar */
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  liveText: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  /* Hero Branding */
  heroSection: {
    alignItems: 'center',
    gap: 8,
  },
  logoGlowWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  heroTextBlock: {
    alignItems: 'center',
    gap: 3,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandTitle: {
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: 1,
  },
  wmsBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  wmsBadgeText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#06120E',
    letterSpacing: 0.8,
  },
  brandSubtitle: {
    fontSize: 14.5,
    fontWeight: '500',
    letterSpacing: 0.2,
  },

  /* Sign-In Card */
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 8,
  },
  cardAccentBar: {
    height: 3.5,
    width: '100%',
  },
  cardBody: {
    padding: 18,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  cardSub: {
    fontSize: 14,
    marginTop: 2,
  },
  shieldBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Error Banner */
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: 8,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },

  /* Form Fields */
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    height: 46,
    gap: 9,
  },
  inputIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontSize: 15,
    fontWeight: '500',
  },

  /* Remember Me */
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 2,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rememberText: {
    fontSize: 14.5,
    fontWeight: '500',
    flex: 1,
  },

  /* Submit CTA */
  submitShadow: {
    borderRadius: 13,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
    marginTop: 2,
  },
  submitBtn: {
    height: 48,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#06120E',
    letterSpacing: 0.2,
  },
  submitArrow: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Bottom Telemetry */
  bottomSection: {
    gap: 6,
  },
  telemetryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  telemetryItem: {
    alignItems: 'center',
    gap: 1,
  },
  telemetryDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginBottom: 1,
  },
  telemetryLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  telemetryVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  telemetrySep: {
    width: 1,
    height: 24,
  },
  footerNote: {
    fontSize: 11.5,
    textAlign: 'center',
    fontWeight: '500',
  },
  versionText: {
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
    opacity: 0.85,
  },
});
