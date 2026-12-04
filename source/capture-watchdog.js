// Neodvisni nadzor: celotni zajem je potreben šele po 12 urah.
// Če ni verodostojnega datuma, nadzor ne sme sprožiti zajema.
export function isWatchdogCaptureDue(snapshot, now = Date.now(), intervalMs = 12 * 3600000) {
  if (!snapshot || typeof snapshot !== 'object' ||
      !Number.isFinite(now) || !Number.isFinite(intervalMs) || intervalMs < 3600000)
    throw Error('Nadzor zajema: neveljavni podatki');
  const stamp = snapshot.lastFullCheckedAt ||
    (snapshot.captureMode === 'full' ? snapshot.checkedAt : '');
  const when = Date.parse(stamp || '');
  if (!Number.isFinite(when) || when > now)
    throw Error('Nadzor zajema: zadnji celotni zajem nima veljavnega datuma');
  return now - when >= intervalMs;
}
