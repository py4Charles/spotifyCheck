import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/lib/theme';

import type { GroupMember } from '@/types';

import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Badge } from './Badge';

type MemberRowProps = {
  member: GroupMember;
  right?: ReactNode;
  last?: boolean;
};

export function MemberRow({ member, right, last = false }: MemberRowProps) {
  const joined = Boolean(member.user_id);

  return (
    <View style={[styles.row, !last && styles.divided]}>
      <Avatar name={member.display_name} muted={!joined} />
      <View style={styles.copy}>
        <View style={styles.nameRow}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
            {member.display_name}
          </AppText>
          {member.role === 'owner' ? (
            <Badge label="Owner" tone="gold" />
          ) : !joined ? (
            <Badge label="Invited" />
          ) : null}
        </View>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
          {member.email}
        </AppText>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  divided: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    flexShrink: 1,
  },
});
