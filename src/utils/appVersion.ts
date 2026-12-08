import Constants from 'expo-constants';

export function getAppVersionInfo(): { versionName: string; buildNumber: string } {
  const versionName =
    Constants.nativeAppVersion ||
    Constants.expoConfig?.version ||
    '1.0.0';

  const buildNumber =
    Constants.nativeBuildVersion ||
    String(
      Constants.expoConfig?.android?.versionCode ??
        Constants.expoConfig?.ios?.buildNumber ??
        '1'
    );

  return { versionName, buildNumber };
}
