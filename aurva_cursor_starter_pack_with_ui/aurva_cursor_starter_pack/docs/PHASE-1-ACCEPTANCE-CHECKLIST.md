# Phase 1 Acceptance Checklist

## App shell

- [ ] Expo app runs.
- [ ] TypeScript works.
- [ ] Navigation works.
- [ ] UI is minimalist.

## Home

- [ ] Text input works.
- [ ] Mic button shows waveform state.
- [ ] Cancel resets recording.
- [ ] Tick creates editable mock transcript.
- [ ] Send returns mock LLM response.

## Meeting

- [ ] No live transcript by default.
- [ ] Record button works.
- [ ] Pause/resume works.
- [ ] Stop/end works.
- [ ] Transcribe meeting appears after stop.
- [ ] Timestamped transcript appears.
- [ ] Synthesize with LLM appears.
- [ ] Summary, bullets, tasks, wiki updates appear.

## History

- [ ] Date strip works.
- [ ] Selected date filters recordings.
- [ ] Timeline shows time and duration.
- [ ] Tap recording opens detail.

## People

- [ ] Known people show.
- [ ] Unidentified voices show.
- [ ] Tap unknown voice opens identify screen.
- [ ] Voice sample mock UI appears.
- [ ] User can add name/relationship/context.
- [ ] Saved person appears in People.
- [ ] Person profile shows related conversations.
- [ ] Click conversation opens detail.

## Settings

- [ ] Full sections exist.
- [ ] User Profile opens separately.
- [ ] User Profile has Save button.
- [ ] Optional wake voice exists but is off by default.
- [ ] Privacy and Memory settings exist.

## Architecture

- [ ] UI does not call APIs directly.
- [ ] Placeholder services exist.
- [ ] Types/interfaces exist.
- [ ] Mock data is separated from screens.
