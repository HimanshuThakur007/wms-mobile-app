import React from 'react';
import { View, Text, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { borderRadius, spacing, monoFont } from '../../constants/theme';

interface ApiLoadingOverlayProps {
  visible: boolean;
  message?: string;
  subtext?: string;
}

export const ApiLoadingOverlay: React.FC<ApiLoadingOverlayProps> = ({
  visible,
  message,
  subtext,
}) => {
  const { colors } = useTheme();
  const { t } = useLanguage();

  if (!visible) return null;

  const displayMessage = message ? t(message, message) : t('Processing API Request...', 'Processing API Request...');
  const displaySubtext = subtext ? t(subtext, subtext) : t('Communicating with WMS Server...', 'Communicating with WMS Server...');

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={() => {}}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={[styles.iconContainer, { backgroundColor: colors.primaryMuted }]}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>

          <Text style={[styles.message, { color: colors.textPrimary }]}>
            {displayMessage}
          </Text>

          <Text style={[styles.subtext, { color: colors.textMuted }]}>
            {displaySubtext}
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '88%',
    maxWidth: 340,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  message: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtext: {
    fontSize: 14,
    fontFamily: monoFont,
    textAlign: 'center',
  },
});
