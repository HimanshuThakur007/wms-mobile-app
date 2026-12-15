import React from 'react';
import { View, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageToggle } from './LanguageToggle';

interface HeaderActionsProps {
  showLogout?: boolean;
}

export const HeaderActions: React.FC<HeaderActionsProps> = ({
  showLogout = true,
}) => {
  const router = useRouter();
  const { logout } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const handleLogout = () => {
    Alert.alert(
      t('Sign Out'),
      t('Are you sure you want to end your terminal session?'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Sign Out'),
          style: 'destructive',
          onPress: () => {
            logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <LanguageToggle />
      {showLogout && (
        <TouchableOpacity
          style={[
            styles.btn,
            { backgroundColor: colors.redMuted, borderColor: `${colors.red}30` },
          ]}
          onPress={handleLogout}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.red} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
