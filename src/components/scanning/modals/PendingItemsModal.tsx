import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { borderRadius, spacing, monoFont } from '../../../constants/theme';

interface PendingItemsModalProps {
  visible: boolean;
  markingPending?: boolean;
  pendingCountDisplay: number;
  pendingItems?: any[];
  markingProgressText?: string;
  onClose: () => void;
  onConfirmMarkZero: () => void;
}

export const PendingItemsModal: React.FC<PendingItemsModalProps> = ({
  visible,
  markingPending = false,
  pendingCountDisplay,
  pendingItems = [],
  markingProgressText = '',
  onClose,
  onConfirmMarkZero,
}) => {
  const { colors } = useTheme();
  const { t } = useLanguage();

  const departmentBreakdown = useMemo(() => {
    if (!pendingItems || pendingItems.length === 0) return [];
    const groups = new Map<string, { count: number; qty: number }>();
    for (const pi of pendingItems) {
      const dept = String(pi?.department || '').trim() || t('General');
      const existing = groups.get(dept);
      const reqQty = Number(pi?.qty ?? pi?.requested_quantity ?? 1) || 1;
      if (existing) {
        existing.count += 1;
        existing.qty += reqQty;
      } else {
        groups.set(dept, { count: 1, qty: reqQty });
      }
    }
    return Array.from(groups.entries()).map(([department, stats]) => ({
      department,
      count: stats.count,
      qty: Math.floor(stats.qty),
    }));
  }, [pendingItems, t]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!markingPending) onClose();
      }}
    >
      <TouchableWithoutFeedback
        onPress={() => {
          if (!markingPending) onClose();
        }}
      >
        <View style={styles.modalBackdrop}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ width: '100%', alignItems: 'center' }}
            >
              <View
                style={[
                  styles.modalCard,
                  { backgroundColor: colors.surface2, borderColor: colors.border },
                ]}
              >
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <View
                    style={[
                      styles.modalIconBox,
                      { backgroundColor: colors.amberMuted },
                    ]}
                  >
                    <Ionicons
                      name="hourglass-outline"
                      size={20}
                      color={colors.amber}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.modalTitle, { color: colors.textPrimary }]}
                    >
                      {t('Mark Pending Items as 0')}
                    </Text>
                    <Text
                      style={[styles.modalSubtitle, { color: colors.textMuted }]}
                    >
                      {t('Add unscanned items to cart with quantity 0')}
                    </Text>
                  </View>
                  {!markingPending && (
                    <TouchableOpacity
                      onPress={onClose}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={{ padding: 4 }}
                    >
                      <Ionicons
                        name="close"
                        size={20}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Summary Box with Pending Count */}
                <View
                  style={[
                    styles.pendingCountCard,
                    {
                      backgroundColor: colors.amberMuted,
                      borderColor: `${colors.amber}40`,
                    },
                  ]}
                >
                  <View style={styles.pendingCountRow}>
                    <View style={styles.pendingCountBadge}>
                      <Text style={[styles.pendingCountNumber, { color: colors.amber }]}>
                        {pendingCountDisplay}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pendingCountHeading, { color: colors.amber }]}>
                        {pendingCountDisplay === 1
                          ? t('1 Pending Item Found')
                          : `${pendingCountDisplay} ${t('Pending Items Found')}`}
                      </Text>
                      <Text
                        style={[
                          styles.pendingCountSub,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t('These items have not been scanned yet.')}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Department-wise Pendency Breakdown */}
                {departmentBreakdown.length > 0 && (
                  <View style={[styles.deptListWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.deptListHeader, { color: colors.textMuted }]}>
                      {t('DEPARTMENT-WISE PENDENCY', 'DEPARTMENT-WISE PENDENCY')}
                    </Text>
                    <ScrollView style={styles.deptListScroll} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                      {departmentBreakdown.map((entry) => (
                        <View key={entry.department} style={[styles.deptRow, { borderTopColor: colors.border }]}>
                          <Text style={[styles.deptRowName, { color: colors.textPrimary }]} numberOfLines={1}>
                            {entry.department}
                          </Text>
                          <Text style={[styles.deptRowCount, { color: colors.amber }]}>
                            {entry.count} {entry.count === 1 ? t('item') : t('items')} · {entry.qty} {t('qty')}
                          </Text>
                        </View>
                      ))}
                    </ScrollView>
                  </View>
                )}

                <Text
                  style={[
                    styles.pendingInstructionText,
                    { color: colors.textSecondary },
                  ]}
                >
                  {t('All pending items will be added to your cart with packed quantity 0. They will NOT be saved to the server until you tap Submit Packing List.')}
                </Text>

                {/* Marking progress indicator */}
                {markingPending && (
                  <View style={styles.markingProgressWrap}>
                    <ActivityIndicator size="small" color={colors.amber} />
                    <Text
                      style={[
                        styles.markingProgressText,
                        { color: colors.amber },
                      ]}
                    >
                      {markingProgressText || t('Processing items...')}
                    </Text>
                  </View>
                )}

                {/* Actions */}
                <View style={styles.modalActionRow}>
                  <TouchableOpacity
                    style={[
                      styles.modalCancelBtn,
                      {
                        backgroundColor: colors.surface3,
                        borderColor: colors.border,
                        opacity: markingPending ? 0.5 : 1,
                      },
                    ]}
                    disabled={markingPending}
                    onPress={onClose}
                  >
                    <Text
                      style={[
                        styles.modalCancelBtnText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t('Keep Scanning')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modalConfirmBtn,
                      {
                        backgroundColor: colors.amber,
                        opacity: markingPending ? 0.7 : 1,
                      },
                    ]}
                    disabled={markingPending}
                    onPress={onConfirmMarkZero}
                  >
                    {markingPending ? (
                      <ActivityIndicator size="small" color="#0B0F14" />
                    ) : (
                      <Text
                        style={[
                          styles.modalConfirmBtnText,
                          { color: '#0B0F14' },
                        ]}
                      >
                        {t('Mark 0 in Cart')}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  modalIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 13,
    fontFamily: monoFont,
    marginTop: 1,
  },
  pendingCountCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: 10,
  },
  pendingCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pendingCountBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pendingCountNumber: {
    fontSize: 28,
    fontFamily: monoFont,
    fontWeight: '900',
  },
  pendingCountHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 2,
  },
  pendingCountSub: {
    fontSize: 13,
    fontFamily: monoFont,
  },
  deptListWrap: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: 10,
  },
  deptListHeader: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  deptListScroll: {
    maxHeight: 140,
  },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  deptRowName: {
    flex: 1,
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  deptRowCount: {
    fontSize: 12,
    fontFamily: monoFont,
    fontWeight: '800',
  },
  pendingInstructionText: {
    fontSize: 13,
    fontFamily: monoFont,
    lineHeight: 16,
    marginBottom: 12,
  },
  markingProgressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
    marginVertical: 8,
  },
  markingProgressText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  modalCancelBtnText: {
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  modalConfirmBtnText: {
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '800',
  },
});
