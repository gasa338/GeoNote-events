/**
 * **Problems in the JSON** — a yellow box on the Discover screen while testing.
 * Lists what `validate.ts` found and has a "Reload data" button.
 * Turn it off with `DISCOVER_CONFIG.showDataProblems = false`.
 *
 * @module features/discover/components/DataProblems
 * @category Feature: Discover
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';

import { DISCOVER_CONFIG } from '../discoverConfig';
import { useDiscoverStore } from '../discoverStore';

export function DataProblems() {
  const t = useT();
  const { colors } = useTheme();
  const problems = useDiscoverStore((state) => state.problems);
  const loadedFrom = useDiscoverStore((state) => state.loadedFrom);
  const reload = useDiscoverStore((state) => state.reload);
  const [open, setOpen] = useState(false);

  if (!DISCOVER_CONFIG.showDataProblems) return null;
  if (problems.length === 0 && loadedFrom !== 'remote') return null;

  return (
    <View style={[styles.box, { backgroundColor: problems.length ? colors.warningSoft : colors.surfaceMuted }]}>
      <View style={styles.header}>
        <Icon name={problems.length ? 'warning-outline' : 'cloud-done-outline'} size={18} color={problems.length ? 'warning' : 'textSecondary'} />
        <AppText variant="caption" style={{ flex: 1, fontWeight: '600', color: problems.length ? colors.warning : colors.textSecondary }}>
          {problems.length ? t.discover.problemsTitle(problems.length) : t.discover.loadedRemote}
        </AppText>
        {problems.length ? (
          <Pressable onPress={() => setOpen(!open)} hitSlop={8} accessibilityRole="button">
            <AppText variant="caption" color="primary" style={{ fontWeight: '600' }}>
              {open ? t.discover.hideProblems : t.discover.showProblems}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {open
        ? problems.map((problem, index) => (
            <AppText key={`${problem.where}-${index}`} variant="caption" color="textSecondary" style={{ fontSize: 12 }}>
              • {problem.where}: {problem.message}
            </AppText>
          ))
        : null}
      <View style={styles.footer}>
        <AppText variant="caption" color="textTertiary" style={{ fontSize: 11, flex: 1 }}>
          {t.discover.problemsHint}
        </AppText>
        <Pressable onPress={() => void reload()} hitSlop={8} accessibilityRole="button" style={styles.reload}>
          <Icon name="refresh" size={14} color="primary" />
          <AppText variant="caption" color="primary" style={{ fontWeight: '600', fontSize: 12 }}>
            {t.discover.reload}
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  reload: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
