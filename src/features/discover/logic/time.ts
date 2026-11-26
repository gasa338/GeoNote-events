/**
 * **Time helpers** for events and opening hours. Plain functions, easy to test.
 *
 * @module features/discover/logic/time
 * @category Feature: Discover
 */
import { DISCOVER_CONFIG } from '../discoverConfig';
import type { DiscoverEvent, Place, Weekday } from '../data/types';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** One concrete time an event happens. */
export interface Occurrence {
  start: number;
  end: number;
}

/**
 * The next time an event happens that has not ended yet (an event happening
 * right now counts), or `null` if it is over.
 * Weekly and monthly events repeat from `startsAt` until `repeatUntil`.
 */
export function nextOccurrence(event: DiscoverEvent, now: number): Occurrence | null {
  const length = event.durationMs;
  let start = event.startsAt;

  if (event.repeat === 'weekly' && start + length < now) {
    const weeks = Math.ceil((now - (start + length)) / (7 * DAY));
    start += weeks * 7 * DAY;
  } else if (event.repeat === 'monthly') {
    const date = new Date(start);
    while (date.getTime() + length < now) date.setMonth(date.getMonth() + 1);
    start = date.getTime();
  }

  if (start + length < now) return null;
  if (event.repeat !== 'none' && event.repeatUntil !== null && start > event.repeatUntil + DAY) return null;
  return { start, end: start + length };
}

/** Label for an upcoming event: happening now, today, tomorrow, soon — or nothing. */
export type EventBadge = 'now' | 'today' | 'tomorrow' | 'soon' | null;

export function eventBadge(occurrence: Occurrence, now: number): EventBadge {
  if (occurrence.start <= now && now <= Math.max(occurrence.end, occurrence.start + HOUR)) return 'now';
  const today = startOfDay(now);
  if (occurrence.start < today + DAY) return 'today';
  if (occurrence.start < today + 2 * DAY) return 'tomorrow';
  if (occurrence.start - now <= DISCOVER_CONFIG.soonHours * HOUR) return 'soon';
  return null;
}

/** True when the event should be shown in "Don't miss" (now, today, tomorrow or soon). */
export function isSoon(occurrence: Occurrence, now: number): boolean {
  return eventBadge(occurrence, now) !== null;
}

/** Midnight (local time) of the day of `time`. */
export function startOfDay(time: number): number {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** "When" filter for events. */
export type WhenFilter = 'any' | 'today' | 'weekend' | 'month';

/** Does this occurrence fall into the chosen period? */
export function matchesWhen(occurrence: Occurrence, when: WhenFilter, now: number): boolean {
  if (when === 'any') return true;
  const today = startOfDay(now);
  if (when === 'today') return occurrence.start < today + DAY;
  if (when === 'month') return occurrence.start < today + 31 * DAY;
  // Weekend: from this (or next) Saturday 00:00 until Monday 00:00. On a weekend day: until Monday.
  const weekday = new Date(now).getDay(); // 0 = Sunday
  const daysToSaturday = weekday === 0 ? -1 : 6 - weekday;
  const saturday = today + daysToSaturday * DAY;
  const monday = saturday + 2 * DAY;
  return occurrence.start < monday && occurrence.end >= Math.max(saturday, now);
}

/** Open right now? `null` = opening hours unknown. */
export function isOpenNow(place: Place, now: number): boolean | null {
  if (!place.openingHours) return null;
  const date = new Date(now);
  const ranges = place.openingHours[WEEKDAYS[date.getDay()]] ?? [];
  const minutes = date.getHours() * 60 + date.getMinutes();
  return ranges.some(([open, close]) => (close > open ? minutes >= open && minutes < close : minutes >= open || minutes < close));
}

/** Today's opening hours as text, e.g. "10:00–20:00", or null when closed / unknown. */
export function todayHours(place: Place, now: number): string | null {
  const ranges = place.openingHours?.[WEEKDAYS[new Date(now).getDay()]];
  if (!ranges?.length) return null;
  return ranges.map(([open, close]) => `${clock(open)}–${clock(close)}`).join(', ');
}

function clock(minutes: number): string {
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
