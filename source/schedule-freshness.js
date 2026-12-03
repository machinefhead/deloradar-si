// Neodvisno od UI in portala; uporablja izključno čas dejanskega celotnega zajema.
export function shouldSkipScheduledCapture(snapshot, now = Date.now(), minIntervalMs = 9 * 3600000) {
  if (!snapshot || typeof snapshot !== 'object' ||
      !Number.isFinite(now) || !Number.isFinite(minIntervalMs) || minIntervalMs < 3600000) return false;
  const fullAt = snapshot.lastFullCheckedAt ||
    (snapshot.captureMode === 'full' ? snapshot.checkedAt : '');
  const time = Date.parse(fullAt || '');
  return Number.isFinite(time) && time <= now && now - time < minIntervalMs;
}
