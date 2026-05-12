# Aurva UI Reference and Rebuild Instructions for Cursor

## Important

The file `ui/aurva-complete-reference.jsx` is a **prototype reference**, not production code.

Cursor should not copy the whole file directly into the final React Native app. Instead, Cursor should rebuild the UI as clean React Native + Expo components using the product rules, architecture, and phase tasks in this package.

The current intended UI/UX includes the following decisions from the design discussion.

---

## Global Design

- Minimalist black/white interface.
- System fonts only.
- No gradients.
- No decorative colors.
- Functional colors only: red for danger, green for success/online, amber for warnings.
- App should feel like a quiet professional tool, not a toy.
- Onboarding should be simple and not overload the user.
- Custom wake voice must **not** be forced during onboarding.

---

## Main Screens

Required screens:

1. Home
2. Meeting Mode
3. Search
4. History
5. People
6. Tasks
7. Reminders
8. Dashboard
9. Projects
10. Settings

Use drawer navigation or a simple navigation shell.

---

## Home Screen

Home is the default screen.

It must include:

- Chat-like interface.
- Text input.
- Mic button.
- Quick action buttons: Today / Task / Notes / Meeting.
- Confirmation queue for AI-suggested actions.

### Home Mic Workflow

The mic workflow must behave like ChatGPT voice input:

1. User taps mic.
2. Waveform appears.
3. Cancel `×` and accept `✓` buttons appear.
4. If cancel is tapped, audio is discarded.
5. If tick is tapped, audio is sent to speech-to-text.
6. Converted text appears in the input box.
7. User can review/edit the text.
8. User presses send.
9. Text is sent to LLM analysis.

The app must not send unreviewed short voice commands directly to the LLM unless the user has explicitly enabled that behavior later.

---

## Meeting Mode

Meeting Mode should **not** show live transcript by default.

Correct workflow:

1. Record meeting.
2. Pause / resume.
3. Stop / end recording.
4. Audio is saved.
5. User taps `Transcribe meeting`.
6. Audio processing runs:
   - voice activity detection
   - human speech focus
   - noise/music reduction where possible
   - speaker diarization
   - timestamps
7. Full timestamped transcript is shown.
8. User taps `Synthesize with LLM`.
9. LLM produces:
   - summary
   - bullet points
   - meeting notes
   - action items/tasks
   - people updates
   - LLM Wiki updates

There are two separate workflows:

### Workflow A — Audio/Timestamp Workflow

Raw audio → saved audio file → voice filtering → diarization → timestamps → full transcript.

### Workflow B — LLM Synthesis Workflow

Full transcript → LLM synthesis → notes/tasks/people/memory → LLM Wiki update.

---

## History Screen

History should be date-based.

Required behavior:

- Calendar/date strip.
- Click a date.
- Show all recordings from that date.
- Display recordings as a timeline using time and duration.
- Click a recording.
- Open conversation detail.

Conversation detail includes:

- audio player
- transcript
- notes
- action buttons: save to Docs, add tasks, export PDF

---

## People Screen

People screen must support both known people and unknown voices.

### Known Person Profile

When user clicks a person:

- show name
- role/relationship
- topics discussed
- next action
- all conversations with this person
- clicking a conversation opens the conversation detail

### Unidentified Voice Flow

When diarization detects an unknown speaker:

1. Add the voice to `Unidentified voices`.
2. User can tap unknown voice.
3. User listens to a short voice sample.
4. User can open the source conversation.
5. User enters or speaks the person's name.
6. User enters relationship/context: colleague, professor, friend, client, where they know them from.
7. App creates/updates the person profile.
8. Voice sample is linked to that person for future recognition.

---

## Settings Screen

Settings should retain full professional sections. Do not reduce it to only a few toggles.

Required sections:

1. Account
2. User Profile
3. Google Account
4. Billing & Subscription
5. Connected Services
6. Assistant
7. Optional Voice Agent
8. Preferences
9. Feedback & Accessibility
10. Privacy & Security
11. Memory
12. About
13. Log Out

### User Profile

User Profile must be a separate clickable page/modal, not a long form directly on the main Settings page.

Fields:

- full name
- age
- date of birth
- work/role
- preferred language later
- Save button

### Optional Voice Agent

Custom wake voice should be optional and off by default.

It should include:

- enable custom wake voice
- assistant name, e.g. Arwa, David, Ahmad
- record wake voice sample
- test wake voice
- response mode:
  - speak aloud when phone is locked
  - show silently when app is open
  - never speak
  - ask each time

The app should learn the user's spoken wake command, not only rely on typed text.

---

## LLM Wiki and Memory UX

The UI should expose the idea that Aurva updates memory after user review/confirmation.

LLM output should produce:

- summary
- bullets
- tasks
- people updates
- project/topic updates
- wiki changes

User should be able to review before saving important memory updates.

---

## Confirmation Queue

Before changing external services, the app should ask for confirmation.

Examples:

- create Google Calendar event
- create Google Task
- save Google Doc
- update important memory

Buttons:

- Confirm
- Edit
- Ignore

---

## Phase 1 UI Acceptance Criteria

Phase 1 UI is acceptable when:

- Home mic workflow is shown.
- Meeting Mode follows record → stop → transcribe → synthesize.
- History shows date timeline and opens detail.
- People screen supports unidentified voices and person profiles.
- Settings has full professional sections.
- User Profile opens separately and saves local state.
- Optional custom wake voice is in Settings and off by default.
- No real APIs are required yet; mock data is acceptable.

