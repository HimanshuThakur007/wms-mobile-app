import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { borderRadius, spacing, monoFont } from '../../constants/theme';

interface WmsSubmitFooterProps {
  scannedCount: number;
  packedQty: number;
  submitting: boolean;
  pendingCount?: number;
  onMarkPendingZero: () => void;
  onSubmit: () => void;
}

export const WmsSubmitFooter: React.FC<WmsSubmitFooterProps> = ({
  scannedCount,
  packedQty,
  submitting,
  pendingCount = 0,
  onMarkPendingZero,
  onSubmit,
}) => {
  const { colors } = useTheme();
  const { t } = useLanguage();

  const hasPending = pendingCount > 0;
  const canSubmit = !hasPending && scannedCount > 0 && !submitting;

  return (
    <View style={[styles.submitFooter, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <View style={styles.submitMetaRow}>
        <Text style={[styles.submitMetaText, { color: colors.textMuted }]}>
          {scannedCount} {t('lines')} · {packedQty} {t('packed')}
        </Text>
        <View style={styles.readyBadge}>
          <View
            style={[
              styles.readyDot,
              { backgroundColor: hasPending ? colors.amber : canSubmit ? colors.primary : colors.textMuted },
            ]}
          />
          <Text
            style={[
              styles.readyText,
              { color: hasPending ? colors.amber : canSubmit ? colors.primary : colors.textMuted },
            ]}
          >
            {hasPending
              ? `${pendingCount} ${t('Pending')}`
              : canSubmit
              ? t('Ready to Submit')
              : t('Waiting for Scans')}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {/* Mark Pending 0 Button */}
        <TouchableOpacity
          style={[
            styles.markZeroBtn,
            {
              backgroundColor: hasPending ? colors.amberMuted : colors.surface2,
              borderColor: hasPending ? colors.amber : colors.border,
              opacity: hasPending ? 1 : 0.45,
            },
          ]}
          activeOpacity={0.8}
          disabled={!hasPending || submitting}
          onPress={onMarkPendingZero}
        >
          <Ionicons
            name="alert-circle-outline"
            size={16}
            color={hasPending ? colors.amber : colors.textMuted}
          />
          <Text
            style={[
              styles.markZeroBtnText,
              { color: hasPending ? colors.amber : colors.textMuted },
            ]}
          >
            {hasPending ? `${t('Mark Pending 0')} (${pendingCount})` : t('Mark Pending 0')}
          </Text>
        </TouchableOpacity>

        {/* Submit Packing List Button - Kept disabled if there are any pending items */}
        <TouchableOpacity
          style={[
            styles.submitBtn,
            canSubmit
              ? { backgroundColor: colors.primary, opacity: 1, flex: 1 }
              : { backgroundColor: colors.surface3, opacity: 0.45, flex: 1 },
          ]}
          activeOpacity={0.85}
          disabled={!canSubmit}
          onPress={onSubmit}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#0B0F14" />
          ) : (
            <>
              <Ionicons
                name="checkmark-done-circle"
                size={18}
                color={canSubmit ? '#0B0F14' : colors.textMuted}
              />
              <Text
                style={[
                  styles.submitBtnText,
                  { color: canSubmit ? '#0B0F14' : colors.textMuted },
                ]}
              >
                {t('Submit Packing List')}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {hasPending && (
        <View style={styles.pendingHintRow}>
          <Ionicons name="information-circle-outline" size={13} color={colors.amber} />
          <Text style={[styles.pendingHintText, { color: colors.amber }]}>
            {t('Cannot submit with pending items. Mark pending as 0 or scan all items first.')}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  submitFooter: {
    borderTopWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 6,
  },
  submitMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  submitMetaText: {
    fontSize: 13,
    fontFamily: monoFont,
  },
  readyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  readyText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  markZeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: 5,
  },
  markZeroBtnText: {
    fontSize: 14,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: borderRadius.md,
    gap: 6,
  },
  submitBtnText: {
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '800',
    color: '#0B0F14',
  },
  pendingHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 2,
  },
  pendingHintText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '600',
    flex: 1,
  },
});
