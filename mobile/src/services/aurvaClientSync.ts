import type { Person, Recording, ReminderMock, TaskMock, UnidentifiedVoice, AppSettings, UserProfile } from '../types';
import { getExpoPublicApiBase } from '../config/publicEnv';
import { syncPullAurva, syncPushAurva } from './remoteAurvaAuth';
import { useAppStore } from '../stores/useAppStore';
import { useRecordingsStore } from '../stores/useRecordingsStore';
import { usePeopleStore } from '../stores/usePeopleStore';
import { useLocalConfirmedActionsStore } from '../stores/useLocalConfirmedActionsStore';

const SCOPE_RECORDINGS = 'recordings';
const SCOPE_PEOPLE = 'people';
const SCOPE_APP = 'app';
const SCOPE_LOCAL_ACTIONS = 'localActions';

type SyncEnvelope<T> = { updatedAt: string; data: T };

function wrap<T>(data: T): SyncEnvelope<T> {
  return { updatedAt: new Date().toISOString(), data };
}

function unwrap<T>(raw: unknown): SyncEnvelope<T> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.updatedAt !== 'string' || !o.updatedAt.trim()) return null;
  if (!('data' in o)) return null;
  return { updatedAt: o.updatedAt.trim(), data: o.data as T };
}

function shouldApplyScope(scope: string, updatedAt: string): boolean {
  const seen = useAppStore.getState().syncLastRemoteSeenAt[scope] ?? '';
  return updatedAt > seen;
}

function markScopeSeen(scope: string, updatedAt: string): void {
  useAppStore.getState().mergeSyncLastRemoteSeenAt({ [scope]: updatedAt });
}

function pickRicherTranscript(a?: Recording['transcript'], b?: Recording['transcript']): Recording['transcript'] {
  const la = a?.length ?? 0;
  const lb = b?.length ?? 0;
  if (lb > la) return b;
  if (la > 0) return a;
  return b ?? a;
}

function mergeRecordingRow(local: Recording, remote: Recording): Recording {
  return {
    ...local,
    ...remote,
    transcript: pickRicherTranscript(local.transcript, remote.transcript),
    summary: remote.summary?.trim() ? remote.summary : local.summary,
  };
}

function mergePersonRow(local: Person, remote: Person): Person {
  return {
    ...local,
    ...remote,
    conversationIds: [...new Set([...local.conversationIds, ...remote.conversationIds])],
    topics: [...new Set([...local.topics, ...remote.topics])],
    voiceSampleIds: [...new Set([...(local.voiceSampleIds ?? []), ...(remote.voiceSampleIds ?? [])])],
  };
}

function mergeById<T extends { id: string }>(local: T[], remote: T[], merge: (a: T, b: T) => T): T[] {
  const m = new Map(local.map((x) => [x.id, x]));
  for (const r of remote) {
    const ex = m.get(r.id);
    m.set(r.id, ex ? merge(ex, r) : r);
  }
  return [...m.values()];
}

function applyRecordingsScope(data: unknown): void {
  if (!Array.isArray(data)) return;
  const incoming = data as Recording[];
  const local = useRecordingsStore.getState().recordings;
  const merged = mergeById(local, incoming, mergeRecordingRow);
  useRecordingsStore.setState({ recordings: merged });
}

function applyPeopleScope(data: unknown): void {
  if (!data || typeof data !== 'object') return;
  const o = data as { people?: Person[]; unknownVoices?: UnidentifiedVoice[] };
  const localP = usePeopleStore.getState().people;
  const localU = usePeopleStore.getState().unknownVoices;
  const rp = Array.isArray(o.people) ? o.people : [];
  const ru = Array.isArray(o.unknownVoices) ? o.unknownVoices : [];
  const people = mergeById(localP, rp, mergePersonRow);
  const unknownVoices = mergeById(localU, ru, (a, b) => ({ ...a, ...b }));
  usePeopleStore.setState({ people, unknownVoices });
}

function applyAppScope(data: unknown): void {
  if (!data || typeof data !== 'object') return;
  const o = data as { profile?: UserProfile; settings?: AppSettings; onboardingComplete?: boolean };
  const cur = useAppStore.getState();
  useAppStore.setState({
    profile: o.profile ? { ...cur.profile, ...o.profile } : cur.profile,
    settings: o.settings ? { ...cur.settings, ...o.settings } : cur.settings,
    onboardingComplete: cur.onboardingComplete || Boolean(o.onboardingComplete),
  });
}

function applyLocalActionsScope(data: unknown): void {
  if (!data || typeof data !== 'object') return;
  const o = data as { tasks?: TaskMock[]; calendarReminders?: ReminderMock[] };
  const cur = useLocalConfirmedActionsStore.getState();
  const tasks = mergeById(cur.tasks, Array.isArray(o.tasks) ? o.tasks : [], (_a, b) => b);
  const calendarReminders = mergeById(
    cur.calendarReminders,
    Array.isArray(o.calendarReminders) ? o.calendarReminders : [],
    (_a, b) => b,
  );
  useLocalConfirmedActionsStore.setState({ tasks, calendarReminders });
}

function applyScopePayload(scope: string, payload: unknown): void {
  const w = unwrap(payload);
  if (!w) return;
  if (!shouldApplyScope(scope, w.updatedAt)) return;
  switch (scope) {
    case SCOPE_RECORDINGS:
      applyRecordingsScope(w.data);
      break;
    case SCOPE_PEOPLE:
      applyPeopleScope(w.data);
      break;
    case SCOPE_APP:
      applyAppScope(w.data);
      break;
    case SCOPE_LOCAL_ACTIONS:
      applyLocalActionsScope(w.data);
      break;
    default:
      return;
  }
  markScopeSeen(scope, w.updatedAt);
}

function buildPushScopes(): Record<string, unknown> {
  const recordings = useRecordingsStore.getState().recordings;
  const { people, unknownVoices } = usePeopleStore.getState();
  const { profile, settings, onboardingComplete } = useAppStore.getState();
  const { tasks, calendarReminders } = useLocalConfirmedActionsStore.getState();
  return {
    [SCOPE_RECORDINGS]: wrap(recordings),
    [SCOPE_PEOPLE]: wrap({ people, unknownVoices }),
    [SCOPE_APP]: wrap({ profile, settings, onboardingComplete }),
    [SCOPE_LOCAL_ACTIONS]: wrap({ tasks, calendarReminders }),
  };
}

/**
 * Pulls server scopes, merges into local stores (union-by-id where applicable), then pushes merged state.
 * Requires API base URL and a valid Aurva JWT.
 */
export async function runAurvaFullSync(aurvaJwt: string): Promise<void> {
  if (!getExpoPublicApiBase()) return;
  const remoteScopes = await syncPullAurva(aurvaJwt);
  for (const [scope, payload] of Object.entries(remoteScopes)) {
    applyScopePayload(scope, payload);
  }
  await syncPushAurva(aurvaJwt, buildPushScopes());
}
