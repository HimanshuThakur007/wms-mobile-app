import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { AppHeader } from '../../src/components/common/AppHeader';
import { borderRadius, spacing } from '../../src/constants/theme';

const monoFont = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const isCompact = height < 720;
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();

  const handleNavigate = (path: string) => {
    if (typeof (router as any).navigate === 'function') {
      (router as any).navigate(path);
    } else {
      router.push(path as any);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('Good Morning');
    if (hour < 17) return t('Good Afternoon');
    return t('Good Evening');
  };

  const getFormattedDate = () => {
    const d = new Date();
    return d
      .toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
      .toUpperCase();
  };

  const operatorName = user?.name || t('Operations Lead');
  const initials = operatorName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0]?.toUpperCase() || '')
    .join('') || 'OP';

  const packingGrad: [string, string] = isDark
    ? ['#122621', '#131A22']
    : ['#ECFDF5', '#FFFFFF'];

  const putawayGrad: [string, string] = isDark
    ? ['#1C172B', '#131A22']
    : ['#F5F3FF', '#FFFFFF'];

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <AppHeader
        moduleTag="MARKET99 · WH-01"
        title={getFormattedDate()}
        showLogo
        showActions
      />

      <View style={[styles.content, isCompact && { paddingTop: 8, paddingBottom: 10, gap: 8 }]}>
        {/* ── Operator Status Banner ───────────────────────── */}
        <View
          style={[
            styles.greetingCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
            isCompact && { paddingVertical: 8, paddingHorizontal: 10 },
          ]}
        >
          <View style={[styles.avatarBadge, { backgroundColor: colors.primaryMuted, borderColor: `${colors.primary}40` }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greetingSub, { color: colors.textMuted }]}>
              {getGreeting()}
            </Text>
            <Text
              style={[styles.greetingName, { color: colors.textPrimary }, isCompact && { fontSize: 15 }]}
              numberOfLines={1}
            >
              {operatorName}
            </Text>
          </View>
          <View style={[styles.livePill, { backgroundColor: colors.primaryMuted, borderColor: `${colors.primary}45` }]}>
            <View style={[styles.liveDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.livePillText, { color: colors.primary }]}>ONLINE</Text>
          </View>
        </View>

        {/* ── Section Heading ──────────────────────────────── */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>
            {t('WAREHOUSE MODULES')}
          </Text>
          <Text style={[styles.sectionCount, { color: colors.textMuted }]}>2 ACTIVE</Text>
        </View>

        {/* ── Module Cards Container (fills remaining height, no scroll) ── */}
        <View style={[styles.cardsColumn, isCompact && { gap: 8 }]}>
          {/* Module 1: Packing */}
          <TouchableOpacity
            style={[
              styles.moduleCardOuter,
              {
                borderColor: isDark ? `${colors.primary}38` : colors.border,
                shadowColor: isDark ? '#000' : '#94A3B8',
              },
            ]}
            activeOpacity={0.82}
            onPress={() => handleNavigate('/(tabs)/packing')}
          >
            <LinearGradient
              colors={packingGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.moduleCardInner, isCompact && { padding: 12 }]}
            >
              <View style={[styles.cardLeftStripe, { backgroundColor: colors.primary }]} />

              <View style={styles.moduleCardHeader}>
                <View style={[styles.moduleIconWrap, { backgroundColor: colors.primaryMuted, borderColor: `${colors.primary}40` }]}>
                  <Ionicons name="cube" size={isCompact ? 22 : 24} color={colors.primary} />
                </View>
                <View style={[styles.neonBadge, { backgroundColor: colors.primaryMuted, borderColor: `${colors.primary}40` }]}>
                  <Text style={[styles.neonBadgeText, { color: colors.primary }]}>2 {t('MODULES')}</Text>
                </View>
              </View>

              <View style={styles.moduleBody}>
                <Text style={[styles.moduleTitle, { color: colors.textPrimary }, isCompact && { fontSize: 17 }]}>
                  {t('Packing')}
                </Text>
                <Text
                  style={[styles.moduleDesc, { color: colors.textSecondary }, isCompact && { fontSize: 14, lineHeight: 16 }]}
                  numberOfLines={2}
                >
                  {t('Carton registration, barcode SKU verification, container freight & pallet assignment')}
                </Text>
              </View>

              <View style={[styles.moduleFooter, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : colors.border }]}>
                <Text style={[styles.moduleFooterText, { color: colors.primary }]}>
                  {t('Open Packing Modules')}
                </Text>
                <View style={[styles.arrowCircle, { backgroundColor: colors.primaryMuted }]}>
                  <Ionicons name="arrow-forward" size={14} color={colors.primary} />
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Module 2: Put Away */}
          <TouchableOpacity
            style={[
              styles.moduleCardOuter,
              {
                borderColor: isDark ? `${colors.violet}38` : colors.border,
                shadowColor: isDark ? '#000' : '#94A3B8',
              },
            ]}
            activeOpacity={0.82}
            onPress={() => handleNavigate('/(tabs)/putaway')}
          >
            <LinearGradient
              colors={putawayGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.moduleCardInner, isCompact && { padding: 12 }]}
            >
              <View style={[styles.cardLeftStripe, { backgroundColor: colors.violet }]} />

              <View style={styles.moduleCardHeader}>
                <View style={[styles.moduleIconWrap, { backgroundColor: colors.violetMuted, borderColor: `${colors.violet}40` }]}>
                  <Ionicons name="layers" size={isCompact ? 22 : 24} color={colors.violet} />
                </View>
                <View style={[styles.neonBadge, { backgroundColor: colors.violetMuted, borderColor: `${colors.violet}40` }]}>
                  <Text style={[styles.neonBadgeText, { color: colors.violet }]}>2 {t('MODULES')}</Text>
                </View>
              </View>

              <View style={styles.moduleBody}>
                <Text style={[styles.moduleTitle, { color: colors.textPrimary }, isCompact && { fontSize: 17 }]}>
                  {t('Put Away')}
                </Text>
                <Text
                  style={[styles.moduleDesc, { color: colors.textSecondary }, isCompact && { fontSize: 14, lineHeight: 16 }]}
                  numberOfLines={2}
                >
                  {t('Standard SKU bin putaway, bulk pallet routing, bin capacity tracking & aisle sorting')}
                </Text>
              </View>

              <View style={[styles.moduleFooter, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : colors.border }]}>
                <Text style={[styles.moduleFooterText, { color: colors.violet }]}>
                  {t('Open Put Away Modules')}
                </Text>
                <View style={[styles.arrowCircle, { backgroundColor: colors.violetMuted }]}>
                  <Ionicons name="arrow-forward" size={14} color={colors.violet} />
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
  },
  greetingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: 10,
  },
  avatarBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  greetingSub: {
    fontSize: 13,
    fontWeight: '600',
  },
  greetingName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  livePillText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionHeading: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sectionCount: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cardsColumn: {
    flex: 1,
    gap: 10,
  },
  moduleCardOuter: {
    flex: 1,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  moduleCardInner: {
    flex: 1,
    padding: 14,
    justifyContent: 'space-between',
  },
  cardLeftStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  moduleCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  moduleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  neonBadgeText: {
    fontSize: 11.5,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  moduleBody: {
    gap: 3,
  },
  moduleTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  moduleDesc: {
    fontSize: 14.5,
    lineHeight: 17.5,
  },
  moduleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 10,
  },
  moduleFooterText: {
    fontSize: 15,
    fontWeight: '700',
  },
  arrowCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
