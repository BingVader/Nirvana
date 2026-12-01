package com.nirvana.installedapps

import android.content.Intent
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

class InstalledAppsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("InstalledApps")

    AsyncFunction("getInstalledApps") {
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, String>>()
      val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
      context.packageManager.queryIntentActivities(intent, 0)
        .mapNotNull { resolveInfo ->
          val activity = resolveInfo.activityInfo ?: return@mapNotNull null
          val packageName = activity.packageName
          val label = resolveInfo.loadLabel(context.packageManager)?.toString()?.trim().orEmpty()
          if (label.isBlank() || packageName == context.packageName) return@mapNotNull null
          mapOf("name" to label, "packageName" to packageName)
        }
        .distinctBy { it["packageName"] }
        .sortedBy { it["name"]?.lowercase() }
    }
  }
}
