import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useAppStore } from '../stores/useAppStore';
import { colors } from '../theme/colors';
import type { AuthUser } from '../types';
import { getExpoPublicApiBase, getGoogleOAuthClientIds, hasGoogleClientIdForCurrentPlatform } from '../config/publicEnv';
import { exchangeGoogleIdTokenForAurvaJwt } from '../services/remoteAurvaAuth';

WebBrowser.maybeCompleteAuthSession();

type Variant = 'primary' | 'outline';

type Props = {
  label?: string;
  variant?: Variant;
};

const GOOGLE_WRITE_SCOPES = [
  // OpenID Connect scopes — required for Google to return an `id_token` we can
  // exchange with the Aurva backend for a session JWT.
  'openid',
  'email',
  'profile',
  // Workspace writes.
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/documents',
];

function avatarInitialFromName(name: string): string {
  const t = name.trim();
  if (!t) return '?';
  return t[0]!.toUpperCase();
}

/**
 * Google sign-in: uses real OAuth when platform client IDs are set (`EXPO_PUBLIC_GOOGLE_*_CLIENT_ID`).
 * Without client IDs, the button is disabled and shows a setup message — no silent fake sign-in.
 */
export function GoogleAuthEntry(props: Props) {
  if (!hasGoogleClientIdForCurrentPlatform()) {
    return <GoogleAuthUnconfigured {...props} />;
  }
  return <GoogleAuthOAuth {...props} />;
}

function GoogleAuthUnconfigured({ label, variant }: Props) {
  const v = variant ?? 'outline';
  const btnStyle = v === 'primary' ? styles.primary : styles.secondary;
  const labelStyle = v === 'primary' ? styles.primaryLabel : styles.secondaryLabel;

  return (
    <View>
      <Pressable style={[btnStyle, styles.disabled]} disabled accessibilityState={{ disabled: true }}>
        <Text style={labelStyle}>{label ?? 'Continue with Google'}</Text>
      </Pressable>
      <Text style={styles.devNote}>
        Google sign-in is not configured. Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (and the iOS/Android
        IDs for native builds) to enable.
      </Text>
    </View>
  );
}

function GoogleAuthOAuth({ label, variant }: Props) {
  const signInWithGoogleSession = useAppStore((s) => s.signInWithGoogleSession);
  const setAurvaJwt = useAppStore((s) => s.setAurvaJwt);
  const ids = getGoogleOAuthClientIds();
  const [busy, setBusy] = useState(false);
  const v = variant ?? 'outline';
  const btnStyle = v === 'primary' ? styles.primary : styles.secondary;
  const labelStyle = v === 'primary' ? styles.primaryLabel : styles.secondaryLabel;

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: ids.web,
    iosClientId: ids.ios,
    androidClientId: ids.android,
    scopes: GOOGLE_WRITE_SCOPES,
  });

  useEffect(() => {
    if (!response) return;
    if (response.type === 'cancel' || response.type === 'dismiss' || response.type === 'error') {
      setBusy(false);
    }
  }, [response]);

  useEffect(() => {
    if (response?.type !== 'success') return;
    const auth = response.authentication;
    if (!auth?.accessToken) return;

    void (async () => {
      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${auth.accessToken}` },
        });
        const u = (await res.json()) as { id?: string; email?: string; name?: string };
        const name = (u.name ?? u.email ?? 'Google user').trim() || 'Google user';
        const email = (u.email ?? '').trim();
        const user: AuthUser = {
          id: u.id ?? `google_${Platform.OS}_${Date.now()}`,
          name,
          email: email || `${u.id ?? 'user'}@google-oauth.placeholder`,
          avatarInitial: avatarInitialFromName(name),
          authProvider: 'google',
        };
        signInWithGoogleSession({ user, accessToken: auth.accessToken });
        if (auth.idToken && getExpoPublicApiBase()) {
          try {
            const { token, user: srv } = await exchangeGoogleIdTokenForAurvaJwt(auth.idToken);
            setAurvaJwt(token);
            const cur = useAppStore.getState().authUser;
            if (cur) {
              useAppStore.setState({
                authUser: { ...cur, id: srv.id, email: srv.email },
              });
            }
          } catch (e) {
            console.warn('[auth] Aurva JWT exchange failed', e);
          }
        }
      } catch (e) {
        console.warn('[auth] Google profile fetch failed', e);
      } finally {
        setBusy(false);
      }
    })();
  }, [response, setAurvaJwt, signInWithGoogleSession]);

  const onPress = () => {
    if (!request) return;
    setBusy(true);
    void promptAsync();
  };

  return (
    <View>
      <Pressable
        style={[btnStyle, (busy || !request) && styles.disabled]}
        onPress={onPress}
        disabled={busy || !request}
      >
        {busy ? (
          <ActivityIndicator color={v === 'primary' ? colors.background : colors.text} />
        ) : (
          <Text style={labelStyle}>{label ?? 'Continue with Google'}</Text>
        )}
      </Pressable>
      {__DEV__ ? (
        <Text style={styles.devNote}>
          Real Google OAuth — access token in memory for Workspace writes via Aurva API when you confirm actions.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  primary: {
    backgroundColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  primaryLabel: { color: colors.background, fontSize: 16, fontWeight: '600' },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.text,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  secondaryLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.55 },
  devNote: {
    marginTop: 8,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
});
