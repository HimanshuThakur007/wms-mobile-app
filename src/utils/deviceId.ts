import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { SafeStorage } from './storage';

const DEVICE_ID_STORAGE_KEY = '@wms_device_id';

let cachedDeviceId: string | null = null;
let pendingPromise: Promise<string> | null = null;

function generateUuidV4(): string {
  // RFC4122-compliant v4 UUID using Math.random fallback (safe across RN Hermes & Web)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function tryGetNativeDeviceId(): Promise<string | null> {
  try {
    // Use expo-application if available in the native binary
    const Application = require('expo-application');
    if (Platform.OS === 'android' && typeof Application.getAndroidId === 'function') {
      const androidId = Application.getAndroidId();
      if (androidId) return `android-${String(androidId).trim()}`;
    }
    if (Platform.OS === 'ios' && typeof Application.getIosIdForVendorAsync === 'function') {
      const iosId = await Application.getIosIdForVendorAsync();
      if (iosId) return `ios-${String(iosId).trim()}`;
    }
  } catch {
    // expo-application not installed or unavailable; fall through
  }

  // Fallback to expo-constants installationId if available (Expo Go / older builds)
  const installationId = (Constants as any)?.installationId;
  if (installationId && typeof installationId === 'string') {
    return `${Platform.OS}-${installationId.trim()}`;
  }

  return null;
}

/**
 * Returns a persistent unique Device ID for this device/installation.
 * Reads from SafeStorage first, then native device ID (if available),
 * or generates and persists a UUID so it stays consistent across app opens/updates.
 */
export async function getDeviceId(): Promise<string> {
  if (cachedDeviceId) {
    return cachedDeviceId;
  }

  if (pendingPromise) {
    return pendingPromise;
  }

  pendingPromise = (async () => {
    try {
      const stored = await SafeStorage.getItem(DEVICE_ID_STORAGE_KEY);
      if (stored && stored.trim()) {
        cachedDeviceId = stored.trim();
        return cachedDeviceId;
      }

      const nativeId = await tryGetNativeDeviceId();
      const newDeviceId = nativeId || `${Platform.OS}-${generateUuidV4()}`;

      await SafeStorage.setItem(DEVICE_ID_STORAGE_KEY, newDeviceId);
      cachedDeviceId = newDeviceId;
      return newDeviceId;
    } finally {
      pendingPromise = null;
    }
  })();

  return pendingPromise;
}

/**
 * Synchronous getter for the cached device ID (returns null if getDeviceId() hasn't resolved yet).
 */
export function getCachedDeviceId(): string | null {
  return cachedDeviceId;
}
