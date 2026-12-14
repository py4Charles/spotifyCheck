import { StyleSheet, View } from 'react-native';

import { initials } from '@/lib/format';
import { colors, fonts, radii } from '@/lib/theme';

import { AppText } from './AppText';

/** Each person keeps the same hue everywhere, so a group is easy to scan. */
const HUES = [
  { bg: '#3B3360', fg: '#C9B8FF' },
  { bg: '#1E4152', fg: '#8FDCF0' },
  { bg: '#4A3248', fg: '#FFB3C7' },
  { bg: '#41402F', fg: '#F2DC8A' },
  { bg: '#24433C', fg: '#9BE3C4' },
  { bg: '#46363A', fg: '#FFBFA3' },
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
