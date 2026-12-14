export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
export function changedFields<T extends object>(previous: T, next: Partial<T>): Partial<T> {
  const patch: Partial<T> = {};
  for (const key in next) {
    if (Object.hasOwn(next, key) && next[key] !== undefined && next[key] !== previous[key])
      patch[key] = next[key];
  }
  return patch;
}
export function isNetworkError(error: unknown) {
  if (!isRecord(error)) return false;
  return /failed to fetch|load failed|networkerror|fetch failed|network request failed|aborterror|timeout|connection reset/i.test(
    String(error.message),
  );
}
