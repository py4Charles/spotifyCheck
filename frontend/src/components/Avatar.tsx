import { StyleSheet, View } from 'react-native';

import { initials } from '@/lib/format';
import { colors, fonts, radii } from '@/lib/theme';

import { AppText } from './AppText';

/** Each person keeps the same hue everywhere, so a group is easy to scan. */
const HUES = [
  { bg: '#2E2A52', fg: '#C4B5FD' },
  { bg: '#1B3A48', fg: '#7DD3FC' },
  { bg: '#4A2C3F', fg: '#FFA9C4' },
  { bg: '#3A3520', fg: '#FCD34D' },
  { bg: '#1E3B34', fg: '#6EE7B7' },
  { bg: '#3D2B27', fg: '#FDBA8C' },
];

function hueFor(name: string) {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) | 0;
  }
  return HUES[Math.abs(hash) % HUES.length];
}

type AvatarProps = {
  name: string;
  size?: number;
  /** Dim the avatar, e.g. for someone who hasn't joined yet. */
  muted?: boolean;
};

export function Avatar({ name, size = 40, muted = false }: AvatarProps) {
  const hue = muted ? { bg: colors.surfaceElevated, fg: colors.textMuted } : hueFor(name);

  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: radii.pill, backgroundColor: hue.bg },
      ]}
    >
      <AppText
        color={hue.fg}
        style={{ fontFamily: fonts.bodyBold, fontSize: Math.max(11, size * 0.36) }}
      >
        {initials(name) || '?'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
