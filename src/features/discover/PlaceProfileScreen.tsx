/**
 * **Place profile** — everything about one place from `discover.json`:
 * cover photo, name, category, tags, description, address and distance,
 * open now / today's hours, Follow, story highlights, "Remind me when I'm near"
 * (creates a normal zone), and tabs Events / Posts.
 *
 * Route: `src/app/(tabs)/places/[id].tsx`.
 *
 * @module features/discover/PlaceProfileScreen
 * @category Feature: Discover
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';

import { SheetScreen } from '@/components/SheetScreen';
import { AppText, Button, Divider, Icon, IconTile, type IconName } from '@/components/ui';
import { usePosition } from '@/hooks/usePosition';
import { useLanguage, useT } from '@/i18n/useT';
import { spacing, useTheme } from '@/theme';
import { distanceMeters, formatDistance } from '@/utils/geo';

import { FollowButton, HighlightCircle, PostCard } from './components/PlaceParts';
import { EventRow } from './components/ResultRows';
import { useDiscoverData } from './discoverStore';
import { categoryLine, categoryLook, pick, tagNames } from './logic/format';
import { isOpenNow, nextOccurrence, todayHours } from './logic/time';
import { useNow } from './logic/useNow';

export default function PlaceProfileScreen() {
  const t = useT();
  const language = useLanguage();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useDiscoverData();
  const place = data.places.find((candidate) => candidate.id === id);
  const position = usePosition();
  const now = useNow();
  const [tab, setTab] = useState<'events' | 'posts'>('events');

  if (!place) {
    return (
      <SheetScreen backLabel={t.discover.title}>
        <AppText color="textSecondary">{t.discover.missingPlace}</AppText>
      </SheetScreen>
    );
  }

  const look = categoryLook(data, place.categoryId);
  const distance = position ? distanceMeters(position, place) : null;
  const open = isOpenNow(place, now);
  const hours = todayHours(place, now);
  const fullAddress = [place.address, place.city].filter(Boolean).join(', ');

  // Upcoming events of this place, soonest first.
  const events = data.events
    .filter((event) => event.placeId === place.id)
    .flatMap((event) => {
      const occurrence = nextOccurrence(event, now);
      return occurrence ? [{ event, occurrence }] : [];
    })
    .sort((a, b) => a.occurrence.start - b.occurrence.start);
  const posts = data.posts.filter((post) => post.placeId === place.id);

  function share() {
    if (!place) return;
    void Share.share({ message: t.discover.shareMessage(place.name, fullAddress) });
  }

  /** "Remind me when I'm near" = the zone editor, already filled in with this place. */
  function remindMe() {
    if (!place) return;
    router.push({ pathname: '/edit-zone/[id]', params: { id: 'new', name: place.name, lat: String(place.latitude), lng: String(place.longitude) } });
  }

  return (
    <SheetScreen backLabel={t.discover.title} cover={place.cover ?? undefined} mapHeight={230} headerRight={null}>
      {/* Header */}
      <View style={{ gap: spacing.md }}>
        <View style={styles.headerRow}>
          <IconTile name={look.icon} color={look.color} size={56} />
          <View style={{ flex: 1 }}>
            <AppText variant="display">{place.name}</AppText>
            <AppText variant="caption" color="textSecondary">
              {categoryLine(data, place.categoryId, place.subcategoryId, language)}
              {place.area ? ` · ${place.area}` : ''}
            </AppText>
          </View>
          <Pressable onPress={share} hitSlop={10} accessibilityRole="button" accessibilityLabel="Share">
            <Icon name="share-social-outline" size={22} color="textSecondary" />
          </Pressable>
        </View>

        {place.tagIds.length > 0 ? (
          <View style={styles.tags}>
            {tagNames(data, place.tagIds, language).map((name) => (
              <View key={name} style={[styles.tag, { backgroundColor: colors.surfaceMuted }]}>
                <AppText variant="caption" color="textSecondary" style={{ fontSize: 12 }}>
                  {name}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}

        {pick(place.description, language) ? <AppText variant="body">{pick(place.description, language)}</AppText> : null}

        <View style={styles.inline}>
          <Icon name="location-outline" size={15} color="textSecondary" />
          <AppText variant="caption" color="textSecondary" style={{ flex: 1 }}>
            {fullAddress}
            {distance !== null ? ` · ${formatDistance(distance)}` : ''}
          </AppText>
        </View>
        {open !== null ? (
          <View style={styles.inline}>
            <Icon name="time-outline" size={15} color={open ? 'success' : 'textSecondary'} />
            <AppText variant="caption" color={open ? 'success' : 'textSecondary'}>
              {open ? t.discover.open : t.discover.closed}
              {hours ? ` · ${t.discover.hoursToday(hours)}` : ''}
            </AppText>
          </View>
        ) : null}
        {place.website ? (
          <Pressable style={styles.inline} onPress={() => void Linking.openURL(place.website as string)} accessibilityRole="link">
            <Icon name="globe-outline" size={15} color="primary" />
            <AppText variant="caption" color="primary">
              {place.website.replace(/^https?:\/\//, '')}
            </AppText>
          </Pressable>
        ) : null}

        <View style={[styles.inline, { justifyContent: 'space-between' }]}>
          <FollowButton placeId={place.id} size="large" />
          <AppText variant="caption" color="textSecondary">
            {t.discover.followers(place.followers)}
          </AppText>
        </View>
        <Button title={t.discover.remindMe} icon="notifications-outline" variant="soft" onPress={remindMe} />
      </View>

      {/* Story highlights */}
      {place.highlights.length > 0 && place.story.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
          {place.highlights.map((highlight, index) => (
            <HighlightCircle
              key={highlight.id}
              icon={highlight.icon as IconName}
              label={pick(highlight.label, language)}
              onPress={() => router.push({ pathname: '/story/[placeId]', params: { placeId: place.id, index: String(Math.min(index, place.story.length - 1)) } })}
            />
          ))}
        </ScrollView>
      ) : null}

      {/* Tabs: Events / Posts */}
      <View style={{ gap: spacing.md }}>
        <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
          {(['events', 'posts'] as const).map((key) => (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === key }}
              style={[styles.tab, tab === key && { borderBottomColor: colors.primary }]}>
              <AppText variant="button" color={tab === key ? 'primary' : 'textSecondary'} style={{ fontSize: 15 }}>
                {key === 'events' ? `${t.discover.upcomingEvents} · ${events.length}` : `${t.discover.posts} · ${posts.length}`}
              </AppText>
            </Pressable>
          ))}
        </View>

        {tab === 'events' ? (
          events.length === 0 ? (
            <AppText variant="body" color="textSecondary">
              {t.discover.noEvents}
            </AppText>
          ) : (
            events.map(({ event, occurrence }, index) => (
              <View key={event.id}>
                {index > 0 ? <Divider /> : null}
                <EventRow
                  item={{ kind: 'event', id: event.id, event, place, occurrence, distance }}
                  now={now}
                  onPress={() => router.push({ pathname: '/places/event/[id]', params: { id: event.id } })}
                />
              </View>
            ))
          )
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} layout="compact" showPlace={false} />)
        )}
      </View>
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tabs: { flexDirection: 'row', gap: spacing.xl, borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { paddingBottom: spacing.sm, borderBottomWidth: 2, borderBottomColor: 'transparent' },
});
