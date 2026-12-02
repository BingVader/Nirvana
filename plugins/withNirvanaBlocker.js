const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require('expo/config-plugins');

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function getBlockerStoreKt(pkg) {
  return `package ${pkg}

import android.content.Context
import org.json.JSONObject

object NirvanaBlockerStore {
    private const val PREFS_NAME = "nirvana_blocker_prefs"
    private const val KEY_GUARDED_PACKAGES = "guarded_packages"
    private const val KEY_PACKAGE_SCOPES = "package_scopes"
    private const val KEY_ALLOWANCES = "active_allowances"
    private const val KEY_PENDING_TYPE = "pending_type"
    private const val KEY_PENDING_PKG = "pending_pkg"
    private const val KEY_LAST_INTERCEPT_PKG = "last_intercept_pkg"
    private const val KEY_LAST_INTERCEPT_AT = "last_intercept_at"

    private val DEFAULT_PACKAGES = setOf(
        "com.instagram.android",
        "com.google.android.youtube",
        "com.zhiliaoapp.musically",
        "com.reddit.frontpage"
    )

    fun getGuardedPackages(context: Context): Set<String> {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (!prefs.contains(KEY_GUARDED_PACKAGES)) {
            return DEFAULT_PACKAGES
        }
        return prefs.getStringSet(KEY_GUARDED_PACKAGES, emptySet()) ?: emptySet()
    }

    fun setGuardedPackages(context: Context, packages: Set<String>) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putStringSet(KEY_GUARDED_PACKAGES, packages).apply()
    }

    fun setPackageScopes(context: Context, scopesJson: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_PACKAGE_SCOPES, scopesJson).apply()
    }

    fun setMiniSessionExpiry(context: Context, packageName: String, expiryMs: Long) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_ALLOWANCES, "{}") ?: "{}"
        val json = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
        json.put(packageName, expiryMs)
        prefs.edit().putString(KEY_ALLOWANCES, json.toString()).apply()
    }

    fun clearMiniSession(context: Context, packageName: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_ALLOWANCES, "{}") ?: "{}"
        val json = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
        json.remove(packageName)
        prefs.edit().putString(KEY_ALLOWANCES, json.toString()).apply()
    }

    fun isMiniSessionActive(context: Context, packageName: String): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_ALLOWANCES, "{}") ?: "{}"
        val json = try { JSONObject(raw) } catch (_: Exception) { return false }
        val expiry = json.optLong(packageName, 0L)
        if (expiry <= 0L) return false
        if (System.currentTimeMillis() < expiry) {
            return true
        }
        json.remove(packageName)
        prefs.edit().putString(KEY_ALLOWANCES, json.toString()).apply()
        return false
    }

    fun setPendingEvent(context: Context, type: String, packageName: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit()
            .putString(KEY_PENDING_TYPE, type)
            .putString(KEY_PENDING_PKG, packageName)
            .apply()
    }

    fun consumePendingEvent(context: Context): Pair<String, String>? {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val type = prefs.getString(KEY_PENDING_TYPE, null) ?: return null
        val pkg = prefs.getString(KEY_PENDING_PKG, null) ?: return null
        prefs.edit()
            .remove(KEY_PENDING_TYPE)
            .remove(KEY_PENDING_PKG)
            .apply()
        return Pair(type, pkg)
    }

    fun shouldThrottleIntercept(context: Context, packageName: String): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val lastPkg = prefs.getString(KEY_LAST_INTERCEPT_PKG, null)
        val lastAt = prefs.getLong(KEY_LAST_INTERCEPT_AT, 0L)
        val now = System.currentTimeMillis()
        if (lastPkg == packageName && (now - lastAt) < 1500L) {
            return true
        }
        prefs.edit()
            .putString(KEY_LAST_INTERCEPT_PKG, packageName)
            .putLong(KEY_LAST_INTERCEPT_AT, now)
            .apply()
        return false
    }
}
`;
}

function getMonitorServiceKt(pkg) {
  return `package ${pkg}

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper

class NirvanaMonitorService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private var lastEventTime = System.currentTimeMillis()

    private val pollRunnable = object : Runnable {
        override fun run() {
            checkForegroundApp()
            handler.postDelayed(this, 600L)
        }
    }

    override fun onCreate() {
        super.onCreate()
        startForegroundNotification()
        handler.post(pollRunnable)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(pollRunnable)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun startForegroundNotification() {
        val channelId = "nirvana_gatekeeper_channel"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Nirvana Gatekeeper",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Monitors only your chosen guarded apps"
                setShowBadge(false)
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(channel)
        }

        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, channelId)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }

        val notification = builder
            .setContentTitle("Nirvana Gatekeeper")
            .setContentText("Guarding your chosen focus apps")
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setOngoing(true)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                1001,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            )
        } else {
            startForeground(1001, notification)
        }
    }

    private fun checkForegroundApp() {
        val usm = getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return
        val now = System.currentTimeMillis()
        val events = usm.queryEvents(lastEventTime - 1000L, now)
        var latestPkg: String? = null
        val event = UsageEvents.Event()

        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val isResume = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                event.eventType == UsageEvents.Event.ACTIVITY_RESUMED
            } else {
                @Suppress("DEPRECATION")
                event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND
            }
            if (isResume && event.timeStamp >= lastEventTime) {
                latestPkg = event.packageName
                lastEventTime = event.timeStamp + 1
            }
        }

        val pkgName = latestPkg ?: return
        if (pkgName == applicationContext.packageName) return

        val guarded = NirvanaBlockerStore.getGuardedPackages(this)
        if (!guarded.contains(pkgName)) return

        if (NirvanaBlockerStore.isMiniSessionActive(this, pkgName)) {
            return
        }

        if (NirvanaBlockerStore.shouldThrottleIntercept(this, pkgName)) {
            return
        }

        NirvanaBlockerStore.setPendingEvent(this, "intercept", pkgName)

        val launchIntent = packageManager.getLaunchIntentForPackage(applicationContext.packageName)
        if (launchIntent != null) {
            launchIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            startActivity(launchIntent)
        }
    }
}
`;
}

function getBlockerModuleKt(pkg) {
  return `package ${pkg}

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray

class NirvanaBlockerModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val handler = Handler(Looper.getMainLooper())
    private var expiryRunnable: Runnable? = null

    override fun getName(): String = "NirvanaBlocker"

    private fun hasUsageStatsPermission(): Boolean {
        val appOps = reactContext.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                reactContext.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                reactContext.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    private fun ensureMonitorRunning() {
        if (!hasUsageStatsPermission()) return
        val intent = Intent(reactContext, NirvanaMonitorService::class.java)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                reactContext.startForegroundService(intent)
            } else {
                reactContext.startService(intent)
            }
        } catch (_: Exception) {
            // Ignore if background start restricted
        }
    }

    @ReactMethod
    fun isAccessibilityEnabled(promise: Promise) {
        val granted = hasUsageStatsPermission()
        if (granted) {
            ensureMonitorRunning()
        }
        promise.resolve(granted)
    }

    @ReactMethod
    fun canDrawOverlays(promise: Promise) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            promise.resolve(Settings.canDrawOverlays(reactContext))
        } else {
            promise.resolve(true)
        }
    }

    @ReactMethod
    fun openAccessibilitySettings() {
        val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactContext.startActivity(intent)
    }

    @ReactMethod
    fun openOverlaySettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + reactContext.packageName)
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
        }
    }

    @ReactMethod
    fun syncGuardedPackages(packages: ReadableArray) {
        val set = mutableSetOf<String>()
        for (i in 0 until packages.size()) {
            val value = packages.getString(i)
            if (!value.isNullOrBlank()) {
                set.add(value)
            }
        }
        NirvanaBlockerStore.setGuardedPackages(reactContext, set)
        ensureMonitorRunning()
    }

    @ReactMethod
    fun syncPackageScopes(scopesJson: String) {
        NirvanaBlockerStore.setPackageScopes(reactContext, scopesJson)
    }

    @ReactMethod
    fun startMiniSession(packageName: String, durationSeconds: Int) {
        val expiry = System.currentTimeMillis() + (durationSeconds.toLong() * 1000L)
        NirvanaBlockerStore.setMiniSessionExpiry(reactContext, packageName, expiry)

        expiryRunnable?.let { handler.removeCallbacks(it) }
        val runnable = Runnable {
            NirvanaBlockerStore.clearMiniSession(reactContext, packageName)
            NirvanaBlockerStore.setPendingEvent(reactContext, "expired", packageName)
            val launchIntent = reactContext.packageManager.getLaunchIntentForPackage(reactContext.packageName)
            if (launchIntent != null) {
                launchIntent.addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
                )
                reactContext.startActivity(launchIntent)
            }
        }
        expiryRunnable = runnable
        handler.postDelayed(runnable, durationSeconds.toLong() * 1000L)
    }

    @ReactMethod
    fun clearMiniSession(packageName: String) {
        expiryRunnable?.let { handler.removeCallbacks(it) }
        NirvanaBlockerStore.clearMiniSession(reactContext, packageName)
    }

    @ReactMethod
    fun goHome() {
        val home = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactContext.startActivity(home)
    }

    @ReactMethod
    fun openApp(packageName: String, promise: Promise) {
        try {
            val intent = reactContext.packageManager.getLaunchIntentForPackage(packageName)
            if (intent != null) {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactContext.startActivity(intent)
                promise.resolve(true)
            } else {
                promise.resolve(false)
            }
        } catch (_: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun consumePendingEvent(promise: Promise) {
        val event = NirvanaBlockerStore.consumePendingEvent(reactContext)
        if (event == null) {
            promise.resolve(null)
            return
        }
        val map = Arguments.createMap().apply {
            putString("type", event.first)
            putString("packageName", event.second)
        }
        promise.resolve(map)
    }

    @ReactMethod
    fun updateStreakWidget(payloadJson: String) {
        try {
            NirvanaStreakWidgetProvider.savePayload(reactContext, payloadJson)
        } catch (_: Exception) {
            // Widget provider may not be present if widget plugin is disabled
        }
    }
}
`;
}

function getBlockerPackageKt(pkg) {
  return `package ${pkg}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class NirvanaBlockerPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        return listOf(NirvanaBlockerModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return emptyList()
    }
}
`;
}

const withNirvanaBlocker = (config) => {
  const androidPackage = config.android?.package || 'com.nirvana.app';

  // 1. Add UsageStats, Overlay, ForegroundService permissions & NirvanaMonitorService (no AccessibilityService!)
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$['xmlns:tools'] = manifest.$['xmlns:tools'] || 'http://schemas.android.com/tools';

    manifest['uses-permission'] = manifest['uses-permission'] || [];
    const neededPerms = [
      { name: 'android.permission.SYSTEM_ALERT_WINDOW' },
      { name: 'android.permission.FOREGROUND_SERVICE' },
      { name: 'android.permission.FOREGROUND_SERVICE_SPECIAL_USE' },
      { name: 'android.permission.PACKAGE_USAGE_STATS', toolsIgnore: 'ProtectedPermissions' },
    ];
    for (const perm of neededPerms) {
      const exists = manifest['uses-permission'].some(
        (p) => p.$?.['android:name'] === perm.name
      );
      if (!exists) {
        const entry = { $: { 'android:name': perm.name } };
        if (perm.toolsIgnore) {
          entry.$['tools:ignore'] = perm.toolsIgnore;
        }
        manifest['uses-permission'].push(entry);
      }
    }

    manifest.queries = manifest.queries || [];
    const guardedPkgs = [
      'com.instagram.android',
      'com.google.android.youtube',
      'com.zhiliaoapp.musically',
      'com.ss.android.ugc.trill',
      'com.reddit.frontpage',
      'com.twitter.android',
    ];
    manifest.queries.push({
      package: guardedPkgs.map((p) => ({ $: { 'android:name': p } })),
    });

    const application = manifest.application?.[0];
    if (application) {
      application.service = application.service || [];
      const hasService = application.service.some(
        (s) => s.$?.['android:name'] === '.NirvanaMonitorService'
      );
      if (!hasService) {
        application.service.push({
          $: {
            'android:name': '.NirvanaMonitorService',
            'android:enabled': 'true',
            'android:exported': 'false',
            'android:foregroundServiceType': 'specialUse',
          },
          property: [
            {
              $: {
                'android:name': 'android.app.PROPERTY_SPECIAL_APP_USE_SUBTYPE',
                'android:value': 'Monitors only user-selected guarded apps for mindful limits.',
              },
            },
          ],
        });
      }
    }

    return cfg;
  });

  // 2. Register NirvanaBlockerPackage in MainApplication.kt
  config = withMainApplication(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('NirvanaBlockerPackage')) {
      contents = contents.replace(
        'PackageList(this).packages.apply {',
        'PackageList(this).packages.apply {\n              add(NirvanaBlockerPackage())'
      );
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

  // 3. Write Kotlin files
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const projectRoot = cfg.modRequest.platformProjectRoot;
      const pkgPath = androidPackage.replace(/\./g, path.sep);
      const javaDir = path.join(projectRoot, 'app', 'src', 'main', 'java', pkgPath);

      ensureDir(javaDir);

      fs.writeFileSync(
        path.join(javaDir, 'NirvanaBlockerStore.kt'),
        getBlockerStoreKt(androidPackage),
        'utf8'
      );
      fs.writeFileSync(
        path.join(javaDir, 'NirvanaMonitorService.kt'),
        getMonitorServiceKt(androidPackage),
        'utf8'
      );
      fs.writeFileSync(
        path.join(javaDir, 'NirvanaBlockerModule.kt'),
        getBlockerModuleKt(androidPackage),
        'utf8'
      );
      fs.writeFileSync(
        path.join(javaDir, 'NirvanaBlockerPackage.kt'),
        getBlockerPackageKt(androidPackage),
        'utf8'
      );

      return cfg;
    },
  ]);

  return config;
};

module.exports = withNirvanaBlocker;
