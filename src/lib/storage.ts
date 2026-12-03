/**
 * localStorage that never throws: private browsing, a full quota or blocked site data fall back
 * to memory for the rest of the visit.
 */
const memory = new Map<string, string>();
let useMemory: boolean | undefined;

function available(): boolean {
  if (useMemory === undefined) {
    try {
      localStorage.setItem("__lawani_storage_test__", "test");
      localStorage.removeItem("__lawani_storage_test__");
      useMemory = false;
    } catch {
      useMemory = true;
    }
  }
  return !useMemory;
}

export const storage = {
  getItem(key: string): string | null {
    try {
      if (available()) return localStorage.getItem(key);
    } catch {}
    return memory.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    memory.set(key, value);
    try {
      if (available()) localStorage.setItem(key, value);
    } catch {
      useMemory = true;
    }
  },
  removeItem(key: string): void {
    memory.delete(key);
    try {
      if (available()) localStorage.removeItem(key);
    } catch {}
  },
};

/** sessionStorage that never throws. */
export const session = {
  getItem(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      sessionStorage.setItem(key, value);
    } catch {}
  },
  removeItem(key: string): void {
    try {
      sessionStorage.removeItem(key);
    } catch {}
  },
};
