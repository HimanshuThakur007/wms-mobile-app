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
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { borderRadius, monoFont } from '../../../constants/theme';

interface ChangeBinModalProps {
  visible: boolean;
  currentBin: string;
  value: string;
  loading?: boolean;
  error?: string | null;
  onValueChange: (val: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export const ChangeBinModal: React.FC<ChangeBinModalProps> = ({
  visible,
  currentBin,
  value,
  loading = false,
  error = null,
  onValueChange,
  onClose,
  onConfirm,
}) => {
  const { colors } = useTheme();
  const { t } = useLanguage();

  const canSubmit = value.trim().length > 0 && !loading;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!loading) onClose();
      }}
    >
      <TouchableWithoutFeedback
        onPress={() => {
          if (!loading) onClose();
        }}
      >
        <View style={styles.modalBackdrop}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ width: '100%', alignItems: 'center' }}
            >
              <View style={[styles.modalCard, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                <View style={styles.modalHeader}>
                  <View style={[styles.modalIconBox, { backgroundColor: colors.violetMuted }]}>
                    <Ionicons name="location" size={20} color={colors.violet} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                      {t('Change Bin', 'Change Bin')}
                    </Text>
                    <Text style={[styles.modalSubtitle, { color: colors.textMuted }]} numberOfLines={1}>
                      {t('Current Bin', 'Current Bin')}: {currentBin}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={onClose}
                    disabled={loading}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={{ padding: 4, opacity: loading ? 0.5 : 1 }}
                  >
                    <Ionicons name="close" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
                  {t('DESTINATION BIN LOCATION')}
                </Text>

                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: colors.surface3,
                      borderColor: error ? colors.red : colors.violet,
                    },
                  ]}
                >
                  <Ionicons name="location-outline" size={18} color={error ? colors.red : colors.violet} />
                  <TextInput
                    style={[styles.textInput, { color: colors.textPrimary }]}
                    placeholder={t('Enter destination Bin (e.g. G1, BIN-A1-01)...')}
                    placeholderTextColor={colors.textMuted}
                    value={value}
                    onChangeText={onValueChange}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    autoFocus
                    selectTextOnFocus
                    editable={!loading}
                    returnKeyType="done"
                    onSubmitEditing={() => {
                      if (canSubmit) onConfirm();
                    }}
                  />
                  {value.length > 0 && !loading && (
                    <TouchableOpacity
                      onPress={() => onValueChange('')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>

                {error ? (
                  <Text style={[styles.errorText, { color: colors.red }]}>{error}</Text>
                ) : null}

                <View style={styles.modalActionRow}>
                  <TouchableOpacity
                    style={[
                      styles.modalCancelBtn,
                      {
                        backgroundColor: colors.surface3,
                        borderColor: colors.border,
                        opacity: loading ? 0.5 : 1,
                      },
                    ]}
                    onPress={onClose}
                    disabled={loading}
                  >
                    <Text style={[styles.modalCancelBtnText, { color: colors.textSecondary }]}>
                      {t('Cancel', 'Cancel')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modalConfirmBtn,
                      {
                        backgroundColor: colors.violet,
                        opacity: canSubmit ? 1 : 0.6,
                      },
                    ]}
                    onPress={onConfirm}
                    disabled={!canSubmit}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={[styles.modalConfirmBtnText, { color: '#FFFFFF' }]}>
                        {t('Update Bin', 'Update Bin')}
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
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    marginBottom: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '700',
    paddingVertical: 0,
  },
  errorText: {
    fontSize: 11,
    fontFamily: monoFont,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '700',
  },
  modalConfirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmBtnText: {
    fontSize: 13,
    fontFamily: monoFont,
    fontWeight: '800',
  },
});
