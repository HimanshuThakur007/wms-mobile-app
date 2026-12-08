import React from 'react';
import {
  View,
  Text,
  TextInput,
  type TextInputInstance,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { borderRadius, monoFont } from '../../constants/theme';

interface HardwareScanInputCardProps {
  inputRef: React.RefObject<TextInputInstance | null>;
  itemCode: string;
  inputFocused: boolean;
  scanning: boolean;
  title?: string;
  subtitle: string;
  placeholderFocused?: string;
  placeholderBlurred?: string;
  accentColor?: string;
  onChangeText: (text: string) => void;
  onSubmitEditing: () => void;
  onFocus: () => void;
  onBlur: () => void;
}

export const HardwareScanInputCard: React.FC<HardwareScanInputCardProps> = ({
  inputRef,
  itemCode,
  inputFocused,
  scanning,
  title,
  subtitle,
  placeholderFocused,
  placeholderBlurred,
  accentColor,
  onChangeText,
  onSubmitEditing,
  onFocus,
  onBlur,
}) => {
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const themeAccent = accentColor || colors.primary;

  const resolvedTitle = title || t('hardware_scanner', 'Hardware Scanner');
  const resolvedFocusedPlaceholder = placeholderFocused || t('ready_to_scan_sku', '● Scanner Active — Ready to scan SKU...');
  const resolvedBlurredPlaceholder = placeholderBlurred || t('tap_to_focus_sub', 'Tap to focus scanner...');

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      focusable={false}
      accessible={false}
      onPress={() => inputRef.current?.focus()}
      style={[
        styles.scanCard,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.scanCardHeader}>
        <View style={[styles.scanIconBox, { backgroundColor: inputFocused ? themeAccent : colors.primaryMuted }]}>
          <Ionicons name="barcode-outline" size={20} color={inputFocused ? '#0B0F14' : themeAccent} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <Text style={[styles.scanCardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {resolvedTitle}
            </Text>
            <View
              style={[
                styles.activeLaserPill,
                {
                  backgroundColor: inputFocused ? `${colors.emerald}25` : colors.surface3,
                  borderColor: inputFocused ? colors.emerald : colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.pulsingDot,
                  { backgroundColor: inputFocused ? colors.emerald : colors.textMuted },
                ]}
              />
              <Text
                style={[
                  styles.activeLaserText,
                  { color: inputFocused ? colors.emerald : colors.textMuted },
                ]}
              >
                {inputFocused ? t('scanner_focused', 'SCANNER FOCUSED') : t('tap_to_focus', 'TAP TO FOCUS')}
              </Text>
            </View>
          </View>
          <Text style={[styles.scanCardSubtitle, { color: colors.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>

      <View style={styles.scanInputRow}>
        <View
          style={[
            styles.scanInputWrapper,
            {
              backgroundColor: inputFocused
                ? isDark
                  ? `${themeAccent}18`
                  : '#E6F9F3'
                : colors.surface3,
              borderColor: inputFocused ? themeAccent : colors.border,
              borderWidth: inputFocused ? 2 : 1.5,
              flex: 1,
            },
          ]}
        >
          {scanning ? (
            <ActivityIndicator size="small" color={themeAccent} style={{ marginRight: 6 }} />
          ) : (
            <Ionicons
              name="barcode"
              size={18}
              color={inputFocused ? themeAccent : colors.textMuted}
            />
          )}
          <TextInput
            ref={inputRef}
            style={[
              styles.scanTextInput,
              {
                color: colors.textPrimary,
                fontWeight: '700',
              },
            ]}
            placeholder={
              scanning
                ? 'Processing barcode scan...'
                : inputFocused
                ? placeholderFocused
                : placeholderBlurred
            }
            placeholderTextColor={inputFocused ? themeAccent : colors.textMuted}
            value={itemCode}
            onChangeText={onChangeText}
            onSubmitEditing={onSubmitEditing}
            onFocus={onFocus}
            onBlur={onBlur}
            showSoftInputOnFocus={false}
            caretHidden={false}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  scanCard: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  scanCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  scanIconBox: {
    width: 30,
    height: 30,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanCardTitle: {
    fontSize: 15,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  scanCardSubtitle: {
    fontSize: 11,
    fontFamily: monoFont,
    marginTop: 1,
  },
  activeLaserPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activeLaserText: {
    fontSize: 10,
    fontFamily: monoFont,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  scanInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scanInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
    minHeight: 38,
  },
  scanTextInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: monoFont,
    padding: 0,
    marginLeft: 6,
  },
});
