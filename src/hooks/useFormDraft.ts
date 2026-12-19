import { useState, useEffect, useCallback } from 'react';

/**
 * Persists form state in localStorage so accidental reloads or network drops
 * do not wipe user-entered form data. Call clearDraft() after successful submit.
 */
export function useFormDraft<T>(
  storageKey: string,
  initialValue: T,
  sanitizeBeforeSave?: (val: T) => Partial<T>
): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  const [state, setState] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof initialValue === 'object' && initialValue !== null && !Array.isArray(initialValue)) {
          return { ...initialValue, ...parsed };
        }
        return parsed;
      }
    } catch {
      // Ignore corrupt storage
    }
    return initialValue;
  });

  useEffect(() => {
    try {
      const payload = sanitizeBeforeSave ? sanitizeBeforeSave(state) : state;
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, state]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
  }, [storageKey]);

  return [state, setState, clearDraft];
}
