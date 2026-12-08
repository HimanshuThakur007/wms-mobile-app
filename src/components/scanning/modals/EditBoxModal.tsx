import React from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { borderRadius, monoFont } from '../../../constants/theme';

interface EditBoxModalProps {
  visible: boolean;
  itemCode?: string;
  currentFormattedBoxNo?: string;
  value: string;
  formatPreview: (boxNum: number) => string;
  title?: string;
  label?: string;
  onValueChange: (val: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export const EditBoxModal: React.FC<EditBoxModalProps> = ({
  visible,
  itemCode,
  currentFormattedBoxNo,
  value,
  formatPreview,
  title,
  label,
  onValueChange,
  onClose,
  onConfirm,
}) => {
  const { colors } = useTheme();
  const { t } = useLanguage();

  const parsedVal = parseInt(value, 10);
  const previewStr = !isNaN(parsedVal) && parsedVal >= 1 ? formatPreview(parsedVal) : '—';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalBackdrop}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ width: '100%', alignItems: 'center' }}
            >
              <View style={[styles.modalCard, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                <View style={styles.modalHeader}>
                  <View style={[styles.modalIconBox, { backgroundColor: colors.primaryMuted }]}>
                    <Ionicons name="cube-outline" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                      {title || t('Edit Box No.', 'Edit Box No.')}
                    </Text>
                    <Text style={[styles.modalSubtitle, { color: colors.textMuted }]} numberOfLines={1}>
                      {t('Item', 'Item')}: {itemCode}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={onClose}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="close" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
                  {label || t('BOX NUMBER', 'BOX NUMBER')}
                </Text>
                <View style={[styles.stepperWrap, { backgroundColor: colors.surface3, borderColor: colors.primary }]}>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: colors.surface }]}
                    onPress={() => {
                      const val = parseInt(value || '1', 10);
                      if (val > 1) onValueChange(String(val - 1));
                    }}
                  >
                    <Ionicons name="remove" size={18} color={colors.textPrimary} />
                  </TouchableOpacity>

                  <TextInput
                    style={[styles.stepInput, { color: colors.primary }]}
                    keyboardType="numeric"
                    value={value}
                    onChangeText={(txt) => onValueChange(txt.replace(/[^0-9]/g, ''))}
                    selectTextOnFocus
                  />

                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: colors.surface }]}
                    onPress={() => {
                      const val = parseInt(value || '0', 10);
                      onValueChange(String(val + 1));
                    }}
                  >
                    <Ionicons name="add" size={18} color={colors.textPrimary} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.stepperSubtext, { color: colors.textMuted }]}>
                  {t('Preview', 'Preview')}: <Text style={{ color: colors.primary }}>{previewStr}</Text>
                  {currentFormattedBoxNo && currentFormattedBoxNo !== previewStr && previewStr !== '—' && (
                    <Text style={{ color: colors.textMuted }}> · {t('Was', 'Was')} {currentFormattedBoxNo}</Text>
                  )}
                </Text>

                <View style={styles.modalActionRow}>
                  <TouchableOpacity
                    style={[styles.modalCancelBtn, { backgroundColor: colors.surface3, borderColor: colors.border }]}
                    onPress={onClose}
                  >
                    <Text style={[styles.modalCancelBtnText, { color: colors.textSecondary }]}>{t('Cancel', 'Cancel')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalConfirmBtn, { backgroundColor: colors.primary }]}
                    onPress={onConfirm}
                  >
                    <Text style={[styles.modalConfirmBtnText, { color: '#0B0F14' }]}>{t('Update Box', 'Update')}</Text>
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
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  modalIconBox: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  modalSubtitle: {
    fontSize: 11,
    fontFamily: monoFont,
    marginTop: 1,
  },
  modalLabel: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '800',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    padding: 3,
    marginBottom: 8,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInput: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontFamily: monoFont,
    fontWeight: '800',
    paddingVertical: 4,
  },
  stepperSubtext: {
    fontSize: 11,
    fontFamily: monoFont,
    marginBottom: 14,
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    height: 40,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtnText: {
    fontSize: 14,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  modalConfirmBtn: {
    flex: 1,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmBtnText: {
    fontSize: 14,
    fontFamily: monoFont,
    fontWeight: '800',
  },
});
