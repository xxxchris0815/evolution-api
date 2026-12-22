/**
 * Evolution historically stored group-update subscriptions as `GROUP_UPDATE`,
 * while Baileys emits `groups.update`, which normalizes to `GROUPS_UPDATE`.
 * Accept both names so existing webhook configs keep receiving the event.
 */
export const GROUP_UPDATE_ALIASES = ['GROUP_UPDATE', 'GROUPS_UPDATE'] as const;

export function eventListIncludes(events: unknown, emitted: string): boolean {
  if (!Array.isArray(events)) return false;
  if (events.includes(emitted)) return true;

  if (emitted === 'GROUPS_UPDATE' || emitted === 'GROUP_UPDATE') {
    return events.includes('GROUP_UPDATE') || events.includes('GROUPS_UPDATE');
  }

  return false;
}

export function globalEventEnabled(events: Record<string, boolean> | undefined, emitted: string): boolean {
  if (!events) return false;
  if (events[emitted]) return true;

  if (emitted === 'GROUPS_UPDATE' || emitted === 'GROUP_UPDATE') {
    return Boolean(events.GROUP_UPDATE || events.GROUPS_UPDATE);
  }

  return false;
}

export function normalizeEventNames(events: string[]): string[] {
  return [...new Set(events.map((event) => (event === 'GROUP_UPDATE' ? 'GROUPS_UPDATE' : event)))];
}
