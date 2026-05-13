import type { AppSettings, UserProfile } from '../types';

/**
 * Factory defaults. These are not mock content — they're the initial values a
 * new account starts with before the user customises Settings or fills in
 * their profile.
 */

export const seedUserProfile: UserProfile = {};

export const seedAppSettings: AppSettings = {
  wakeVoiceEnabled: false,
  assistantName: 'Aurva',
  speakWhenLocked: false,
  silentWhenAppOpen: true,
  requireConfirmationForActions: true,
  privateMode: false,
  hidePrivateFromHistory: false,
  retentionDays: 365,
  speechLanguage: 'en-US',
  llmMode: 'online',
};
