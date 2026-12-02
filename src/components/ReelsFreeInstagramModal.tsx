import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';

interface ReelsFreeInstagramModalProps {
  visible: boolean;
  onClose: () => void;
}

const INSTAGRAM_INBOX_URL = 'https://www.instagram.com/direct/inbox/';
const INSTAGRAM_HOME_URL = 'https://www.instagram.com/';

const REELS_GUARD_SCRIPT = `
(function() {
  if (window.__nirvanaReelsGuardInstalled) return;
  window.__nirvanaReelsGuardInstalled = true;

  function injectReelsCss() {
    var styleId = 'nirvana-hide-reels-style';
    if (!document.getElementById(styleId)) {
      var style = document.createElement('style');
      style.id = styleId;
      style.textContent = [
        'a[href*="/reels/"], a[href="/reels"], a[href*="/reel/"] { display: none !important; pointer-events: none !important; }',
        'svg[aria-label="Reels"], [aria-label="Reels"] { display: none !important; }'
      ].join('\\n');
      (document.head || document.documentElement).appendChild(style);
    }
  }

  function hideReelsNodes() {
    var links = document.querySelectorAll('a[href*="/reels"], a[href*="/reel/"]');
    links.forEach(function(el) {
      el.style.setProperty('display', 'none', 'important');
      // Hide parent nav slot if inside bottom/side nav
      var navItem = el.closest('div[role="menuitem"], div._ab6-, span');
      if (navItem && navItem.querySelectorAll('a').length === 1) {
        navItem.style.setProperty('display', 'none', 'important');
      }
    });

    var reelIcons = document.querySelectorAll('svg[aria-label="Reels"]');
    reelIcons.forEach(function(svg) {
      var btn = svg.closest('a, div[role="button"], button');
      if (btn) {
        btn.style.setProperty('display', 'none', 'important');
      }
    });
  }

  function isReelsPath(pathname) {
    if (!pathname) return false;
    return pathname === '/reels' || pathname.indexOf('/reels/') === 0 || pathname.indexOf('/reel/') === 0;
  }

  function enforceRouteGuard() {
    if (isReelsPath(window.location.pathname)) {
      try {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'REEL_BLOCKED' }));
        }
      } catch (e) {}
      window.location.replace('${INSTAGRAM_INBOX_URL}');
    }
  }

  injectReelsCss();
  hideReelsNodes();
  enforceRouteGuard();

  var origPush = history.pushState;
  history.pushState = function() {
    origPush.apply(this, arguments);
    enforceRouteGuard();
    hideReelsNodes();
  };

  var origReplace = history.replaceState;
  history.replaceState = function() {
    origReplace.apply(this, arguments);
    enforceRouteGuard();
    hideReelsNodes();
  };

  window.addEventListener('popstate', function() {
    enforceRouteGuard();
    hideReelsNodes();
  });

  var observer = new MutationObserver(function() {
    injectReelsCss();
    hideReelsNodes();
    enforceRouteGuard();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
true;
`;

export const ReelsFreeInstagramModal: React.FC<ReelsFreeInstagramModalProps> = ({
  visible,
  onClose,
}) => {
  const webRef = useRef<WebView>(null);
  const [currentUrl, setCurrentUrl] = useState(INSTAGRAM_INBOX_URL);
  const [loading, setLoading] = useState(true);
  const [blockedBanner, setBlockedBanner] = useState(false);

  const showBlockedBanner = () => {
    setBlockedBanner(true);
    setTimeout(() => setBlockedBanner(false), 2400);
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data?.type === 'REEL_BLOCKED') {
        showBlockedBanner();
      }
    } catch {
      // ignore non-JSON messages
    }
  };

  const navigateTo = (url: string) => {
    setCurrentUrl(url);
    webRef.current?.injectJavaScript(`window.location.href = "${url}"; true;`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        {/* Nirvana Reels-Free Top Bar */}
        <View style={styles.topBar}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="arrow-back" size={18} color={COLORS.text} />
            <Text style={styles.closeText}>Nirvana</Text>
          </Pressable>

          <View style={styles.badge}>
            <Ionicons name="shield-checkmark" size={13} color={COLORS.emeraldLight} />
            <Text style={styles.badgeText}>Reels-Free IG</Text>
          </View>

          <View style={styles.navBtns}>
            <Pressable
              onPress={() => navigateTo(INSTAGRAM_HOME_URL)}
              style={styles.iconBtn}
              accessibilityLabel="Instagram Home"
            >
              <Ionicons name="home-outline" size={17} color={COLORS.text} />
            </Pressable>
            <Pressable
              onPress={() => navigateTo(INSTAGRAM_INBOX_URL)}
              style={styles.iconBtn}
              accessibilityLabel="Instagram Messages"
            >
              <Ionicons name="chatbubble-ellipses-outline" size={17} color={COLORS.text} />
            </Pressable>
          </View>
        </View>

        {blockedBanner && (
          <View style={styles.blockedToast}>
            <Ionicons name="leaf-outline" size={14} color="#FCD34D" />
            <Text style={styles.blockedToastText}>
              Reels hidden in Nirvana • Redirected to Inbox
            </Text>
          </View>
        )}

        <View style={styles.webWrap}>
          <WebView
            ref={webRef}
            source={{ uri: currentUrl }}
            injectedJavaScript={REELS_GUARD_SCRIPT}
            injectedJavaScriptBeforeContentLoaded={REELS_GUARD_SCRIPT}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => {
              setLoading(false);
              webRef.current?.injectJavaScript(REELS_GUARD_SCRIPT);
            }}
            onMessage={handleMessage}
            onShouldStartLoadWithRequest={(req) => {
              if (
                req.url.includes('instagram.com/reels') ||
                req.url.includes('instagram.com/reel/')
              ) {
                showBlockedBanner();
                navigateTo(INSTAGRAM_INBOX_URL);
                return false;
              }
              return true;
            }}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            style={styles.webview}
          />

          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={COLORS.emeraldLight} />
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bgDeep,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  closeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6EE7B7',
  },
  navBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.amberBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.amberBorder,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  blockedToastText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FCD34D',
  },
  webWrap: {
    flex: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
  },
});
