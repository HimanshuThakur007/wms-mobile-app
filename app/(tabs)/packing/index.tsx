import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../src/context/ThemeContext';
import { useLanguage } from '../../../src/context/LanguageContext';
import { AppHeader } from '../../../src/components/common/AppHeader';
import { borderRadius, spacing } from '../../../src/constants/theme';

const monoFont = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

export default function PackingModulesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <AppHeader
        showBack
        moduleTag={t('PACKING HUB')}
        title={t('Packing Modules')}
        showLogo
        showActions
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Module 1: WMS Packing */}
        <TouchableOpacity
          style={[
            styles.moduleCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderLeftWidth: 3.5,
              borderLeftColor: colors.primary,
            },
          ]}
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/packing/wms-registration')}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primaryMuted }]}>
              <Ionicons name="cube" size={24} color={colors.primary} />
            </View>
            <View style={[styles.cardTag, { backgroundColor: colors.primaryMuted, borderColor: `${colors.primary}40` }]}>
              <Text style={[styles.cardTagText, { color: colors.primary }]}>{t('ACTIVE')}</Text>
            </View>
          </View>

          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('WMS Packing')}</Text>
          <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
            {t('Standard carton packing, document registration, department filter, and item verification')}
          </Text>

          <View style={[styles.metaRow, { borderTopColor: colors.border }]}>
            <View style={styles.metaCol}>
              <Text style={[styles.metaVal, { color: colors.primary }]}>2</Text>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>{t('WORKFLOWS')}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={[styles.metaVal, { color: colors.primary }]}>{t('LIVE')}</Text>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>{t('API SYNC')}</Text>
            </View>
            <Ionicons name="arrow-forward-circle" size={28} color={colors.primary} />
          </View>
        </TouchableOpacity>

        {/* Module 2: Container Packing */}
        <TouchableOpacity
          style={[
            styles.moduleCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderLeftWidth: 3.5,
              borderLeftColor: colors.amber,
            },
          ]}
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/packing/container-registration')}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.iconWrap, { backgroundColor: colors.amberMuted }]}>
              <Ionicons name="boat" size={24} color={colors.amber} />
            </View>
            <View style={[styles.cardTag, { backgroundColor: colors.amberMuted, borderColor: `${colors.amber}40` }]}>
              <Text style={[styles.cardTagText, { color: colors.amber }]}>{t('PALLET / TIER')}</Text>
            </View>
          </View>

          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('Container Packing')}</Text>
          <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
            {t('Container seal registration, pallet tier stacking, master carton assignment, and load manifest')}
          </Text>

          <View style={[styles.metaRow, { borderTopColor: colors.border }]}>
            <View style={styles.metaCol}>
              <Text style={[styles.metaVal, { color: colors.amber }]}>2</Text>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>{t('WORKFLOWS')}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={[styles.metaVal, { color: colors.amber }]}>{t('FREIGHT')}</Text>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>{t('LOGISTICS')}</Text>
            </View>
            <Ionicons name="arrow-forward-circle" size={28} color={colors.amber} />
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  titleSection: {
    marginTop: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 16,
  },
  moduleCard: {
    borderRadius: borderRadius.lg,
    padding: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  cardTagText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 14,
    lineHeight: 17,
    marginBottom: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  metaCol: {
    alignItems: 'flex-start',
  },
  metaVal: {
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  metaLabel: {
    fontSize: 10,
    fontFamily: monoFont,
    marginTop: 1,
  },
});
