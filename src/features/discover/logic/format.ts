/**
 * **Text for dates, places and categories** on the Discover screens.
 *
 * @module features/discover/logic/format
 * @category Feature: Discover
 */
import type { IconName } from '@/components/ui';
import type { Language } from '@/data/types';
import type { Dictionary } from '@/i18n/en';

import type { Category, DiscoverData, DiscoverEvent, LocalizedText } from '../data/types';

import type { Occurrence } from './time';

/** Picks the text for the current language. */
export function pick(text: LocalizedText, language: Language): string {
  return text[language] || text.sr || text.en;
}

/** "17:00" in the phone's time zone. */
export function clockTime(time: number): string {
  const date = new Date(time);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** "sub 29. nov" / "Sat 29 Nov". */
export function shortDate(time: number, t: Dictionary, language: Language): string {
  const date = new Date(time);
  const day = t.discover.weekdays[date.getDay()];
  const month = t.discover.months[date.getMonth()];
  return language === 'sr' ? `${day} ${date.getDate()}. ${month}` : `${day} ${date.getDate()} ${month}`;
}

/** "sub 29. nov · 17:00–19:00" (+ "· Every week"). */
export function eventWhen(event: DiscoverEvent, occurrence: Occurrence, t: Dictionary, language: Language): string {
  const time = occurrence.end > occurrence.start ? `${clockTime(occurrence.start)}–${clockTime(occurrence.end)}` : clockTime(occurrence.start);
  const repeat = event.repeat === 'weekly' ? ` · ${t.discover.repeatWeekly}` : event.repeat === 'monthly' ? ` · ${t.discover.repeatMonthly}` : '';
  return `${shortDate(occurrence.start, t, language)} · ${time}${repeat}`;
}

/** A category by id. */
export function findCategory(data: DiscoverData, id: string | null): Category | undefined {
  return id ? data.categories.find((category) => category.id === id) : undefined;
}

/** "Kultura · Atelje" (main · sub). */
export function categoryLine(data: DiscoverData, categoryId: string, subcategoryId: string | null, language: Language): string {
  const names = [findCategory(data, categoryId), findCategory(data, subcategoryId)].filter(Boolean).map((category) => pick((category as Category).name, language));
  return names.join(' · ');
}

/** Icon and color of a main category (for tiles and map markers). */
export function categoryLook(data: DiscoverData, categoryId: string): { icon: IconName; color: string } {
  const category = findCategory(data, categoryId);
  return { icon: (category?.icon ?? 'location-outline') as IconName, color: category?.color ?? '#3370EA' };
}

/** "#umetnost" names for tag ids (unknown ids are skipped). */
export function tagNames(data: DiscoverData, tagIds: string[], language: Language): string[] {
  return tagIds.map((id) => data.tags.find((tag) => tag.id === id)).filter(Boolean).map((tag) => `#${pick(tag!.name, language)}`);
}
