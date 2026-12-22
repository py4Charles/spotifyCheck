import { Ionicons } from '@expo/vector-icons';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/AppText';
import { LogoMark } from '@/components/LogoMark';
import { DEFAULT_GRACE_DAYS, DEFAULT_REMINDER_DAYS_BEFORE } from '@/lib/constants';
import { colors, fonts, spacing } from '@/lib/theme';

const OTP_DIGITS = 6;
const TILE_COLUMNS = 5;
const TILE_ROWS = 3;

const GLOW_WEB = `radial-gradient(closest-side, ${colors.glowStrong} 0%, ${colors.glowMedium} 38%, ${colors.glowSoft} 68%, ${colors.glowClear} 100%)`;

const GLOW_NATIVE: ViewStyle['backgroundImage'] = [
  {
    type: 'radial-gradient',
    shape: 'circle',
    size: 'closest-side',
    position: { top: '50%', left: '50%' },
    colorStops: [
      { color: colors.glowStrong, positions: ['0%'] },
      { color: colors.glowMedium, positions: ['38%'] },
      { color: colors.glowSoft, positions: ['68%'] },
      { color: colors.glowClear, positions: ['100%'] },
    ],
  },
];

const SPOTLIGHT_WEB = `radial-gradient(closest-side, ${colors.spotlightCore} 0%, ${colors.spotlight} 42%, ${colors.spotlightFaint} 70%, ${colors.glowClear} 100%)`;

type TileTint = 'primary' | 'success';

type TileDef =
  | { kind: 'icon'; icon: keyof typeof Ionicons.glyphMap; tint?: TileTint }
  | { kind: 'text'; label: string; tint?: TileTint }
  | { kind: 'mark' };

const TINT_COLOR: Record<TileTint, string> = {
  primary: colors.primary,
  success: colors.success,
};

const TILES: TileDef[] = [
  { kind: 'icon', icon: 'people-outline' },
  { kind: 'text', label: 'AB' },
  { kind: 'icon', icon: 'wallet-outline' },
  { kind: 'text', label: 'KM' },
  { kind: 'icon', icon: 'notifications-outline' },
  { kind: 'text', label: 'EO' },
  { kind: 'icon', icon: 'pie-chart-outline' },
  { kind: 'mark' },
  { kind: 'icon', icon: 'receipt-outline' },
  { kind: 'text', label: 'KA' },
  { kind: 'icon', icon: 'checkmark-circle', tint: 'success' },
  { kind: 'icon', icon: 'card-outline' },
  { kind: 'text', label: 'GH₵', tint: 'primary' },
  { kind: 'icon', icon: 'calendar-outline' },
  { kind: 'icon', icon: 'chatbubble-ellipses-outline' },
];

/** Outer rows and columns fade into the band, leaving the middle tile lit. */
const TILE_OPACITY = [
  0.24, 0.46, 0.68, 0.46, 0.24,
  0.4, 0.78, 1, 0.72, 0.4,
  0.18, 0.34, 0.5, 0.34, 0.18,
];

const STATS = [
  { value: DEFAULT_GRACE_DAYS, label: 'Grace days' },
  { value: DEFAULT_REMINDER_DAYS_BEFORE, label: 'Reminder days' },
  { value: OTP_DIGITS, label: 'Sign-in code digits' },
  { value: 0, label: 'Passwords saved' },
];

type WebRect = { left: number; top: number };

type WebNode = {
  addEventListener?: (type: string, listener: (event: unknown) => void) => void;
  removeEventListener?: (type: string, listener: (event: unknown) => void) => void;
  getBoundingClientRect?: () => WebRect;
};

type IntersectionEntry = {
  isIntersecting: boolean;
  boundingClientRect: { top: number; bottom: number };
};

type IntersectionObserverLike = {
  observe: (target: unknown) => void;
  disconnect: () => void;
};

type IntersectionObserverCtor = new (
  callback: (entries: IntersectionEntry[]) => void,
  options?: { rootMargin?: string },
) => IntersectionObserverLike;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      if (active) setReduced(value);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}

const SPLIT_BREAKPOINT = 1180;
const SPLIT_ASIDE_WIDTH = 400;

export default function AdaptyAtScale({ aside }: { aside?: ReactNode } = {}) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  const mobile = width < 768;
  const split = Boolean(aside) && width >= SPLIT_BREAKPOINT;
  const wide = split || width >= 1024;

  const contentWidth = mobile ? width : Math.min(split ? 1280 : 1080, width);
  const fullInnerWidth = mobile ? width : contentWidth - spacing.xl * 2;
  const innerWidth = split
    ? fullInnerWidth - SPLIT_ASIDE_WIDTH - spacing.huge
    : fullInnerWidth;
  const tileSize = mobile
    ? Math.round(width * 0.1433)
    : Math.round(Math.min(108, Math.max(52, innerWidth * 0.1008)));
  const gapX = mobile ? Math.round(tileSize * 0.25) : wide ? 24 : Math.round(tileSize * 0.22);
  const gapY = mobile ? Math.round(tileSize * 0.173) : wide ? 18 : Math.round(tileSize * 0.17);
  const gridWidth = tileSize * TILE_COLUMNS + gapX * (TILE_COLUMNS - 1);
  const gridHeight = tileSize * TILE_ROWS + gapY * (TILE_ROWS - 1);
  const artworkHeight = mobile
    ? Math.max(gridHeight + spacing.huge, Math.round((width * 444) / 720))
    : Math.max(gridHeight + spacing.lg, Math.round((innerWidth * 372) / 1080));
  const gridLeft = Math.round((innerWidth - gridWidth) / 2);
  const gridTop = Math.round((artworkHeight - gridHeight) / 2);

  const glowSize = tileSize * 4.4;
  const torchSize = 500;
  const ambientSize = mobile ? width * 1.45 : Math.min(width, 1440) * 0.62;
  const showTorch = !reducedMotion && Platform.OS === 'web';

  const rootRef = useRef<ViewInstance>(null);
  const artworkRef = useRef<ViewInstance>(null);
  const [torchOpacity] = useState(() => new Animated.Value(0));
  const [spot] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const activeRef = useRef(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || reducedMotion) return;
    const root = rootRef.current as unknown as WebNode | null;
    const artwork = artworkRef.current as unknown as WebNode | null;
    if (!root?.addEventListener || !artwork?.getBoundingClientRect) return;

    const scope = globalThis as unknown as {
      matchMedia?: (query: string) => { matches: boolean };
    };

    const handleMove = (event: unknown) => {
      const pointer = event as { clientX?: number; clientY?: number; pointerType?: string };
      if (pointer.pointerType === 'touch') return;
      if (pointer.clientX === undefined || pointer.clientY === undefined) return;
      if (scope.matchMedia && !scope.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        return;
      }
      const rect = artwork.getBoundingClientRect?.();
      if (!rect) return;
      spot.setValue({
        x: pointer.clientX - rect.left - gridLeft,
        y: pointer.clientY - rect.top - gridTop,
      });
      if (!activeRef.current) {
        activeRef.current = true;
        setActive(true);
      }
    };

    const handleLeave = () => {
      if (!activeRef.current) return;
      activeRef.current = false;
      setActive(false);
    };

    root.addEventListener('pointermove', handleMove);
    root.addEventListener('pointerleave', handleLeave);
    return () => {
      root.removeEventListener?.('pointermove', handleMove);
      root.removeEventListener?.('pointerleave', handleLeave);
    };
  }, [reducedMotion, spot, gridLeft, gridTop]);

  useEffect(() => {
    if (reducedMotion) {
      torchOpacity.setValue(0);
      return;
    }
    Animated.timing(torchOpacity, {
      toValue: active ? 1 : 0,
      duration: active ? 300 : 700,
      useNativeDriver: false,
    }).start();
  }, [active, reducedMotion, torchOpacity]);

  const headline =
    width <= 480
      ? 'One person pays the bill. Everyone else sees what they owe.'
      : 'One person pays the bill.\nEveryone else sees what they owe.';

  const renderStat = (stat: (typeof STATS)[number], compact: boolean) => (
    <StatFigure
      value={stat.value}
      label={stat.label}
      compact={compact}
      reducedMotion={reducedMotion}
    />
  );

  return (
    <View
      ref={rootRef}
      style={styles.section}
      role="region"
      accessibilityLabel="Spoticheck at scale"
    >
      <View
        style={[
          styles.band,
          mobile
            ? styles.bandMobile
            : split
              ? styles.bandSplit
              : wide
                ? styles.bandWide
                : styles.bandTablet,
          split && { minHeight: height },
        ]}
      >
        <View
          style={styles.backdrop}
          pointerEvents="none"
          accessible={false}
          aria-hidden
        >
          <Glow
            size={ambientSize}
            style={{
              top: -ambientSize * 0.42,
              right: -ambientSize * 0.16,
              opacity: 0.6,
            }}
          />
          <Glow
            size={ambientSize * 0.55}
            style={{
              left: -ambientSize * 0.3,
              bottom: -ambientSize * 0.32,
              opacity: 0.55,
            }}
          />
        </View>

        <View
          style={[
            styles.container,
            mobile && styles.containerMobile,
            split && styles.containerSplit,
          ]}
        >
          <View style={[styles.bandColumn, split && styles.bandColumnSplit]}>
          <View
            ref={artworkRef}
            style={[styles.artwork, { height: artworkHeight }]}
          >
            <Glow
              size={glowSize}
              style={{
                left: (innerWidth - glowSize) / 2,
                top: (artworkHeight - glowSize) / 2,
              }}
            />

            <View style={[styles.grid, { width: gridWidth }]}>
              {Array.from({ length: TILE_ROWS }, (_, rowIndex) => (
                <View
                  key={rowIndex}
                  style={[
                    styles.tileRow,
                    rowIndex > 0 && { marginTop: gapY },
                  ]}
                >
                  {TILES.slice(
                    rowIndex * TILE_COLUMNS,
                    (rowIndex + 1) * TILE_COLUMNS,
                  ).map((tile, columnIndex) => {
                    const index = rowIndex * TILE_COLUMNS + columnIndex;
                    const isCenter = index === 7;
                    const tileLeft = columnIndex * (tileSize + gapX);
                    const tileTop = rowIndex * (tileSize + gapY);
                    return (
                      <View
                        key={index}
                        style={[
                          styles.tile,
                          {
                            width: tileSize,
                            height: tileSize,
                            borderRadius: tileSize * 0.24,
                            opacity: TILE_OPACITY[index],
                            marginLeft: columnIndex > 0 ? gapX : 0,
                          },
                          isCenter && styles.tileCenter,
                        ]}
                      >
                        <TileContent tile={tile} size={tileSize} />
                        {isCenter ? (
                          <Shimmer size={tileSize} reducedMotion={reducedMotion} />
                        ) : null}
                        {showTorch ? (
                          <Animated.View
                            pointerEvents="none"
                            accessible={false}
                            aria-hidden
                            style={[
                              styles.tileTorch,
                              {
                                width: torchSize,
                                height: torchSize,
                                borderRadius: torchSize / 2,
                                marginLeft: -torchSize / 2,
                                marginTop: -torchSize / 2,
                                opacity: torchOpacity,
                                transform: [
                                  { translateX: Animated.add(spot.x, -tileLeft) },
                                  { translateY: Animated.add(spot.y, -tileTop) },
                                ],
                              },
                            ]}
                          />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>

          <View
            style={[
              styles.content,
              mobile && styles.contentMobile,
              wide && styles.contentWide,
              split && styles.contentSplit,
            ]}
          >
            <AppText
              variant={mobile ? 'title' : 'hero'}
              align={wide ? 'center' : 'left'}
              accessibilityRole="header"
              style={styles.headline}
            >
              {headline}
            </AppText>

            {wide ? (
              <View style={[styles.statsRow, { marginTop: spacing.xxl + spacing.sm }]}>
                {STATS.map((stat, index) => (
                  <Fragment key={stat.label}>
                    {index > 0 ? (
                      <View style={styles.statDivider}>
                        <DashedLine
                          direction="vertical"
                          segments={18}
                          style={styles.statDividerLine}
                        />
                      </View>
                    ) : null}
                    {renderStat(stat, false)}
                  </Fragment>
                ))}
              </View>
            ) : (
              <View
                style={[
                  styles.statsGrid,
                  { marginTop: mobile ? spacing.xl : spacing.xxl + spacing.sm },
                ]}
              >
                <DashedLine direction="vertical" segments={28} style={styles.crossVertical} />
                <View style={styles.statsGridRow}>
                  <View style={styles.statsGridCell}>{renderStat(STATS[0], true)}</View>
                  <View style={styles.statsGridColumnGap} />
                  <View style={styles.statsGridCell}>{renderStat(STATS[1], true)}</View>
                </View>
                <View style={styles.statsGridRowGap}>
                  <DashedLine
                    direction="horizontal"
                    segments={16}
                    style={styles.crossHorizontal}
                  />
                </View>
                <View style={styles.statsGridRow}>
                  <View style={styles.statsGridCell}>{renderStat(STATS[2], true)}</View>
                  <View style={styles.statsGridColumnGap} />
                  <View style={styles.statsGridCell}>{renderStat(STATS[3], true)}</View>
                </View>
              </View>
            )}
          </View>
          </View>

          {split && aside ? <View style={styles.aside}>{aside}</View> : null}
        </View>
      </View>
    </View>
  );
}

function Glow({ size, style }: { size: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      aria-hidden
      style={[
        styles.glow,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundImage: Platform.OS === 'web' ? GLOW_WEB : GLOW_NATIVE,
        },
        style,
      ]}
    />
  );
}

function TileContent({ tile, size }: { tile: TileDef; size: number }) {
  if (tile.kind === 'mark') {
    return <LogoMark size={Math.round(size * 0.62)} />;
  }

  if (tile.kind === 'icon') {
    return (
      <Ionicons
        name={tile.icon}
        size={Math.round(size * 0.36)}
        color={tile.tint ? TINT_COLOR[tile.tint] : colors.textMuted}
      />
    );
  }

  return (
    <AppText
      style={[
        styles.tileLabel,
        {
          fontSize: Math.round(size * 0.27),
          lineHeight: Math.round(size * 0.32),
          color: tile.tint ? TINT_COLOR[tile.tint] : colors.text,
        },
      ]}
    >
      {tile.label}
    </AppText>
  );
}

const SHIMMER_GRID = 8;
const SHIMMER_CELLS = SHIMMER_GRID * SHIMMER_GRID;

function Shimmer({ size, reducedMotion }: { size: number; reducedMotion: boolean }) {
  const [lights, setLights] = useState<number[]>(() =>
    Array.from({ length: SHIMMER_CELLS }, () => Math.random() * 0.4),
  );

  useEffect(() => {
    if (reducedMotion) return;
    const scope = globalThis as unknown as { document?: { hidden?: boolean } };
    const timer = setInterval(() => {
      if (scope.document?.hidden) return;
      setLights((current) =>
        current.map((value) => (Math.random() < 0.036 ? Math.random() * 0.4 : value)),
      );
    }, 110);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  const inset = size * 0.17;
  const span = size - inset * 2;
  const dot = Math.max(2, Math.round(size * 0.028));
  const step = span / (SHIMMER_GRID - 1);

  return (
    <View style={styles.shimmer} pointerEvents="none" accessible={false} aria-hidden>
      {lights.map((value, index) => {
        const col = index % SHIMMER_GRID;
        const row = Math.floor(index / SHIMMER_GRID);
        return (
          <View
            key={index}
            style={[
              styles.shimmerCell,
              {
                width: dot,
                height: dot,
                left: inset + col * step - dot / 2,
                top: inset + row * step - dot / 2,
                opacity: value,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

function StatFigure({
  value,
  label,
  compact,
  reducedMotion,
}: {
  value: number;
  label: string;
  compact: boolean;
  reducedMotion: boolean;
}) {
  const figureRef = useRef<ViewInstance>(null);
  const [shown, setShown] = useState(value);
  const startedRef = useRef(false);
  const frameRef = useRef(0);

  useEffect(() => {
    startedRef.current = false;
    if (reducedMotion) return;

    const animate = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      let start: number | undefined;
      setShown(0);
      const step = (time: number) => {
        start ??= time;
        const progress = Math.min(1, (time - start) / 750);
        setShown(Math.round(value * (1 - (1 - progress) ** 3)));
        if (progress < 1) frameRef.current = requestAnimationFrame(step);
      };
      frameRef.current = requestAnimationFrame(step);
    };

    const scope = globalThis as unknown as {
      IntersectionObserver?: IntersectionObserverCtor;
      innerHeight?: number;
    };

    if (Platform.OS === 'web' && scope.IntersectionObserver) {
      const node = figureRef.current as unknown as object | null;
      if (!node) {
        animate();
        return;
      }
      let first = true;
      const observer = new scope.IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (first) {
            first = false;
            const viewportHeight = scope.innerHeight ?? 0;
            if (entry.boundingClientRect.top < viewportHeight && entry.boundingClientRect.bottom > 0) {
              observer.disconnect();
              return;
            }
          }
          if (entry.isIntersecting) {
            observer.disconnect();
            animate();
          }
        },
        { rootMargin: '-10% 0px -10% 0px' },
      );
      observer.observe(node);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(frameRef.current);
      };
    }

    animate();
    return () => cancelAnimationFrame(frameRef.current);
  }, [value, reducedMotion]);

  return (
    <View style={[styles.stat, compact ? styles.statLeft : styles.statCenter]}>
      <View ref={figureRef} style={styles.numberWrap}>
        <AppText
          variant={compact ? 'hero' : 'stat'}
          accessible={false}
          aria-hidden
          style={[styles.number, styles.reserve]}
        >
          {value}
        </AppText>
        <AppText
          variant={compact ? 'hero' : 'stat'}
          style={[styles.number, styles.count]}
        >
          {reducedMotion ? value : shown}
        </AppText>
      </View>
      <AppText variant="bodyStrong" style={styles.statLabel}>
        {label}
      </AppText>
    </View>
  );
}

function DashedLine({
  direction,
  segments,
  style,
}: {
  direction: 'vertical' | 'horizontal';
  segments: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacityAt = (index: number) => {
    const fromEdge = Math.min(index, segments - 1 - index) / ((segments - 1) / 2);
    return 0.08 + 0.36 * Math.min(1, fromEdge * 1.8);
  };

  return (
    <View
      pointerEvents="none"
      accessible={false}
      aria-hidden
      style={[
        direction === 'vertical' ? styles.dashedVertical : styles.dashedHorizontal,
        style,
      ]}
    >
      {Array.from({ length: segments }, (_, index) => (
        <View
          key={index}
          style={[
            direction === 'vertical' ? styles.dashVertical : styles.dashHorizontal,
            { opacity: opacityAt(index) },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
  },
  band: {
    position: 'relative',
    isolation: 'isolate',
    width: '100%',
    overflow: 'hidden',
    backgroundColor: colors.band,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  bandWide: {
    paddingTop: spacing.huge + spacing.xxl + spacing.sm,
    paddingBottom: spacing.huge * 2 + spacing.xxl - spacing.xs,
  },
  bandSplit: {
    flex: 1,
    justifyContent: 'center',
    borderTopWidth: 0,
    paddingTop: spacing.huge + spacing.lg,
    paddingBottom: spacing.huge + spacing.lg,
  },
  bandTablet: {
    paddingTop: spacing.huge * 2,
    paddingBottom: spacing.huge * 2 + spacing.xxl,
  },
  bandMobile: {
    paddingTop: 0,
    paddingBottom: spacing.huge + spacing.sm,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  glow: {
    position: 'absolute',
  },
  container: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
  },
  containerMobile: {
    paddingHorizontal: 0,
  },
  containerSplit: {
    maxWidth: 1280,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.huge,
  },
  bandColumn: {
    width: '100%',
  },
  bandColumnSplit: {
    width: 'auto',
    flex: 1,
    minWidth: 0,
  },
  aside: {
    width: SPLIT_ASIDE_WIDTH,
    flexShrink: 0,
  },
  artwork: {
    position: 'relative',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    alignItems: 'flex-start',
  },
  tileRow: {
    flexDirection: 'row',
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileCenter: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.primary,
  },
  tileLabel: {
    fontFamily: fonts.displayMedium,
    letterSpacing: -0.4,
  },
  shimmer: {
    ...StyleSheet.absoluteFill,
  },
  shimmerCell: {
    position: 'absolute',
    borderRadius: 1,
    backgroundColor: colors.shimmer,
  },
  tileTorch: {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundImage: SPOTLIGHT_WEB,
  },
  content: {
    position: 'relative',
    marginTop: spacing.xxl,
  },
  contentMobile: {
    paddingHorizontal: spacing.xl,
  },
  contentWide: {
    marginTop: spacing.huge + spacing.sm,
  },
  contentSplit: {
    marginTop: spacing.xxl + spacing.sm,
  },
  headline: {
    paddingHorizontal: 0,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
  },
  statDivider: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statDividerLine: {
    height: spacing.huge * 2 + spacing.xl,
  },
  stat: {
    gap: spacing.lg + spacing.xs,
  },
  statCenter: {
    alignItems: 'center',
  },
  statLeft: {
    alignItems: 'flex-start',
  },
  numberWrap: {
    position: 'relative',
  },
  number: {
    fontVariant: ['tabular-nums'],
  },
  reserve: {
    opacity: 0,
  },
  count: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  statLabel: {
    color: colors.text,
  },
  statsGrid: {
    position: 'relative',
    width: '100%',
  },
  statsGridRow: {
    flexDirection: 'row',
  },
  statsGridCell: {
    flex: 1,
    minWidth: 0,
  },
  statsGridColumnGap: {
    width: spacing.xxl,
    flexShrink: 0,
  },
  statsGridRowGap: {
    height: spacing.xxl + spacing.sm,
    justifyContent: 'center',
  },
  crossVertical: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    zIndex: 0,
  },
  crossHorizontal: {
    alignSelf: 'stretch',
  },
  dashedVertical: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dashedHorizontal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dashVertical: {
    width: 1,
    height: 5,
    backgroundColor: colors.textMuted,
  },
  dashHorizontal: {
    width: 5,
    height: 1,
    backgroundColor: colors.textMuted,
  },
});
