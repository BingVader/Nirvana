const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
} = require('expo/config-plugins');

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

const WIDGET_BG_XML = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#0F172A" />
    <stroke android:width="1dp" android:color="#334155" />
    <corners android:radius="20dp" />
</shape>
`;

const WIDGET_INFO_XML = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:resizeMode="horizontal|vertical"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/nirvana_streak_widget"
    android:widgetCategory="home_screen" />
`;

const WIDGET_LAYOUT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/nirvana_widget_bg"
    android:orientation="vertical"
    android:padding="14dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingBottom="8dp">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="NIRVANA"
            android:textColor="#34D399"
            android:textSize="11sp"
            android:textStyle="bold"
            android:letterSpacing="0.08" />

        <TextView
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:paddingStart="6dp"
            android:text="Streaks"
            android:textColor="#94A3B8"
            android:textSize="11sp" />

        <TextView
            android:id="@+id/widget_today_total"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="0m today"
            android:textColor="#6EE7B7"
            android:textSize="11sp"
            android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout
        android:id="@+id/widget_row_0"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingVertical="3dp"
        android:visibility="gone">
        <TextView android:id="@+id/widget_dot_0" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="●" android:textColor="#34D399" android:textSize="12sp" android:paddingEnd="7dp" />
        <TextView android:id="@+id/widget_name_0" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:textColor="#F8FAFC" android:textSize="13sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
        <TextView android:id="@+id/widget_today_0" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#94A3B8" android:textSize="11sp" android:paddingEnd="8dp" />
        <TextView android:id="@+id/widget_streak_0" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#FBBF24" android:textSize="12sp" android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout
        android:id="@+id/widget_row_1"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingVertical="3dp"
        android:visibility="gone">
        <TextView android:id="@+id/widget_dot_1" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="●" android:textColor="#FBBF24" android:textSize="12sp" android:paddingEnd="7dp" />
        <TextView android:id="@+id/widget_name_1" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:textColor="#F8FAFC" android:textSize="13sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
        <TextView android:id="@+id/widget_today_1" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#94A3B8" android:textSize="11sp" android:paddingEnd="8dp" />
        <TextView android:id="@+id/widget_streak_1" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#FBBF24" android:textSize="12sp" android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout
        android:id="@+id/widget_row_2"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingVertical="3dp"
        android:visibility="gone">
        <TextView android:id="@+id/widget_dot_2" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="●" android:textColor="#38BDF8" android:textSize="12sp" android:paddingEnd="7dp" />
        <TextView android:id="@+id/widget_name_2" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:textColor="#F8FAFC" android:textSize="13sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
        <TextView android:id="@+id/widget_today_2" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#94A3B8" android:textSize="11sp" android:paddingEnd="8dp" />
        <TextView android:id="@+id/widget_streak_2" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#FBBF24" android:textSize="12sp" android:textStyle="bold" />
    </LinearLayout>

    <LinearLayout
        android:id="@+id/widget_row_3"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingVertical="3dp"
        android:visibility="gone">
        <TextView android:id="@+id/widget_dot_3" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="●" android:textColor="#A78BFA" android:textSize="12sp" android:paddingEnd="7dp" />
        <TextView android:id="@+id/widget_name_3" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:textColor="#F8FAFC" android:textSize="13sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
        <TextView android:id="@+id/widget_today_3" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#94A3B8" android:textSize="11sp" android:paddingEnd="8dp" />
        <TextView android:id="@+id/widget_streak_3" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#FBBF24" android:textSize="12sp" android:textStyle="bold" />
    </LinearLayout>

    <TextView
        android:id="@+id/widget_empty_hint"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:paddingTop="6dp"
        android:text="Open Nirvana to sync your hobby streaks"
        android:textColor="#64748B"
        android:textSize="12sp"
        android:visibility="visible" />
</LinearLayout>
`;

function getWidgetProviderKt(pkg) {
  return `package ${pkg}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject

class NirvanaStreakWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId)
        }
    }

    companion object {
        private const val PREFS_NAME = "nirvana_widget_prefs"
        private const val KEY_PAYLOAD = "widget_payload"

        fun savePayload(context: Context, payloadJson: String) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit().putString(KEY_PAYLOAD, payloadJson).apply()
            updateAllWidgets(context)
        }

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, NirvanaStreakWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (id in ids) {
                updateWidget(context, manager, id)
            }
        }

        private fun updateWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.nirvana_streak_widget)

            val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
            if (launchIntent != null) {
                val pendingIntent = PendingIntent.getActivity(
                    context,
                    0,
                    launchIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)
            }

            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val raw = prefs.getString(KEY_PAYLOAD, null)

            val rowIds = intArrayOf(R.id.widget_row_0, R.id.widget_row_1, R.id.widget_row_2, R.id.widget_row_3)
            val dotIds = intArrayOf(R.id.widget_dot_0, R.id.widget_dot_1, R.id.widget_dot_2, R.id.widget_dot_3)
            val nameIds = intArrayOf(R.id.widget_name_0, R.id.widget_name_1, R.id.widget_name_2, R.id.widget_name_3)
            val todayIds = intArrayOf(R.id.widget_today_0, R.id.widget_today_1, R.id.widget_today_2, R.id.widget_today_3)
            val streakIds = intArrayOf(R.id.widget_streak_0, R.id.widget_streak_1, R.id.widget_streak_2, R.id.widget_streak_3)

            for (rowId in rowIds) {
                views.setViewVisibility(rowId, View.GONE)
            }

            if (raw.isNullOrBlank()) {
                views.setViewVisibility(R.id.widget_empty_hint, View.VISIBLE)
                views.setTextViewText(R.id.widget_today_total, "0m today")
            } else {
                try {
                    val json = JSONObject(raw)
                    val totalToday = json.optInt("todayCreationMins", 0)
                    views.setTextViewText(R.id.widget_today_total, "\${totalToday}m today")

                    val hobbies = json.optJSONArray("hobbies")
                    val count = minOf(hobbies?.length() ?: 0, 4)

                    if (count == 0) {
                        views.setViewVisibility(R.id.widget_empty_hint, View.VISIBLE)
                    } else {
                        views.setViewVisibility(R.id.widget_empty_hint, View.GONE)
                        for (i in 0 until count) {
                            val item = hobbies!!.getJSONObject(i)
                            val name = item.optString("name", "Hobby")
                            val colorHex = item.optString("colorHex", "#34D399")
                            val streak = item.optInt("streak", 0)
                            val todayMins = item.optInt("todayMins", 0)

                            views.setViewVisibility(rowIds[i], View.VISIBLE)
                            views.setTextViewText(nameIds[i], name)
                            views.setTextViewText(
                                todayIds[i],
                                if (todayMins > 0) "\${todayMins}m" else "empty"
                            )
                            views.setTextColor(
                                todayIds[i],
                                Color.parseColor(if (todayMins > 0) "#6EE7B7" else "#94A3B8")
                            )
                            views.setTextViewText(streakIds[i], "🔥 \${streak}d")
                            try {
                                views.setTextColor(dotIds[i], Color.parseColor(colorHex))
                            } catch (_: Exception) {
                                views.setTextColor(dotIds[i], Color.parseColor("#34D399"))
                            }
                        }
                    }
                } catch (_: Exception) {
                    views.setViewVisibility(R.id.widget_empty_hint, View.VISIBLE)
                }
            }

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
`;
}

const withNirvanaWidget = (config) => {
  const androidPackage = config.android?.package || 'com.nirvana.app';

  config = withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (application) {
      application.receiver = application.receiver || [];
      const exists = application.receiver.some(
        (r) => r.$?.['android:name'] === '.NirvanaStreakWidgetProvider'
      );
      if (!exists) {
        application.receiver.push({
          $: {
            'android:name': '.NirvanaStreakWidgetProvider',
            'android:label': 'Nirvana Hobby Streaks',
            'android:exported': 'true',
          },
          'intent-filter': [
            {
              action: [
                { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
              ],
            },
          ],
          'meta-data': [
            {
              $: {
                'android:name': 'android.appwidget.provider',
                'android:resource': '@xml/nirvana_streak_widget_info',
              },
            },
          ],
        });
      }
    }
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const projectRoot = cfg.modRequest.platformProjectRoot;
      const pkgPath = androidPackage.replace(/\./g, path.sep);
      const javaDir = path.join(projectRoot, 'app', 'src', 'main', 'java', pkgPath);
      const xmlDir = path.join(projectRoot, 'app', 'src', 'main', 'res', 'xml');
      const layoutDir = path.join(projectRoot, 'app', 'src', 'main', 'res', 'layout');
      const drawableDir = path.join(projectRoot, 'app', 'src', 'main', 'res', 'drawable');

      ensureDir(javaDir);
      ensureDir(xmlDir);
      ensureDir(layoutDir);
      ensureDir(drawableDir);

      fs.writeFileSync(path.join(drawableDir, 'nirvana_widget_bg.xml'), WIDGET_BG_XML, 'utf8');
      fs.writeFileSync(path.join(xmlDir, 'nirvana_streak_widget_info.xml'), WIDGET_INFO_XML, 'utf8');
      fs.writeFileSync(path.join(layoutDir, 'nirvana_streak_widget.xml'), WIDGET_LAYOUT_XML, 'utf8');
      fs.writeFileSync(
        path.join(javaDir, 'NirvanaStreakWidgetProvider.kt'),
        getWidgetProviderKt(androidPackage),
        'utf8'
      );

      return cfg;
    },
  ]);

  return config;
};

module.exports = withNirvanaWidget;
