import type {
  AppSettings,
  ChatMessage,
  PendingConfirmation,
  Person,
  ProjectMock,
  Recording,
  ReminderMock,
  TaskMock,
  TranscriptSegment,
  UnidentifiedVoice,
  UserProfile,
} from '../types';

export const seedUserProfile: UserProfile = {
  name: 'Kaunas',
  role: 'KTU Researcher',
  preferredLanguage: 'English',
};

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

export const seedChatMessages: ChatMessage[] = [
  {
    id: 'm1',
    role: 'user',
    text: 'Summarize my last meeting with Prof. David.',
    timeLabel: '09:41',
  },
  {
    id: 'm2',
    role: 'assistant',
    text:
      'Meeting with Prof. David — May 6 (42 min)\n\n• Discussed thesis chapter 3 structure\n• Add cross-lingual validation (MODMA vs E-DAIC)\n• Action: Send revised outline by Friday\n• Next meeting: May 14 at 10am',
    timeLabel: '09:41',
  },
];

export const seedConfirmations: PendingConfirmation[] = [
  {
    id: 'c1',
    title: 'Create calendar event',
    detail: 'Next meeting with Prof. David — May 14, 10:00',
    kind: 'calendar',
    localApply: {
      kind: 'calendar',
      title: 'Next meeting with Prof. David',
      startTimeLabel: 'May 14',
      endTimeLabel: '10:00',
    },
  },
];

const today = '2026-05-12';

const r1Transcript: TranscriptSegment[] = [
  {
    id: 'tr1',
    startTime: '00:00',
    endTime: '00:08',
    speakerId: 'you',
    speakerLabel: 'You',
    text: 'Good morning Professor, thanks for making the time.',
  },
  {
    id: 'tr2',
    startTime: '00:08',
    endTime: '00:22',
    speakerId: 'p1',
    speakerLabel: 'Prof. David',
    text: "Let's go through your chapter three draft.",
  },
  {
    id: 'tr3',
    startTime: '00:22',
    endTime: '00:35',
    speakerId: 'you',
    speakerLabel: 'You',
    text: "I'll send the revised outline by Friday.",
  },
];

export const seedRecordings: Recording[] = [
  {
    id: 'r1',
    title: 'Meeting with Prof. David',
    type: 'meeting',
    dateKey: today,
    dateLabel: 'Today',
    startTime: '09:38',
    durationSeconds: 42 * 60,
    peopleIds: ['p1'],
    tags: ['#thesis', '#meeting'],
    summary: 'Thesis chapter 3 structure, cross-lingual validation',
    transcript: r1Transcript,
    notes:
      '• Thesis chapter 3 needs restructuring\n• Add cross-lingual validation\n• Action: Send revised outline by Friday',
    processingStatus: 'saved_to_memory',
  },
  {
    id: 'r2',
    title: 'Conversation with Sam',
    type: 'conversation',
    dateKey: '2026-05-11',
    dateLabel: 'Yesterday',
    startTime: '15:12',
    durationSeconds: 18 * 60,
    peopleIds: ['p2'],
    tags: ['#paper', '#conference'],
    summary: 'Conference planning, paper submission deadline',
    processingStatus: 'saved_to_memory',
  },
  {
    id: 'r3',
    title: 'Personal note',
    type: 'note',
    dateKey: '2026-05-05',
    dateLabel: 'May 5',
    startTime: '11:00',
    durationSeconds: 120,
    peopleIds: [],
    tags: ['#personal'],
    summary: 'Buy soap, call dentist, review MODMA',
    processingStatus: 'saved_to_memory',
  },
];

export const seedPeople: Person[] = [
  {
    id: 'p1',
    name: 'Prof. David',
    role: 'Thesis Supervisor',
    relationship: 'Academic',
    topics: ['Thesis', 'Signal Processing'],
    lastSeen: 'Today',
    conversationIds: ['r1'],
    nextAction: 'Send revised outline',
  },
  {
    id: 'p2',
    name: 'Sam',
    role: 'Colleague',
    topics: ['Conference', 'ICASSP'],
    lastSeen: 'Yesterday',
    conversationIds: ['r2'],
    nextAction: 'Plan review session',
  },
];

export const seedUnknownVoices: UnidentifiedVoice[] = [
  {
    id: 'u1',
    label: 'Speaker B — Meeting r1',
    recordingId: 'r1',
    status: 'unreviewed',
    suggestedContext: 'Heard during thesis meeting',
  },
];

export const seedTasks: TaskMock[] = [
  { id: 't1', title: 'Send revised thesis outline', dueLabel: 'May 16', done: false, source: 'Prof. David' },
  { id: 't2', title: 'Plan review session with Sam', dueLabel: 'May 13', done: false, source: 'Sam' },
];

export const seedReminders: ReminderMock[] = [
  { id: 'rm1', title: 'Take medicine', timeLabel: '08:00', enabled: true },
  { id: 'rm2', title: 'Drink water', timeLabel: '12:00', enabled: true },
];

export const seedProjects: ProjectMock[] = [
  { id: 'pr1', name: 'Thesis — Chapter 3', lastActivity: 'Today', recordingCount: 4 },
  { id: 'pr2', name: 'ICASSP paper', lastActivity: 'Yesterday', recordingCount: 2 },
];
