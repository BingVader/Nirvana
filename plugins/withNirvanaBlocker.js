const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
  withStringsXml,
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
        // Expired: clean up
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

function getAccessibilityServiceKt(pkg) {
  return `package ${pkg}

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

class NirvanaAccessibilityService : AccessibilityService() {

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            return
        }

        val pkgName = event.packageName?.toString() ?: return
        if (pkgName == applicationContext.packageName) return
        if (pkgName == "com.android.systemui" || pkgName == "android") return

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
                Intent.FLAG_ACTIVITY_SINGLE_TOP or
                Intent.FLAG_ACTIVITY_CLEAR_TOP
            )
            startActivity(launchIntent)
        }
    }

    override fun onInterrupt() {
        // No-op
    }
}
`;
}

function getBlockerModuleKt(pkg) {
  return `package ${pkg}

import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.TextUtils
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

    @ReactMethod
    fun isAccessibilityEnabled(promise: Promise) {
        try {
            val expected = ComponentName(reactContext, NirvanaAccessibilityService::class.java)
            val enabledServices = Settings.Secure.getString(
                reactContext.contentResolver,
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            ) ?: ""
            val splitter = TextUtils.SimpleStringSplitter(':')
            splitter.setString(enabledServices)
            var found = false
            while (splitter.hasNext()) {
                val comp = ComponentName.unflattenFromString(splitter.next())
                if (comp != null && comp == expected) {
                    found = true
                    break
                }
            }
            promise.resolve(found)
        } catch (e: Exception) {
            promise.resolve(false)
        }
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
        val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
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
                    Intent.FLAG_ACTIVITY_SINGLE_TOP or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP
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

const ACCESSIBILITY_XML = `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagDefault"
    android:canRetrieveWindowContent="false"
    android:description="@string/nirvana_accessibility_description"
    android:notificationTimeout="100" />
`;

const withNirvanaBlocker = (config) => {
  const androidPackage = config.android?.package || 'com.nirvana.app';

  // 1. Add permissions, queries, and AccessibilityService to AndroidManifest.xml
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;

    manifest['uses-permission'] = manifest['uses-permission'] || [];
    const neededPerms = [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.FOREGROUND_SERVICE',
    ];
    for (const perm of neededPerms) {
      const exists = manifest['uses-permission'].some(
        (p) => p.$?.['android:name'] === perm
      );
      if (!exists) {
        manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }

    // Allow querying guarded app packages on Android 11+
    manifest.queries = manifest.queries || [];
    const guardedPkgs = [
      'com.instagram.android',
      'com.google.android.youtube',
      'com.zhiliaoapp.musically',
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
        (s) => s.$?.['android:name'] === '.NirvanaAccessibilityService'
      );
      if (!hasService) {
        application.service.push({
          $: {
            'android:name': '.NirvanaAccessibilityService',
            'android:label': 'Nirvana Gatekeeper',
            'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
            'android:exported': 'true',
          },
          'intent-filter': [
            {
              action: [
                { $: { 'android:name': 'android.accessibilityservice.AccessibilityService' } },
              ],
            },
          ],
          'meta-data': [
            {
              $: {
                'android:name': 'android.accessibilityservice',
                'android:resource': '@xml/nirvana_accessibility_config',
              },
            },
          ],
        });
      }
    }

    return cfg;
  });

  // 2. Add Accessibility description string
  config = withStringsXml(config, (cfg) => {
    cfg.modResults.resources.string = cfg.modResults.resources.string || [];
    const exists = cfg.modResults.resources.string.some(
      (s) => s.$?.name === 'nirvana_accessibility_description'
    );
    if (!exists) {
      cfg.modResults.resources.string.push({
        $: { name: 'nirvana_accessibility_description' },
        _: 'Detects when guarded apps open so Nirvana can show your mindful breath pause or lockout screen.',
      });
    }
    return cfg;
  });

  // 3. Register NirvanaBlockerPackage in MainApplication.kt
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

  // 4. Write Kotlin files and accessibility XML
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const projectRoot = cfg.modRequest.platformProjectRoot;
      const pkgPath = androidPackage.replace(/\./g, path.sep);
      const javaDir = path.join(projectRoot, 'app', 'src', 'main', 'java', pkgPath);
      const xmlDir = path.join(projectRoot, 'app', 'src', 'main', 'res', 'xml');

      ensureDir(javaDir);
      ensureDir(xmlDir);

      fs.writeFileSync(
        path.join(xmlDir, 'nirvana_accessibility_config.xml'),
        ACCESSIBILITY_XML,
        'utf8'
      );
      fs.writeFileSync(
        path.join(javaDir, 'NirvanaBlockerStore.kt'),
        getBlockerStoreKt(androidPackage),
        'utf8'
      );
      fs.writeFileSync(
        path.join(javaDir, 'NirvanaAccessibilityService.kt'),
        getAccessibilityServiceKt(androidPackage),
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
