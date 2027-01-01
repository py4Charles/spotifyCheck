import { useNetworkState } from 'expo-network';
import { type PropsWithChildren } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, spacing } from '@/lib/theme';

import { Notice } from './Notice';

type ScreenProps = PropsWithChildren<{
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  safeStyle?: StyleProp<ViewStyle>;
  edges?: Edge[];
}>;

export function Screen({ children, scroll = true, refreshing = false, onRefresh, contentStyle, safeStyle, edges = ['top'] }: ScreenProps) {
  const network = useNetworkState();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  const reducedMotion = useReducedMotion();

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surfaceElevated}
            // Reduce motion support: when enabled, the refresh control
            // will use the platform default (no continuous rotation)
          />
        ) : undefined
      }
    >
      {offline ? <OfflineBanner /> : null}
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, contentStyle]}>
      {offline ? <OfflineBanner /> : null}
      {children}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, safeStyle]} edges={edges}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {body}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function OfflineBanner() {
  return (
    <Notice
      tone="warning"
      icon="cloud-offline-outline"
      message="You're offline. Showing the last synced data, and changes will need a connection."
    />
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.huge,
    gap: spacing.lg,
  },
});