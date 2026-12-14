import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, spacing } from '@/lib/theme';

import { AppText } from './AppText';

type NoticeProps = {
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: 'info' | 'success' | 'warning';
  /** `plain` drops the background, for notes that sit under a form. */
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Notice({
  message,
  icon = 'information-circle-outline',
  tone = 'info',
  plain = false,
  style,
}: NoticeProps) {
  const palette = PALETTE[tone];
  return (
    <View
      style={[
        styles.notice,
        !plain && { backgroundColor: palette.background, padding: spacing.md },
        style,
      ]}
    >
      <Ionicons name={icon} size={18} color={palette.icon} style={styles.icon} />
      <AppText variant="caption" color={palette.text} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const PALETTE = {
  info: { background: colors.surface, icon: colors.textMuted, text: colors.textMuted },
  success: { background: colors.successSoft, icon: colors.success, text: colors.success },
  warning: { background: colors.warningSoft, icon: colors.warning, text: colors.text },
};

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderRadius: radii.md,
  },
  icon: {
    marginTop: 0,
  },
  text: {
    flex: 1,
  },
});
