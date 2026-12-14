import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/lib/theme';

import { AppText } from './AppText';

type StatProps = {
  label: string;
  value: string;
  valueColor?: string;
  style?: StyleProp<ViewStyle>;
};

/** A small sentence-case label above its value. */
export function Stat({ label, value, valueColor = colors.text, style }: StatProps) {
  return (
    <View style={[styles.stat, style]}>
      <AppText variant="label" color={colors.textFaint}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" color={valueColor} numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  stat: {
    flex: 1,
    gap: 2,
  },
});
