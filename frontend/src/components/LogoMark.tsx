import { StyleSheet, View } from 'react-native';

import { colors, radii } from '@/lib/theme';

type LogoMarkProps = {
  size?: number;
};

/** The pot motif as a mark: a share bar filling up, on a gold tile. */
export function LogoMark({ size = 48 }: LogoMarkProps) {
  const inner = size * 0.56;
  return (
    <View
      accessible={false}
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: size * 0.32, padding: (size - inner) / 2 },
      ]}
    >
      <View style={[styles.bars, { gap: size * 0.06 }]}>
        {[0.4, 0.62, 0.84, 1].map((height, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              {
                height: inner * height,
                backgroundColor: index < 3 ? colors.onPrimary : 'rgba(36, 26, 5, 0.28)',
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  bar: {
    flex: 1,
    borderRadius: radii.sm,
  },
});
