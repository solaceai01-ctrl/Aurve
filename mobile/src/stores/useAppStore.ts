import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  seedAppSettings,
  seedChatMessages,
  seedConfirmations,
  seedUserProfile,
} from '../mocks/seedData';
import type { AppSettings, AuthUser, ChatMessage, PendingConfirmation, UserProfile } from '../types';
import { mockGoogleSignIn, mockLogIn, mockSignUp } from '../services/authService';
import { deleteFileUri } from '../services/audioService';
import { appendConversationLogLine } from '../services/wikiService';
import { mockAssistantReply, mockSpeechToText } from '../services/llm';
import { buildHomeChatSourceCitation } from '../services/sourceCitation';
import { useRecordingsStore } from './useRecordingsStore';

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
  confirmAction: (id: string) => void;
  updateProfile: (p: Partial<UserProfile>) => void;
  patchSettings: (p: Partial<AppSettings>) => void;
  signUp: (input: Parameters<typeof mockSignUp>[0]) => ReturnType<typeof mockSignUp>;
  logIn: (email: string, password: string) => ReturnType<typeof mockLogIn>;
  logInWithGoogle: () => Promise<void>;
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
      messages: seedChatMessages,
      inputText: '',
      micPhase: 'idle',
      isSending: false,
      confirmations: seedConfirmations,
      profile: seedUserProfile,
      settings: seedAppSettings,
      onboardingComplete: false,
      doNotSaveNextHomeMessage: false,
      pendingVoiceClipUri: null,
      setInputText: (t) => set({ inputText: t }),
      setMicPhase: (p) => set({ micPhase: p }),
      setPendingVoiceClipUri: (uri) => set({ pendingVoiceClipUri: uri }),
      setDoNotSaveNextHomeMessage: (v) => set({ doNotSaveNextHomeMessage: v }),
      completeOnboarding: () => set({ onboardingComplete: true }),
      dismissConfirmation: (id) =>
        set({ confirmations: get().confirmations.filter((c) => c.id !== id) }),
      confirmAction: (id) =>
        set({ confirmations: get().confirmations.filter((c) => c.id !== id) }),
      updateProfile: (p) => set({ profile: { ...get().profile, ...p } }),
      patchSettings: (p) => set({ settings: { ...get().settings, ...p } }),
      signUp: (input) => {
        const result = mockSignUp(input);
        if (result.ok) {
          set({
            isAuthenticated: true,
            authUser: result.user,
            profile: {
              ...get().profile,
              name: result.user.name,
              email: result.user.email,
            },
          });
        }
        return result;
      },
      logIn: (email, password) => {
        const result = mockLogIn(email, password);
        if (result.ok) {
          set({
            isAuthenticated: true,
            authUser: result.user,
            profile: {
              ...get().profile,
              name: result.user.name,
              email: result.user.email,
            },
          });
        }
        return result;
      },
      logInWithGoogle: async () => {
        const user = await mockGoogleSignIn();
        set({
          isAuthenticated: true,
          authUser: user,
          profile: {
            ...get().profile,
            name: user.name,
            email: user.email,
          },
        });
      },
      logOut: () => {
        set({ isAuthenticated: false, authUser: null });
      },
      applyMockTranscription: async () => {
        const text = await mockSpeechToText(1200);
        set({ inputText: text, micPhase: 'idle' });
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
        const reply = await mockAssistantReply(text);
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
      partialize: (s) => ({
        isAuthenticated: s.isAuthenticated,
        authUser: s.authUser,
        onboardingComplete: s.onboardingComplete,
        profile: s.profile,
        settings: s.settings,
      }),
    },
  ),
);
