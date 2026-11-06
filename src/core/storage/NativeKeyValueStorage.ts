import type { StateStorage } from 'zustand/middleware';
import { SyncBoxNative } from 'syncbox-native';

/**
 * Lightweight persistent storage backed directly by Android's native SharedPreferences
 * via SyncBoxNativeModule — avoids bundling third-party storage native libraries
 * while sharing persistence directly with the Kotlin foreground service.
 */
const memoryFallback = new Map<string, string>();

export const NativeKeyValueStorage: StateStorage = {
  getItem: (name: string): string | null => {
    if (SyncBoxNative.isAvailable) {
      const value = SyncBoxNative.getPersistedItemSync(name);
      if (value !== null) {
        return value;
      }
    }
    return memoryFallback.get(name) ?? null;
  },

  setItem: async (name: string, value: string): Promise<void> => {
    memoryFallback.set(name, value);
    if (SyncBoxNative.isAvailable) {
      await SyncBoxNative.setPersistedItemAsync(name, value);
    }
  },

  removeItem: async (name: string): Promise<void> => {
    memoryFallback.delete(name);
    if (SyncBoxNative.isAvailable) {
      await SyncBoxNative.removePersistedItemAsync(name);
    }
  },
};
