# LLM Wiki Specification

Aurva should not only store raw transcripts. It should compile memory into a structured markdown wiki.

## Folder structure

```text
/Aurva Wiki/
  index.md
  log.md

  /people/
    prof-david.md
    sam.md
    unknown-voice-a.md

  /meetings/
    2026-05-12-thesis-discussion.md

  /topics/
    thesis.md
    acoustic-biomarkers.md

  /projects/
    thesis.md
    paper.md
    personal.md

  /tasks/
    followups.md
    shopping.md
    reminders.md

  /settings/
    user-profile.md
    voice-agent.md
    privacy.md
```

## LLM synthesis output

LLM should return structured JSON first.

```json
{
  "summary": "",
  "bullet_points": [],
  "decisions": [],
  "tasks": [],
  "calendar_suggestions": [],
  "people_updates": [],
  "unidentified_speakers": [],
  "topic_updates": [],
  "wiki_update_plan": []
}
```

## Source-backed answers

Any answer from memory should include a source:

```text
Source: Conversation with Sam, May 11, 15:12
```
