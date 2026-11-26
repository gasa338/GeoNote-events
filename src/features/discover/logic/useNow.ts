/**
 * @module features/discover/logic/useNow
 * @category Feature: Discover
 */
import { useEffect, useState } from 'react';

/** The current time, updated every minute (so "Now", "Today" and "Open" stay right). */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
