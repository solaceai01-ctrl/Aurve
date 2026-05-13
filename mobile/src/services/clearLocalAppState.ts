import AsyncStorage from '@react-native-async-storage/async-storage';
import { seedAppSettings, seedUserProfile } from '../mocks/seedData';
import { useAppStore } from '../stores/useAppStore';
import { useConfirmationQueueStore } from '../stores/useConfirmationQueueStore';
import { useMeetingStore } from '../stores/useMeetingStore';
import { usePeopleStore } from '../stores/usePeopleStore';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { useLocalConfirmedActionsStore } from '../stores/useLocalConfirmedActionsStore';

const PERSIST_KEYS = ['aurva-app-v1', 'aurva-people-v1', 'aurva-recordings-v1'] as const;

/**
 * Clears persisted client state (AsyncStorage + in-memory Zustand). Resets to
 * factory defaults (empty content, default settings, empty profile). Does not
 * call the network or touch server secrets.
 */
export async function clearAllLocalAppState(): Promise<void> {
  await AsyncStorage.multiRemove([...PERSIST_KEYS]);
  useConfirmationQueueStore.setState({ items: [] });
  useLocalConfirmedActionsStore.getState().reset();
  await useMeetingStore.getState().reset();

  useAppStore.setState({
    isAuthenticated: false,
    authUser: null,
    messages: [],
    inputText: '',
    micPhase: 'idle',
    isSending: false,
    confirmations: [],
    profile: seedUserProfile,
    settings: seedAppSettings,
    onboardingComplete: false,
    doNotSaveNextHomeMessage: false,
    pendingVoiceClipUri: null,
    googleAccessToken: null,
    aurvaJwt: null,
    syncLastRemoteSeenAt: {},
  });

  usePeopleStore.setState({
    people: [],
    unknownVoices: [],
  });

  useRecordingsStore.setState({
    recordings: [],
  });
}
