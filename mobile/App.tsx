import { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import { RootNavigator } from './src/navigation/RootNavigator';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { useAppStore } from './src/stores/useAppStore';
import { usePeopleStore } from './src/stores/usePeopleStore';
import { useRecordingsStore } from './src/stores/useRecordingsStore';
import { getExpoPublicApiBase } from './src/config/publicEnv';
import { runAurvaFullSync } from './src/services/aurvaClientSync';

WebBrowser.maybeCompleteAuthSession();

function storesHydrated(): boolean {
  return (
    useAppStore.persist.hasHydrated() &&
    usePeopleStore.persist.hasHydrated() &&
    useRecordingsStore.persist.hasHydrated()
  );
}

export default function App() {
  const [hydrated, setHydrated] = useState(storesHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);
  const aurvaJwt = useAppStore((s) => s.aurvaJwt);
  const lastSyncedJwt = useRef<string | null>(null);
  const syncInFlight = useRef(false);

  // After hydration, if remote auth is required but the (intentionally
  // non-persisted) JWT is missing, force re-auth instead of leaving the user
  // in a half-logged-in state where every API call will 401.
  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) return;
    if (aurvaJwt) return;
    if (!getExpoPublicApiBase()) return;
    useAppStore.getState().logOut();
  }, [hydrated, isAuthenticated, aurvaJwt]);

  useEffect(() => {
    if (!hydrated || !isAuthenticated || !aurvaJwt) {
      lastSyncedJwt.current = null;
      return;
    }
    if (!getExpoPublicApiBase()) return;
    if (lastSyncedJwt.current === aurvaJwt) return;
    if (syncInFlight.current) return;
    syncInFlight.current = true;
    void runAurvaFullSync(aurvaJwt)
      .then(() => {
        lastSyncedJwt.current = aurvaJwt;
      })
      .catch((e) => {
        console.warn('[aurva sync]', e);
        lastSyncedJwt.current = aurvaJwt;
      })
      .finally(() => {
        syncInFlight.current = false;
      });
  }, [hydrated, isAuthenticated, aurvaJwt]);

  useEffect(() => {
    if (storesHydrated()) {
      setHydrated(true);
      return;
    }
    const mark = () => {
      if (storesHydrated()) setHydrated(true);
    };
    const u1 = useAppStore.persist.onFinishHydration(mark);
    const u2 = usePeopleStore.persist.onFinishHydration(mark);
    const u3 = useRecordingsStore.persist.onFinishHydration(mark);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {!hydrated ? null : !isAuthenticated ? (
          <NavigationContainer>
            <AuthNavigator />
          </NavigationContainer>
        ) : !onboardingComplete ? (
          <OnboardingScreen />
        ) : (
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
