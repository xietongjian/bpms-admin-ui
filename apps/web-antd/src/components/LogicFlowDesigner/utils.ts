const STORAGE_PREFIX = 'lf-designer:';

export function getLfLocalStorage(key: string, defaultValue?: any) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (raw === null || raw === undefined || raw === '') {
      return defaultValue;
    }
    try {
      return JSON.parse(raw);
    } catch (e) {
      return raw;
    }
  } catch (e) {
    return defaultValue;
  }
}

export function setLfLocalStorage(key: string, value: any) {
  try {
    if (value === undefined || value === null) {
      localStorage.removeItem(STORAGE_PREFIX + key);
    } else {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    }
  } catch (e) {
    // ignore storage errors
  }
}
