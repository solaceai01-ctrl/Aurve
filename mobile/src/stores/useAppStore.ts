import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { seedAppSettings, seedUserProfile } from '../mocks/seedData';
import type { AppSettings, AuthUser, ChatMessage, PendingConfirmation, UserProfile } from '../types';
import type { LoginResult, SignUpInput, SignUpResult } from '../services/authService';
import { deleteFileUri } from '../services/audioService';
import { appendConversationLogLine, applyWikiMemoryProposal } from '../services/wikiService';
import { applyTaskOrCalendarFromConfirmation } from '../services/confirmationApplySideEffects';
import { assistantChatReply } from '../services/llmService';
import { buildHomeChatSourceCitation } from '../services/sourceCitation';
import { useRecordingsStore } from './useRecordingsStore';
import { useLocalConfirmedActionsStore } from './useLocalConfirmedActionsStore';
import { getExpoPublicApiBase } from '../config/publicEnv';
import { remoteEmailLogin, remoteEmailRegister } from '../services/remoteAurvaAuth';

type MicPhase = 'idle' | 'listening';

interface ChatState {
  isAuthenticated: boolean;
  authUser: AuthUser | null;
  messages: ChatMessage[];
  inputText: string;
  micPhase: MicPhase;
  isSending: boolean;
  confirmations: PendingConfirmation[];
  profile: UserProfile;
  settings: AppSettings;
  onboardingComplete: boolean;
  /** Next Home send skips wiki log (one-shot until cleared after send). */
  doNotSaveNextHomeMessage: boolean;
  /** Local file from last accepted Home voice clip; cleared after send. Phase 3+ STT can consume this. */
  pendingVoiceClipUri: string | null;
  setInputText: (t: string) => void;
  setMicPhase: (p: MicPhase) => void;
  setPendingVoiceClipUri: (uri: string | null) => void;
  setDoNotSaveNextHomeMessage: (v: boolean) => void;
  completeOnboarding: () => void;
  sendMessage: () => Promise<void>;
  applyMockTranscription: () => Promise<void>;
  dismissConfirmation: (id: string) => void;
  confirmAction: (id: string) => Promise<void>;
  updateProfile: (p: Partial<UserProfile>) => void;
  patchSettings: (p: Partial<AppSettings>) => void;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  logIn: (email: string, password: string) => Promise<LoginResult>;
  /** Real Google OAuth (access token kept in memory only; not persisted). */
  signInWithGoogleSession: (p: { user: AuthUser; accessToken: string }) => void;
  googleAccessToken: string | null;
  /** Aurva account JWT when `EXPO_PUBLIC_REMOTE_AUTH` + email/Google exchange succeed; sent as `Authorization: Bearer` for sync APIs. */
  aurvaJwt: string | null;
  setAurvaJwt: (token: string | null) => void;
  /** Last applied `updatedAt` per sync scope (ISO) — avoids re-merging stale server payloads. */
  syncLastRemoteSeenAt: Record<string, string>;
  mergeSyncLastRemoteSeenAt: (partial: Record<string, string>) => void;
  logOut: () => void;
}

function shouldLogHomeChat(settings: AppSettings, doNotSaveNext: boolean): boolean {
  if (doNotSaveNext) return false;
  if (settings.privateMode) return false;
  return true;
}

export const useAppStore = create<ChatState>()(
  persist(
    (set, get) => ({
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
      setInputText: (t) => set({ inputText: t }),
      setMicPhase: (p) => set({ micPhase: p }),
      setPendingVoiceClipUri: (uri) => set({ pendingVoiceClipUri: uri }),
      setDoNotSaveNextHomeMessage: (v) => set({ doNotSaveNextHomeMessage: v }),
      completeOnboarding: () => set({ onboardingComplete: true }),
      setAurvaJwt: (token) => set({ aurvaJwt: token }),
      mergeSyncLastRemoteSeenAt: (partial) =>
        set({ syncLastRemoteSeenAt: { ...get().syncLastRemoteSeenAt, ...partial } }),
      dismissConfirmation: (id) =>
        set({ confirmations: get().confirmations.filter((c) => c.id !== id) }),
      confirmAction: async (id) => {
        const item = get().confirmations.find((c) => c.id === id);
        if (!item) return;
        if (item.kind === 'memory' && item.memoryWikiProposal) {
          const res = await applyWikiMemoryProposal({ proposal: item.memoryWikiProposal });
          if (!res.applied) {
            throw new Error(res.message);
          }
        } else if (item.localApply?.kind === 'task' || item.localApply?.kind === 'calendar') {
          await applyTaskOrCalendarFromConfirmation(item);
        }
        set({ confirmations: get().confirmations.filter((c) => c.id !== id) });
      },
      updateProfile: (p) => set({ profile: { ...get().profile, ...p } }),
      patchSettings: (p) => set({ settings: { ...get().settings, ...p } }),
      signUp: async (input) => {
        if (!getExpoPublicApiBase()) {
          return {
            ok: false,
            error: 'Aurva backend not configured (EXPO_PUBLIC_API_BASE_URL is missing).',
            field: 'email',
          };
        }
        const fullName = input.fullName.trim();
        const email = input.email.trim();
        const password = input.password;
        const confirm = input.confirmPassword;
        if (!fullName) {
          return { ok: false, error: 'Please enter your full name.', field: 'fullName' };
        }
        if (!email) {
          return { ok: false, error: 'Please enter your email.', field: 'email' };
        }
        if (!email.includes('@')) {
          return { ok: false, error: 'Please enter a valid email address.', field: 'email' };
        }
        if (!password) {
          return { ok: false, error: 'Please enter a password.', field: 'password' };
        }
        if (password.length < 8) {
          return {
            ok: false,
            error: 'Password must be at least 8 characters.',
            field: 'password',
          };
        }
        if (password !== confirm) {
          return { ok: false, error: 'Passwords do not match.', field: 'confirmPassword' };
        }
        try {
          const { token, user } = await remoteEmailRegister(email.toLowerCase(), password);
          const authUser: AuthUser = {
            id: user.id,
            name: fullName,
            email: user.email,
            avatarInitial: fullName[0] ? fullName[0].toUpperCase() : '?',
            authProvider: 'email',
          };
          set({
            isAuthenticated: true,
            authUser,
            googleAccessToken: null,
            aurvaJwt: token,
            syncLastRemoteSeenAt: {},
            profile: {
              ...get().profile,
              name: authUser.name,
              email: authUser.email,
            },
          });
          return { ok: true, user: authUser };
        } catch (e) {
          return {
            ok: false,
            error: e instanceof Error ? e.message : 'Registration failed.',
            field: 'email',
          };
        }
      },
      logIn: async (email, password) => {
        if (!getExpoPublicApiBase()) {
          return {
            ok: false,
            error: 'Aurva backend not configured (EXPO_PUBLIC_API_BASE_URL is missing).',
            field: 'email',
          };
        }
        const e = email.trim();
        if (!e) {
          return { ok: false, error: 'Please enter your email.', field: 'email' };
        }
        if (!password) {
          return { ok: false, error: 'Please enter your password.', field: 'password' };
        }
        try {
          const { token, user } = await remoteEmailLogin(e.toLowerCase(), password);
          const nameFromEmail = user.email.includes('@') ? user.email.split('@')[0]! : user.email;
          const authUser: AuthUser = {
            id: user.id,
            name: nameFromEmail,
            email: user.email,
            avatarInitial: nameFromEmail[0] ? nameFromEmail[0].toUpperCase() : '?',
            authProvider: 'email',
          };
          set({
            isAuthenticated: true,
            authUser,
            googleAccessToken: null,
            aurvaJwt: token,
            syncLastRemoteSeenAt: {},
            profile: {
              ...get().profile,
              name: authUser.name,
              email: authUser.email,
            },
          });
          return { ok: true, user: authUser };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Login failed.',
            field: 'email',
          };
        }
      },
      signInWithGoogleSession: ({ user, accessToken }) => {
        set({
          isAuthenticated: true,
          authUser: user,
          googleAccessToken: accessToken,
          aurvaJwt: null,
          profile: {
            ...get().profile,
            name: user.name,
            email: user.email,
          },
        });
      },
      logOut: () => {
        set({
          isAuthenticated: false,
          authUser: null,
          googleAccessToken: null,
          aurvaJwt: null,
          syncLastRemoteSeenAt: {},
        });
      },
      applyMockTranscription: async () => {
        // Voice clip already saved (see HomeScreen.native onAcceptVoice). Native
        // STT will land in a later pass — for now just return the mic to idle
        // and let the user type. The pending clip URI stays so a future
        // transcription pass can pick it up.
        set({ micPhase: 'idle' });
      },
      sendMessage: async () => {
        const text = get().inputText.trim();
        if (!text || get().isSending) return;
        const clip = get().pendingVoiceClipUri;
        if (clip) {
          await deleteFileUri(clip);
        }
        const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const userMsg: ChatMessage = {
          id: `u_${Date.now()}`,
          role: 'user',
          text,
          timeLabel,
        };
        const doNotSave = get().doNotSaveNextHomeMessage;
        const settings = get().settings;
        set((s) => ({
          messages: [...s.messages, userMsg],
          inputText: '',
          isSending: true,
          pendingVoiceClipUri: null,
          doNotSaveNextHomeMessage: false,
        }));
        const reply = await assistantChatReply(text);
        const recordings = useRecordingsStore.getState().recordings;
        const sourceCitation = buildHomeChatSourceCitation(text, recordings);
        const aiMsg: ChatMessage = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: reply,
          timeLabel,
          sourceCitation,
        };
        set((s) => ({ messages: [...s.messages, aiMsg], isSending: false }));
        if (shouldLogHomeChat(settings, doNotSave)) {
          void appendConversationLogLine(
            `Home chat — user: "${text.slice(0, 220)}${text.length > 220 ? '…' : ''}"`,
          ).catch(() => {});
        }
      },
    }),
    {
      name: 'aurva-app-v1',
      storage: createJSONStorage(() => AsyncStorage),
      // Note: `aurvaJwt` is intentionally NOT persisted. AsyncStorage is plaintext
      // on device; a bearer token there is an exfiltration risk. The token lives
      // in memory only — cold starts require re-auth on the remote-auth path.
      // For long-lived sessions, swap to expo-secure-store / Keychain.
      partialize: (s) => ({
        isAuthenticated: s.isAuthenticated,
        authUser: s.authUser,
        syncLastRemoteSeenAt: s.syncLastRemoteSeenAt,
        onboardingComplete: s.onboardingComplete,
        profile: s.profile,
        settings: s.settings,
      }),
    },
  ),
);
