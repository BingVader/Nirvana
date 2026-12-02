import { NativeModules, Platform } from 'react-native';

export interface NativePendingEvent {
  type: 'intercept' | 'expired';
  packageName: string;
}

interface NirvanaBlockerNative {
  isAccessibilityEnabled(): Promise<boolean>;
  canDrawOverlays(): Promise<boolean>;
  openAccessibilitySettings(): void;
  openOverlaySettings(): void;
  syncGuardedPackages(packages: string[]): void;
  syncPackageScopes(scopesJson: string): void;
  startMiniSession(packageName: string, durationSeconds: number): void;
  clearMiniSession(packageName: string): void;
  goHome(): void;
  openApp(packageName: string): Promise<boolean>;
  consumePendingEvent(): Promise<NativePendingEvent | null>;
  updateStreakWidget?(payloadJson: string): void;
}

const NativeBlocker: NirvanaBlockerNative | undefined =
  Platform.OS === 'android' ? NativeModules.NirvanaBlocker : undefined;

export const APP_PACKAGE_MAP: Record<string, string> = {
  instagram: 'com.instagram.android',
  youtube: 'com.google.android.youtube',
  tiktok: 'com.zhiliaoapp.musically',
  reddit: 'com.reddit.frontpage',
  x: 'com.twitter.android',
};

export function findAppIdByPackage(pkg: string): string | undefined {
  return Object.entries(APP_PACKAGE_MAP).find(([, p]) => p === pkg)?.[0];
}

export const nativeBlocker = {
  isSupported(): boolean {
    return Boolean(NativeBlocker);
  },

  async getPermissionStatus(): Promise<{
    supported: boolean;
    accessibilityEnabled: boolean;
    overlayEnabled: boolean;
  }> {
    if (!NativeBlocker) {
      return { supported: false, accessibilityEnabled: false, overlayEnabled: false };
    }
    const [accessibilityEnabled, overlayEnabled] = await Promise.all([
      NativeBlocker.isAccessibilityEnabled(),
      NativeBlocker.canDrawOverlays(),
    ]);
    return { supported: true, accessibilityEnabled, overlayEnabled };
  },

  openAccessibilitySettings(): void {
    NativeBlocker?.openAccessibilitySettings();
  },

  openOverlaySettings(): void {
    NativeBlocker?.openOverlaySettings();
  },

  syncGuardedPackages(packages: string[]): void {
    NativeBlocker?.syncGuardedPackages(packages);
  },

  syncPackageScopes(scopes: Record<string, 'whole_app' | 'short_form_only'>): void {
    NativeBlocker?.syncPackageScopes(JSON.stringify(scopes));
  },

  startMiniSession(packageName: string, durationSeconds: number): void {
    NativeBlocker?.startMiniSession(packageName, durationSeconds);
  },

  clearMiniSession(packageName: string): void {
    NativeBlocker?.clearMiniSession(packageName);
  },

  goHome(): void {
    NativeBlocker?.goHome();
  },

  async openApp(packageName: string): Promise<boolean> {
    if (!NativeBlocker) return false;
    return NativeBlocker.openApp(packageName);
  },

  async consumePendingEvent(): Promise<NativePendingEvent | null> {
    if (!NativeBlocker) return null;
    return NativeBlocker.consumePendingEvent();
  },

  updateStreakWidget(payload: {
    todayCreationMins: number;
    hobbies: { name: string; colorHex: string; streak: number; todayMins: number }[];
  }): void {
    NativeBlocker?.updateStreakWidget?.(JSON.stringify(payload));
  },
};
