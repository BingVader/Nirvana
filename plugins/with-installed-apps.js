const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withInstalledApps(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    manifest.queries = manifest.queries || [{}];
    const queries = manifest.queries[0];
    queries.intent = queries.intent || [];
    const alreadyAdded = queries.intent.some((entry) =>
      entry.action?.some((action) => action.$?.['android:name'] === 'android.intent.action.MAIN') &&
      entry.category?.some((category) => category.$?.['android:name'] === 'android.intent.category.LAUNCHER')
    );
    if (!alreadyAdded) {
      queries.intent.push({
        action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
        category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
      });
    }
    return mod;
  });
};
