/**
 * **Discover settings** — where the data comes from and a few numbers.
 *
 * @module features/discover/discoverConfig
 * @category Feature: Discover
 */

export const DISCOVER_CONFIG = {
  /**
   * Load the JSON from this address instead of the file in the app, e.g. a
   * raw GitHub/Gist link or, later, the Django API: `https://api…/discover/`.
   * Lets you change the data on a built APK without a new build.
   * If loading fails, the JSON inside the app is used. `null` = always the file.
   */
  remoteUrl: null as string | null,
  /** Show problems found in the JSON at the top of the Discover screen. */
  showDataProblems: true,
  /** Events starting within this many hours are marked "Soon" and shown first ("Don't miss"). */
  soonHours: 72,
  /** How many tags to show before "+ more". */
  visibleTags: 12,
  /** Distance choices in the filters (meters). */
  distanceOptions: [500, 1000, 2000, 5000],
} as const;
