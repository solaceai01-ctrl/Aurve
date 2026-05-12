# Aurva — Cursor Phase Prompts

Use this file after you have copied the Aurva starter package and UI reference into your Cursor project.

Important rule:
Do not ask Cursor to build the whole app in one go. Use Plan Mode first, then build one phase at a time.

---

## 0. First message to Cursor Plan Mode

Paste this first.

```text
You are helping me build Aurva, a minimalist personal AI memory assistant.

I have provided:
- AGENTS.md
- docs/ project specification files
- UI reference file in ui/aurva-complete-reference.jsx

Important:
Use the UI file as a visual and workflow reference only.
Do not copy it as final production code.
Rebuild the app cleanly in React Native + Expo with TypeScript.

Core product flow:
1. User records short voice command or meeting audio.
2. Audio is saved safely.
3. For meetings, no live transcript by default.
4. User stops recording.
5. User clicks Transcribe Meeting.
6. Transcript is generated with timestamps and speaker labels.
7. Transcript is sent to LLM.
8. LLM returns summary, bullet points, tasks, people updates, and LLM Wiki updates.
9. User confirms actions before Calendar/Tasks/Docs are changed.
10. Data appears in History, People, Projects, and Settings.

I want you to work in PLAN MODE first.
Do not write code yet.

Please inspect the project files and create a careful implementation plan for Phase 1 only.

Phase 1 goal:
Build a clean Expo React Native app skeleton with mock data and working UI flows:
- Home
- Meeting Mode
- History
- People
- Tasks
- Reminders
- Dashboard
- Projects
- Settings
- Side drawer navigation
- mock data only
- no real Google APIs yet
- no real transcription yet
- no real LLM calls yet

The plan must include:
1. project structure
2. screens/components to create
3. stores/state approach
4. TypeScript types
5. mock data files
6. service placeholder files
7. testing/acceptance checklist
8. risks or unclear points

After you give the plan, wait for my approval before coding.
```

---

## 1. After Cursor gives the plan

If the plan looks good, paste this:

```text
I approve the Phase 1 plan.

Now implement Phase 1 only.

Rules:
- Do not implement real APIs.
- Do not add backend yet.
- Use mock data.
- Keep UI minimalist.
- Use the UI reference only as a guide.
- Keep code modular.
- Do not put all screens in one file.
- Create reusable components where appropriate.
- Add TypeScript types for Conversation, Person, Recording, Task, Reminder, Project, UserProfile, UnidentifiedVoice, and WikiUpdate.
- Add placeholder service files with TODOs.

When finished, summarize what files you created and how I can run/test it.
```

---

## 2. Phase 1 acceptance check

After Cursor finishes Phase 1, paste this:

```text
Review the Phase 1 implementation against these acceptance criteria:

- App runs with npx expo start.
- Side drawer navigation works.
- Home screen has chat input and ChatGPT-like mic workflow:
  mic → waveform → cancel/tick → editable text → send.
- Meeting Mode has:
  Record meeting → Pause/Resume → Stop/End → Transcribe Meeting → Synthesize with LLM.
- Meeting Mode does NOT show live transcript by default.
- History shows date-based timeline recordings with time and duration.
- Clicking a History recording opens conversation detail.
- People screen shows known people and unidentified voices.
- Clicking an unidentified voice opens a voice-identification flow.
- Person profile shows all conversations with that person.
- Clicking a person conversation opens conversation detail.
- Settings has full professional sections.
- User Profile opens separately and has Save button.
- Optional wake voice is in Settings, not forced in onboarding.
- No real API keys are hardcoded.
- Services are placeholders only.

If anything is missing, fix it.
```

---

## 3. Phase 2 prompt — local recording workflow

Use this only after Phase 1 works.

```text
Now plan Phase 2: local audio recording workflow.

Use Plan Mode first. Do not code yet.

Goal:
Implement real local recording behavior for Home short voice input and Meeting Mode.

Requirements:
- Home mic:
  tap mic → start short recording
  show waveform/recording state
  cancel deletes temporary audio
  tick accepts audio
  accepted audio becomes pending for speech-to-text later
  for now, use mock transcription text after tick

- Meeting Mode:
  Record meeting
  Pause/Resume
  Stop/End
  Save audio file locally
  Show saved recording metadata
  Show Transcribe Meeting button after stop
  For now, Transcribe Meeting returns mock timestamped transcript

Technical:
- Use Expo audio package recommended by current Expo docs.
- Use file-system storage for local audio paths.
- Do not add cloud transcription yet.
- Keep service logic inside audioService.
- Update types if needed.
- Add error handling for microphone permission denied.

Create a plan first and wait for approval.
```

---

## 4. Phase 3 prompt — transcription service

```text
Now plan Phase 3: transcription service integration.

Use Plan Mode first. Do not code yet.

Goal:
Add a transcription service layer that can later connect to Google Cloud Speech-to-Text or another STT backend.

Requirements:
- Do not put secret API keys in the mobile app.
- Mobile app should call our backend endpoint, not Google STT directly.
- Create transcriptionService with typed functions:
  transcribeRecording(recordingId)
  transcribeAudioFile(fileUri)
  getTranscriptionStatus(jobId)
- Transcript must support:
  speaker labels
  timestamps
  confidence score if available
  segments
- Add mock backend mode first.
- UI should show processing status:
  audio saved → voice filtered → speakers separated → transcript ready

Create a plan first and wait for approval.
```

---

## 5. Phase 4 prompt — LLM synthesis

```text
Now plan Phase 4: LLM synthesis pipeline.

Use Plan Mode first. Do not code yet.

Goal:
After transcript is ready, send it to an LLM service and receive structured synthesis.

The LLM output must include:
- short summary
- bullet points
- decisions
- action items/tasks
- possible calendar events
- people mentioned
- unidentified speakers
- project/topic tags
- suggested LLM Wiki updates
- source references to transcript timestamps

Important:
LLM must return structured JSON, not only plain text.
Actions must require user confirmation before writing to Calendar/Tasks/Docs.

Create:
- llmService
- intentRouter
- confirmationQueue store
- mock LLM response first

Create a plan first and wait for approval.
```

---

## 6. Phase 5 prompt — LLM Wiki memory

```text
Now plan Phase 5: LLM Wiki memory system.

Use Plan Mode first. Do not code yet.

Goal:
Implement the LLM Wiki memory structure locally first, then prepare it for Google Drive sync later.

Wiki structure:
/Aurva Wiki/
  index.md
  log.md
  /people/
  /meetings/
  /topics/
  /projects/
  /tasks/

Requirements:
- Create wikiService with read/write/update functions.
- Create markdown pages from transcript synthesis.
- Update existing person/topic/project pages without duplicates.
- Log every conversation in log.md.
- Store source references to transcript timestamps.
- User should be able to review suggested memory updates before saving.

Use local mock storage first.
Do not connect Google Drive yet.

Create a plan first and wait for approval.
```

---

## 7. Phase 6 prompt — Google integrations

```text
Now plan Phase 6: Google integrations.

Use Plan Mode first. Do not code yet.

Goal:
Connect Google services after the local app flows are stable.

Services:
- Google OAuth
- Google Drive for LLM Wiki and transcript storage
- Google Docs for meeting notes
- Google Calendar for confirmed events
- Google Tasks for confirmed tasks
- Gmail later, optional

Rules:
- No secrets hardcoded in the app.
- Use secure token storage.
- Use confirmation queue before creating events/tasks/docs.
- User can disconnect each service in Settings.
- Add .env.example only.
- Sensitive backend secrets stay on backend, not in the mobile app.

Create a plan first and wait for approval.
```

---

## 8. Phase 7 prompt — privacy, corrections, and polish

```text
Now plan Phase 7: privacy, memory correction, and polish.

Use Plan Mode first. Do not code yet.

Add:
- private mode
- do not save this conversation
- delete audio but keep transcript
- delete transcript but keep summary
- export all data as ZIP
- review old conversations
- merge duplicate people
- rename speaker
- mark memory as wrong
- source-backed answers
- onboarding polish
- error states
- empty states
- loading states

Create a plan first and wait for approval.
```

---

## Cursor working rule

For every phase, make Cursor do this:

```text
First inspect current code.
Then explain what needs to change.
Then create a short plan.
Wait for approval.
Then implement only the approved phase.
After implementation, run type checks or explain how I can run them.
```
