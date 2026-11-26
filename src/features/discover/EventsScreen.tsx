/**
 * **Events** — the agenda: every upcoming event from `discover.json`, grouped
 * Now · Today · Tomorrow · This week · Later, so nothing soon is missed.
 * "Filter in Discover" opens Discover with Events selected.
 *
 * Route: `src/app/(tabs)/events.tsx`.
 *
 * @module features/discover/EventsScreen
 * @category Feature: Discover
 */
import { router } from 'expo-router';
import { View } from 'react-native';

import { SheetScreen } from '@/components/SheetScreen';
import { AppText, Button, Divider } from '@/components/ui';
import { usePosition } from '@/hooks/usePosition';
import { useLanguage, useT } from '@/i18n/useT';
import { isInTabBar } from '@/navigation/features';
import { useAppStore } from '@/store/useAppStore';
import { spacing } from '@/theme';

import { DataProblems } from './components/DataProblems';
import { EventRow } from './components/ResultRows';
import { useDiscoverData, useDiscoverStore } from './discoverStore';
import { EMPTY_FILTERS, filterItems, type DiscoverItem } from './logic/filter';
import { eventBadge, startOfDay } from './logic/time';
import { useNow } from './logic/useNow';

type EventItem = Extract<DiscoverItem, { kind: 'event' }>;
type Group = 'now' | 'today' | 'tomorrow' | 'week' | 'later';

const DAY = 24 * 60 * 60 * 1000;

/** Which group an event belongs to. */
function groupOf(item: EventItem, now: number): Group {
  const badge = eventBadge(item.occurrence, now);
  if (badge === 'now' || badge === 'today' || badge === 'tomorrow') return badge;
  return item.occurrence.start < startOfDay(now) + 7 * DAY ? 'week' : 'later';
}

export default function EventsScreen() {
  const t = useT();
  const language = useLanguage();
  const position = usePosition();
  const now = useNow();
  const tabBar = useAppStore((state) => state.settings.tabBar);
  const data = useDiscoverData();
  const setFilters = useDiscoverStore((state) => state.setFilters);

  const events = filterItems(data, { ...EMPTY_FILTERS, kind: 'events' }, position, now, language) as EventItem[];
  const groups: Group[] = ['now', 'today', 'tomorrow', 'week', 'later'];

  function openInDiscover() {
    setFilters({ kind: 'events' });
    router.navigate('/places');
  }

  return (
    <SheetScreen backLabel={isInTabBar(tabBar, 'events') ? undefined : t.more.back}>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="display">{t.discover.eventsTitle}</AppText>
        <AppText variant="body" color="textSecondary">
          {t.discover.eventsSubtitle}
        </AppText>
      </View>

      <DataProblems />

      {events.length === 0 ? (
        <AppText variant="body" color="textSecondary">
          {t.discover.noUpcoming}
        </AppText>
      ) : null}

      {groups.map((group) => {
        const inGroup = events.filter((item) => groupOf(item, now) === group);
        if (inGroup.length === 0) return null;
        return (
          <View key={group} style={{ gap: spacing.xs }}>
            <AppText variant="overline" color={group === 'now' || group === 'today' ? 'warning' : 'textSecondary'}>
              {t.discover.groups[group]}
            </AppText>
            {inGroup.map((item, index) => (
              <View key={item.id}>
                {index > 0 ? <Divider /> : null}
                <EventRow item={item} now={now} onPress={() => router.push({ pathname: '/places/event/[id]', params: { id: item.event.id } })} />
              </View>
            ))}
          </View>
        );
      })}

      <Button title={t.discover.allInDiscover} icon="options-outline" variant="soft" onPress={openInDiscover} />
    </SheetScreen>
  );
}
