import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AccessMode,
  ActiveMiniSession,
  DailyConsumptionHistory,
  FocusTimerState,
  GatekeeperOverlayState,
  GuardedApp,
  Hobby,
  HobbyIconKey,
  TabId,
} from './src/types';
import { COLORS, getHobbyTheme } from './src/theme';
import { generatePastConsumptionHistory } from './src/data/initialData';
import { calculateStreak, getTodayKey } from './src/utils/dateUtils';
import {
  AuthUser,
  api,
  getStoredToken,
  setStoredToken,
} from './src/services/api';
import {
  APP_PACKAGE_MAP,
  findAppIdByPackage,
  nativeBlocker,
} from './src/services/nativeBlocker';
import { AuthScreen } from './src/components/AuthScreen';
import { DashboardTab } from './src/components/DashboardTab';
import { StudioTab } from './src/components/StudioTab';
import { GuardTab } from './src/components/GuardTab';
import { BalanceTab } from './src/components/BalanceTab';
import { GatekeeperOverlay } from './src/components/GatekeeperOverlay';
import { FocusTimerModal } from './src/components/FocusTimerModal';
import { QuickLogModal } from './src/components/QuickLogModal';
import { AddHobbyModal } from './src/components/AddHobbyModal';
import { ReelsFreeInstagramModal } from './src/components/ReelsFreeInstagramModal';
import { InstalledDeviceApp } from './src/services/installedApps';

const FOCUS_TIMER_STORAGE_KEY = 'nirvana_active_focus_timer';

function computeFocusElapsed(t: FocusTimerState): number {
  if (!t.isRunning || !t.startedAtMs) return t.accumulatedSeconds;
  return t.accumulatedSeconds + Math.max(0, Math.floor((Date.now() - t.startedAtMs) / 1000));
}

const TABS: {
  id: TabId;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'dashboard', label: 'Nirvana', icon: 'home-outline', activeIcon: 'home' },
  { id: 'studio', label: 'Studio', icon: 'compass-outline', activeIcon: 'compass' },
  { id: 'guard', label: 'Guard', icon: 'shield-outline', activeIcon: 'shield' },
  { id: 'balance', label: 'Balance', icon: 'bar-chart-outline', activeIcon: 'bar-chart' },
];

export default function App() {
  // Auth State
  const [booting, setBooting] = useState(true);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);

  // App State
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [hobbies, setHobbies] = useState<Hobby[]>([]);
  const [guardedApps, setGuardedApps] = useState<GuardedApp[]>([]);
  const [pastConsumption, setPastConsumption] = useState<DailyConsumptionHistory[]>(
    generatePastConsumptionHistory
  );

  // Gatekeeper Settings
  const [accessMode, setAccessMode] = useState<AccessMode>('daily_cap');
  const [acquiredBankMins, setAcquiredBankMins] = useState<number>(0);
  const [conversionRatio, setConversionRatio] = useState<number>(2);
  const [breathPauseEnabled, setBreathPauseEnabled] = useState<boolean>(false);
  const [breathDurationSecs, setBreathDurationSecs] = useState<number>(5);

  // Interactive Overlays & Modals
  const [gatekeeperOverlay, setGatekeeperOverlay] = useState<GatekeeperOverlayState>(null);
  const [activeMiniSession, setActiveMiniSession] = useState<ActiveMiniSession | null>(null);
  const [focusTimer, setFocusTimer] = useState<FocusTimerState | null>(null);
  const [quickLogTarget, setQuickLogTarget] = useState<{ hobbyId: string; dateKey?: string } | null>(null);
  const [isAddHobbyOpen, setIsAddHobbyOpen] = useState<boolean>(false);
  const [reelsFreeIgOpen, setReelsFreeIgOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [nativeStatus, setNativeStatus] = useState({
    supported: nativeBlocker.isSupported(),
    accessibilityEnabled: false,
    overlayEnabled: false,
    reelsAccessibilityEnabled: false,
  });

  const todayKey = getTodayKey();

  const applyBackendState = (data: Awaited<ReturnType<typeof api.fetchState>>) => {
    setAuthUser(data.user);
    setAccessMode(data.settings.accessMode);
    setAcquiredBankMins(data.settings.acquiredBankMins);
    setConversionRatio(data.settings.conversionRatio);
    setBreathPauseEnabled(Boolean(data.settings.breathPauseEnabled));
    setBreathDurationSecs(data.settings.breathDurationSecs);
    setHobbies(data.hobbies);
    setGuardedApps(data.guardedApps);
    setPastConsumption(data.pastConsumption);
  };

  // Boot check for saved JWT & active Focus Timer
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const savedTimerRaw = await AsyncStorage.getItem(FOCUS_TIMER_STORAGE_KEY);
        if (savedTimerRaw && mounted) {
          const parsed = JSON.parse(savedTimerRaw) as FocusTimerState;
          if (parsed && parsed.hobbyId) {
            setFocusTimer({
              ...parsed,
              elapsedSeconds: computeFocusElapsed(parsed),
            });
          }
        }
      } catch {
        // Ignore corrupt timer cache
      }
      try {
        const saved = await getStoredToken();
        if (saved) {
          const state = await api.fetchState(saved);
          if (mounted) {
            setAuthToken(saved);
            applyBackendState(state);
          }
        }
      } catch {
        await setStoredToken(null);
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Sync guarded Android packages to native UsageStats monitor (skip whole-app lock when IG/YT is in reels_only mode)
  useEffect(() => {
    if (!nativeBlocker.isSupported()) return;
    const pkgs = guardedApps
      .filter((a) => {
        if (!a.isGuarded) return false;
        const isInstaOrYt =
          a.id === 'instagram' ||
          a.packageName === 'com.instagram.android' ||
          a.id === 'youtube' ||
          a.packageName === 'com.google.android.youtube';
        if (isInstaOrYt && a.instagramBlockScope === 'reels_only') return false;
        return true;
      })
      .map((a) => a.packageName || APP_PACKAGE_MAP[a.id])
      .filter((p): p is string => Boolean(p));
    nativeBlocker.syncGuardedPackages(pkgs);

    // "reels_only" = short-form feed only (Instagram Reels / YouTube Shorts)
    const scopes: Record<string, 'whole_app' | 'short_form_only'> = {};
    for (const a of guardedApps) {
      const pkg = a.packageName || APP_PACKAGE_MAP[a.id];
      if (pkg && a.isGuarded && a.instagramBlockScope === 'reels_only') {
        scopes[pkg] = 'short_form_only';
      }
    }
    nativeBlocker.syncPackageScopes(scopes);

    const remMap: Record<string, number> = {};
    for (const pkg of pkgs) {
      const appObj = guardedApps.find(
        (a) => (a.packageName || APP_PACKAGE_MAP[a.id]) === pkg
      );
      if (appObj) {
        const availMins =
          accessMode === 'earned_access'
            ? acquiredBankMins
            : Math.max(0, appObj.dailyCapMins - appObj.usedTodayMins);
        remMap[pkg] = availMins * 60;
      }
    }
    nativeBlocker.syncRemainingSeconds(remMap);
  }, [guardedApps, accessMode, acquiredBankMins]);

  // Sync hobby streaks to native Android Home Screen Widget
  useEffect(() => {
    if (!nativeBlocker.isSupported()) return;
    const widgetHobbies = hobbies
      .filter((h) => !h.isArchived)
      .slice(0, 4)
      .map((h) => ({
        name: h.name,
        colorHex: getHobbyTheme(h.color).light,
        streak: calculateStreak(h.activity),
        todayMins: h.activity[todayKey] ?? 0,
      }));
    const totalToday = hobbies.reduce((sum, h) => sum + (h.activity[todayKey] ?? 0), 0);
    nativeBlocker.updateStreakWidget({
      todayCreationMins: totalToday,
      hobbies: widgetHobbies,
    });
  }, [hobbies, todayKey]);

  // Check native permissions & pending intercept/expiry events on foreground
  useEffect(() => {
    if (booting || !nativeBlocker.isSupported()) return;

    const checkNativeState = async () => {
      const status = await nativeBlocker.getPermissionStatus();
      setNativeStatus(status);

      const recorded = await nativeBlocker.consumeRecordedUsage();
      const recordedEntries = Object.entries(recorded).filter(([, secs]) => secs >= 60);
      if (recordedEntries.length > 0) {
        for (const [pkg, secs] of recordedEntries) {
          const mins = Math.floor(secs / 60);
          const matched =
            guardedApps.find(
              (a) => a.isGuarded && (a.packageName || APP_PACKAGE_MAP[a.id]) === pkg
            ) ||
            guardedApps.find((a) => (a.packageName || APP_PACKAGE_MAP[a.id]) === pkg);
          if (matched && mins > 0) {
            setGuardedApps((prev) =>
              prev.map((a) =>
                a.id === matched.id ? { ...a, usedTodayMins: a.usedTodayMins + mins } : a
              )
            );
            if (accessMode === 'earned_access') {
              setAcquiredBankMins((prev) => Math.max(0, prev - mins));
            }
            if (authToken) {
              api.consumeGuardedApp(authToken, matched.id, todayKey, mins).catch(() => {});
            }
          }
        }
      }

      const pending = await nativeBlocker.consumePendingEvent();
      if (!pending) return;

      const matchedApp =
        guardedApps.find(
          (a) => a.isGuarded && (a.packageName || APP_PACKAGE_MAP[a.id]) === pending.packageName
        ) ||
        guardedApps.find(
          (a) => (a.packageName || APP_PACKAGE_MAP[a.id]) === pending.packageName
        );
      const appId = matchedApp?.id || findAppIdByPackage(pending.packageName);
      if (!appId) return;

      if (pending.type === 'intercept') {
        if (breathPauseEnabled) {
          setGatekeeperOverlay({
            stage: 'breathing',
            appId,
            secondsLeft: breathDurationSecs,
            totalSeconds: breathDurationSecs,
          });
        } else {
          setGatekeeperOverlay({
            stage: 'lockout',
            appId,
          });
        }
      } else if (pending.type === 'expired') {
        setActiveMiniSession(null);
        setGatekeeperOverlay({
          stage: 'lockout',
          appId,
        });
      }
    };

    checkNativeState();
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkNativeState();
      }
    });
    // Intercepts can arrive while Nirvana is already foregrounded (no AppState change).
    const poll = setInterval(() => {
      if (AppState.currentState === 'active') checkNativeState();
    }, 1500);
    return () => {
      sub.remove();
      clearInterval(poll);
    };
  }, [booting, guardedApps, breathPauseEnabled, breathDurationSecs, activeMiniSession, accessMode, acquiredBankMins]);

  const handleAuthenticated = async (token: string, user: AuthUser) => {
    await setStoredToken(token);
    setAuthToken(token);
    setAuthUser(user);
    setOfflineMode(false);
    try {
      const state = await api.fetchState(token);
      applyBackendState(state);
    } catch {
      setToastMessage('Signed in (sync pending)');
    }
  };

  const handleLogout = async () => {
    await setStoredToken(null);
    setAuthToken(null);
    setAuthUser(null);
    setOfflineMode(false);
    setGatekeeperOverlay(null);
    setActiveMiniSession(null);
    setFocusTimer(null);
  };

  const aggregatedActivity = useMemo(() => {
    const agg: Record<string, number> = {};
    for (const hobby of hobbies) {
      for (const [dateKey, mins] of Object.entries(hobby.activity)) {
        agg[dateKey] = (agg[dateKey] ?? 0) + mins;
      }
    }
    return agg;
  }, [hobbies]);

  const todayCreationMins = useMemo(
    () => hobbies.reduce((sum, h) => sum + (h.activity[todayKey] ?? 0), 0),
    [hobbies, todayKey]
  );

  const todayConsumptionMins = useMemo(
    () => guardedApps.reduce((sum, a) => sum + a.usedTodayMins, 0),
    [guardedApps]
  );

  const getAvailableMinsForApp = (appId: string): number => {
    const app = guardedApps.find((a) => a.id === appId);
    if (!app) return 0;
    if (accessMode === 'earned_access') {
      return acquiredBankMins;
    }
    return Math.max(0, app.dailyCapMins - app.usedTodayMins);
  };

  const logHobbyMinutes = (
    hobbyId: string,
    minutes: number,
    mode: 'add' | 'set' = 'add',
    targetDateKey: string = todayKey
  ) => {
    if (mode === 'add' && minutes <= 0) return;
    const hobby = hobbies.find((h) => h.id === hobbyId);
    const currentDay = hobby?.activity[targetDateKey] ?? 0;
    const nextDay = mode === 'set' ? Math.max(0, minutes) : currentDay + minutes;
    const delta = nextDay - currentDay;

    setHobbies((prev) =>
      prev.map((h) => {
        if (h.id !== hobbyId) return h;
        const nextActivity = { ...h.activity };
        if (nextDay <= 0) {
          delete nextActivity[targetDateKey];
        } else {
          nextActivity[targetDateKey] = nextDay;
        }
        return { ...h, activity: nextActivity };
      })
    );

    const earned =
      delta >= 0
        ? Math.floor(delta / conversionRatio)
        : -Math.ceil(Math.abs(delta) / conversionRatio);
    setAcquiredBankMins((prev) => Math.max(0, prev + earned));

    if (hobby) {
      const label = targetDateKey === todayKey ? 'today' : targetDateKey;
      if (mode === 'set') {
        setToastMessage(
          nextDay === 0
            ? `Cleared ${hobby.name} log (${label})`
            : `Updated ${hobby.name} (${label}) to ${nextDay}m`
        );
      } else {
        setToastMessage(
          earned > 0
            ? `Logged ${minutes}m ${hobby.name} • +${earned}m Time Bank`
            : `Logged ${minutes}m ${hobby.name}`
        );
      }
    }

    if (authToken) {
      api.logHobby(authToken, hobbyId, targetDateKey, minutes, mode).catch(() => {
        setToastMessage('Saved locally (server unreachable)');
      });
    }
  };

  const syncSettings = (
    partial: Partial<{
      accessMode: AccessMode;
      acquiredBankMins: number;
      conversionRatio: number;
      breathDurationSecs: number;
    }>
  ) => {
    if (authToken) {
      api.updateSettings(authToken, partial).catch(() => {});
    }
  };

  // Breathing countdown
  useEffect(() => {
    if (gatekeeperOverlay?.stage !== 'breathing') return;
    if (gatekeeperOverlay.secondsLeft <= 0) {
      const available = getAvailableMinsForApp(gatekeeperOverlay.appId);
      setGatekeeperOverlay({
        stage: available > 0 ? 'decision' : 'lockout',
        appId: gatekeeperOverlay.appId,
      });
      return;
    }

    const timer = setTimeout(() => {
      setGatekeeperOverlay((prev) =>
        prev && prev.stage === 'breathing'
          ? { ...prev, secondsLeft: prev.secondsLeft - 1 }
          : prev
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [gatekeeperOverlay, accessMode, acquiredBankMins, guardedApps]);

  // Active mini-session countdown
  useEffect(() => {
    if (!activeMiniSession) return;
    if (activeMiniSession.remainingSeconds <= 0) {
      const finishedAppId = activeMiniSession.appId;
      const spent = activeMiniSession.durationMins;
      setActiveMiniSession(null);
      setGatekeeperOverlay({
        stage: 'expired',
        appId: finishedAppId,
        minutesSpent: spent,
      });
      return;
    }

    const timer = setTimeout(() => {
      setActiveMiniSession((prev) =>
        prev ? { ...prev, remainingSeconds: prev.remainingSeconds - 1 } : null
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [activeMiniSession]);

  // Persist Focus Timer state so it survives backgrounding, sleep, or OS kill
  useEffect(() => {
    if (!focusTimer) {
      AsyncStorage.removeItem(FOCUS_TIMER_STORAGE_KEY).catch(() => {});
      return;
    }
    AsyncStorage.setItem(FOCUS_TIMER_STORAGE_KEY, JSON.stringify(focusTimer)).catch(() => {});
  }, [
    focusTimer?.hobbyId,
    focusTimer?.mode,
    focusTimer?.isRunning,
    focusTimer?.accumulatedSeconds,
    focusTimer?.startedAtMs,
  ]);

  // Focus timer tick (wall-clock based + immediate sync on wake/foreground)
  useEffect(() => {
    if (!focusTimer || !focusTimer.isRunning) return;

    const syncElapsed = () => {
      setFocusTimer((prev) => {
        if (!prev || !prev.isRunning) return prev;
        const nextElapsed = computeFocusElapsed(prev);
        return nextElapsed === prev.elapsedSeconds
          ? prev
          : { ...prev, elapsedSeconds: nextElapsed };
      });
    };

    syncElapsed();
    const timer = setInterval(syncElapsed, 500);
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncElapsed();
      }
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [focusTimer?.isRunning, focusTimer?.startedAtMs, focusTimer?.accumulatedSeconds]);

  const handleCheckIn = (appId: string) => {
    const app = guardedApps.find((a) => a.id === appId);
    if (!app) return;
    if (!app.isGuarded) {
      setToastMessage(`${app.name} is unguarded — launched freely`);
      return;
    }
    const available = getAvailableMinsForApp(appId);
    if (available <= 0) {
      setGatekeeperOverlay({ stage: 'lockout', appId });
      return;
    }
    if (breathPauseEnabled) {
      setGatekeeperOverlay({
        stage: 'breathing',
        appId,
        secondsLeft: breathDurationSecs,
        totalSeconds: breathDurationSecs,
      });
    } else {
      setToastMessage(`${app.name} has ${available}m left today — hard-locks at 0m`);
    }
  };

  const handleStartMiniSession = (appId: string, durationMins: number) => {
    const maxAvail = getAvailableMinsForApp(appId);
    if (maxAvail <= 0) {
      setGatekeeperOverlay({ stage: 'lockout', appId });
      return;
    }
    const capped = Math.min(maxAvail, Math.max(1, Math.floor(durationMins)));

    setGuardedApps((prev) =>
      prev.map((a) =>
        a.id === appId ? { ...a, usedTodayMins: a.usedTodayMins + capped } : a
      )
    );
    if (accessMode === 'earned_access') {
      setAcquiredBankMins((prev) => Math.max(0, prev - capped));
    }

    if (authToken) {
      api.consumeGuardedApp(authToken, appId, todayKey, capped).catch(() => {});
    }

    const targetApp = guardedApps.find((a) => a.id === appId);
    const targetPkg = targetApp?.packageName || APP_PACKAGE_MAP[appId];
    if (nativeBlocker.isSupported() && targetPkg) {
      nativeBlocker.startMiniSession(targetPkg, capped * 60);
      setGatekeeperOverlay(null);
      nativeBlocker.openApp(targetPkg).catch(() => {});
    }

    setActiveMiniSession({
      appId,
      durationMins: capped,
      remainingSeconds: capped * 60,
      totalSeconds: capped * 60,
    });
    if (!nativeBlocker.isSupported()) {
      setGatekeeperOverlay({ stage: 'in_app', appId });
    }
  };

  const handleFastForwardMiniSession = () => {
    if (!activeMiniSession) return;
    const finishedAppId = activeMiniSession.appId;
    const spent = activeMiniSession.durationMins;
    setActiveMiniSession(null);
    setGatekeeperOverlay({
      stage: 'expired',
      appId: finishedAppId,
      minutesSpent: spent,
    });
  };

  const handleStartFocusTimer = (hobbyId: string) => {
    setGatekeeperOverlay(null);
    setActiveMiniSession(null);
    setFocusTimer({
      hobbyId,
      mode: 'stopwatch',
      targetMins: 25,
      elapsedSeconds: 0,
      accumulatedSeconds: 0,
      startedAtMs: Date.now(),
      isRunning: true,
    });
  };

  const handleCompleteFocusTimer = () => {
    if (!focusTimer) return;
    const totalSecs = computeFocusElapsed(focusTimer);
    const mins = Math.max(1, Math.round(totalSecs / 60));
    logHobbyMinutes(focusTimer.hobbyId, mins);
    setFocusTimer(null);
  };

  const handleAddHobby = async (payload: {
    name: string;
    icon: HobbyIconKey;
    color: string;
    dailyGoalMins: number;
    weeklyGoalMins: number;
    tagline: string;
  }) => {
    if (authToken) {
      try {
        const created = await api.createHobby(authToken, payload);
        setHobbies((prev) => [created, ...prev]);
        setToastMessage(`Added ${payload.name} to Studio`);
        return;
      } catch {
        // Fallback to local
      }
    }

    const newHobby: Hobby = {
      id: `hobby-${Date.now()}`,
      name: payload.name,
      icon: payload.icon,
      color: payload.color,
      dailyGoalMins: payload.dailyGoalMins,
      weeklyGoalMins: payload.weeklyGoalMins,
      tagline: payload.tagline,
      activity: { [todayKey]: 0 },
    };
    setHobbies((prev) => [newHobby, ...prev]);
    setToastMessage(`Added ${payload.name} to Studio`);
  };

  const handleAddInstalledApp = async (deviceApp: InstalledDeviceApp) => {
    if (
      guardedApps.some(
        (app) => (app.packageName || APP_PACKAGE_MAP[app.id] || app.id) === deviceApp.packageName
      )
    ) {
      return;
    }
    if (authToken) {
      try {
        const created = await api.createGuardedApp(authToken, deviceApp);
        setGuardedApps((prev) => [created, ...prev]);
        return;
      } catch {
        setToastMessage('Could not sync the selected app. Added locally for this session.');
      }
    }
    const shortCode = deviceApp.name.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || 'AP';
    setGuardedApps((prev) => [{
      id: deviceApp.packageName,
      packageName: deviceApp.packageName,
      name: deviceApp.name,
      category: 'Device app',
      shortCode,
      accentColor: '#38BDF8',
      isGuarded: true,
      dailyCapMins: 25,
      usedTodayMins: 0,
      instagramBlockScope: 'whole_app',
    }, ...prev]);
  };

  const handleDeleteHobby = async (hobbyId: string, keepData: boolean) => {
    if (authToken) {
      try {
        await api.deleteHobby(authToken, hobbyId, keepData);
      } catch {
        setToastMessage('Could not sync hobby removal. Updated this device only.');
      }
    }
    setHobbies((prev) => keepData
      ? prev.map((hobby) => hobby.id === hobbyId ? { ...hobby, isArchived: true } : hobby)
      : prev.filter((hobby) => hobby.id !== hobbyId));
  };

  const activeHobbies = hobbies.filter((hobby) => !hobby.isArchived);
  const activeApps = guardedApps.filter((app) => !app.isArchived);

  if (booting) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centerLoading]}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={COLORS.emeraldLight} />
        <Text style={styles.loadingText}>Restoring your Nirvana space...</Text>
      </SafeAreaView>
    );
  }

  if (!authToken && !offlineMode) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <AuthScreen
          onAuthenticated={handleAuthenticated}
          onContinueOffline={() => {
            setOfflineMode(true);
            setHobbies([]);
            setGuardedApps([]);
          }}
        />
      </SafeAreaView>
    );
  }

  const overlayApp = gatekeeperOverlay
    ? guardedApps.find((a) => a.id === gatekeeperOverlay.appId)
    : undefined;

  const timerHobby = focusTimer
    ? hobbies.find((h) => h.id === focusTimer.hobbyId)
    : undefined;

  const quickLogHobby = quickLogTarget
    ? hobbies.find((h) => h.id === quickLogTarget.hobbyId)
    : undefined;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* Top Account Strip */}
      <View style={styles.accountStrip}>
        <View style={styles.accountLeft}>
          <View style={styles.onlineDot} />
          <Text style={styles.accountName} numberOfLines={1}>
            {authUser ? `${authUser.name} • Synced` : 'Local Offline Mode'}
          </Text>
        </View>
        <Pressable onPress={handleLogout} style={styles.signOutBtn}>
          <Ionicons name="log-out-outline" size={14} color={COLORS.textMuted} />
          <Text style={styles.signOutText}>{authUser ? 'Sign Out' : 'Sign In'}</Text>
        </Pressable>
      </View>

      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'dashboard' && (
          <DashboardTab
            hobbies={activeHobbies}
            guardedApps={activeApps}
            accessMode={accessMode}
            acquiredBankMins={acquiredBankMins}
            conversionRatio={conversionRatio}
            aggregatedActivity={aggregatedActivity}
            todayCreationMins={todayCreationMins}
            todayConsumptionMins={todayConsumptionMins}
            onStartTimer={handleStartFocusTimer}
            onQuickLog={(id, dk) => setQuickLogTarget({ hobbyId: id, dateKey: dk })}
            onGoToGuard={() => setActiveTab('guard')}
          />
        )}

        {activeTab === 'studio' && (
          <StudioTab
            hobbies={activeHobbies}
            onStartTimer={handleStartFocusTimer}
            onQuickLog={(id, dk) => setQuickLogTarget({ hobbyId: id, dateKey: dk })}
            onOpenAddHobby={() => setIsAddHobbyOpen(true)}
            onDeleteHobby={handleDeleteHobby}
          />
        )}

        {activeTab === 'guard' && (
          <GuardTab
            accessMode={accessMode}
            onChangeAccessMode={(mode) => {
              setAccessMode(mode);
              syncSettings({ accessMode: mode });
            }}
            acquiredBankMins={acquiredBankMins}
            conversionRatio={conversionRatio}
            onChangeConversionRatio={(ratio) => {
              setConversionRatio(ratio);
              syncSettings({ conversionRatio: ratio });
            }}
            breathPauseEnabled={breathPauseEnabled}
            onToggleBreathPause={(enabled) => {
              setBreathPauseEnabled(enabled);
              syncSettings({ breathPauseEnabled: enabled });
            }}
            breathDurationSecs={breathDurationSecs}
            onChangeBreathDuration={(secs) => {
              setBreathDurationSecs(secs);
              syncSettings({ breathDurationSecs: secs });
            }}
            guardedApps={activeApps}
            onToggleAppGuard={(appId) => {
              setGuardedApps((prev) =>
                prev.map((a) => {
                  if (a.id !== appId) return a;
                  const nextGuarded = !a.isGuarded;
                  if (authToken) {
                    api.updateGuardedApp(authToken, appId, { isGuarded: nextGuarded }).catch(() => {});
                  }
                  return { ...a, isGuarded: nextGuarded };
                })
              );
            }}
            onUpdateAppCap={(appId, newCap) => {
              setGuardedApps((prev) =>
                prev.map((a) => (a.id === appId ? { ...a, dailyCapMins: newCap } : a))
              );
              if (authToken) {
                api.updateGuardedApp(authToken, appId, { dailyCapMins: newCap }).catch(() => {});
              }
            }}
            onAddInstalledApp={handleAddInstalledApp}
            onUpdateInstagramScope={(appId, scope) => {
              setGuardedApps((prev) => prev.map((app) => app.id === appId ? { ...app, instagramBlockScope: scope } : app));
              if (authToken) api.updateGuardedApp(authToken, appId, { instagramBlockScope: scope }).catch(() => {});
            }}
            nativeStatus={nativeStatus}
            onOpenAccessibility={() => nativeBlocker.openAccessibilitySettings()}
            onOpenOverlay={() => nativeBlocker.openOverlaySettings()}
            onOpenReelsAccessibility={() => nativeBlocker.openReelsAccessibilitySettings()}
            onOpenReelsFreeInstagram={() => setReelsFreeIgOpen(true)}
          />
        )}

        {activeTab === 'balance' && (
          <BalanceTab
            hobbies={hobbies}
            guardedApps={guardedApps}
            pastConsumption={pastConsumption}
            todayConsumptionMins={todayConsumptionMins}
            conversionRatio={conversionRatio}
          />
        )}
      </ScrollView>

      {/* Bottom 4-Tab Navigation Bar */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={styles.tabBtn}
            >
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={21}
                color={isActive ? COLORS.emeraldLight : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: isActive ? COLORS.emeraldLight : COLORS.textMuted },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Overlays & Modals */}
      <GatekeeperOverlay
        overlay={gatekeeperOverlay}
        app={overlayApp}
        accessMode={accessMode}
        maxAvailableMins={
          gatekeeperOverlay ? getAvailableMinsForApp(gatekeeperOverlay.appId) : 0
        }
        conversionRatio={conversionRatio}
        hobbies={activeHobbies}
        activeMiniSession={activeMiniSession}
        onCancelToNirvana={() => {
          const pkg = overlayApp?.packageName || (overlayApp ? APP_PACKAGE_MAP[overlayApp.id] : undefined);
          if (activeMiniSession && pkg) nativeBlocker.clearMiniSession(pkg);
          setActiveMiniSession(null);
          setGatekeeperOverlay(null);
          // Don't leave the guarded app sitting behind Nirvana.
          if (nativeBlocker.isSupported() && gatekeeperOverlay?.stage !== 'expired') {
            nativeBlocker.goHome();
          }
        }}
        onStartMiniSession={handleStartMiniSession}
        onRedirectToTimer={handleStartFocusTimer}
        onRedirectToQuickLog={(hobbyId) => {
          setGatekeeperOverlay(null);
          setQuickLogTarget({ hobbyId });
        }}
        onFastForwardMiniSession={handleFastForwardMiniSession}
        onReCheckIn={handleCheckIn}
      />

      <FocusTimerModal
        timer={focusTimer}
        hobby={timerHobby}
        accessMode={accessMode}
        conversionRatio={conversionRatio}
        onToggleRun={() =>
          setFocusTimer((prev) => {
            if (!prev) return null;
            if (prev.isRunning) {
              const acc = computeFocusElapsed(prev);
              return {
                ...prev,
                isRunning: false,
                accumulatedSeconds: acc,
                elapsedSeconds: acc,
                startedAtMs: null,
              };
            }
            return {
              ...prev,
              isRunning: true,
              startedAtMs: Date.now(),
            };
          })
        }
        onSwitchMode={(mode) =>
          setFocusTimer((prev) => (prev ? { ...prev, mode } : null))
        }
        onFastForward5m={() =>
          setFocusTimer((prev) => {
            if (!prev) return null;
            const nextAcc = prev.accumulatedSeconds + 600;
            const updated = { ...prev, accumulatedSeconds: nextAcc };
            return { ...updated, elapsedSeconds: computeFocusElapsed(updated) };
          })
        }
        onCompleteSession={handleCompleteFocusTimer}
        onClose={() => setFocusTimer(null)}
      />

      <QuickLogModal
        hobby={quickLogHobby}
        initialDateKey={quickLogTarget?.dateKey}
        accessMode={accessMode}
        conversionRatio={conversionRatio}
        onLog={(hobbyId, mins, mode, dk) => {
          logHobbyMinutes(hobbyId, mins, mode, dk);
          setQuickLogTarget(null);
        }}
        onClose={() => setQuickLogTarget(null)}
      />

      <AddHobbyModal
        isOpen={isAddHobbyOpen}
        onAdd={handleAddHobby}
        onClose={() => setIsAddHobbyOpen(false)}
      />

      <ReelsFreeInstagramModal
        visible={reelsFreeIgOpen}
        onClose={() => setReelsFreeIgOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight ?? 0 : 0,
  },
  centerLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  accountStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(30, 41, 59, 0.9)',
  },
  accountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.emeraldLight,
  },
  accountName: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.card,
  },
  signOutText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  toast: {
    position: 'absolute',
    top: Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) + 46 : 86,
    alignSelf: 'center',
    zIndex: 50,
    backgroundColor: '#064E3B',
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  toastText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A7F3D0',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgDeep,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 4 : 10,
    paddingHorizontal: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
});
