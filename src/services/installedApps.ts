import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

export interface InstalledDeviceApp {
  name: string;
  packageName: string;
}

interface InstalledAppsNativeModule {
  getInstalledApps(): Promise<InstalledDeviceApp[]>;
}

export async function getInstalledDeviceApps(): Promise<InstalledDeviceApp[]> {
  if (Platform.OS !== 'android') {
    throw new Error('Installed app selection is currently available on Android only.');
  }
  const nativeModule = requireOptionalNativeModule<InstalledAppsNativeModule>('InstalledApps');
  if (!nativeModule) {
    throw new Error('This build does not include the app picker. Install the Nirvana development build to use it.');
  }
  return nativeModule.getInstalledApps();
}
