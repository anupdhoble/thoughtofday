/** localStorage that degrades to "nothing saved" when storage is blocked or full. */
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`dt.${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(`dt.${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function drop(key: string): void {
  try {
    localStorage.removeItem(`dt.${key}`);
  } catch {
    /* storage blocked: nothing to remove */
  }
}
