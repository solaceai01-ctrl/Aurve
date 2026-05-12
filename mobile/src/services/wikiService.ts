/**
 * Local LLM Wiki / memory tree (Phase 5). Mirrors `/Aurva Wiki/` layout for future Drive sync.
 * Uses app documents when available; falls back to in-memory storage on web.
 */
import {
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
  readAsStringAsync,
  readDirectoryAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy';
import type {
  LlmStructuredSynthesis,
  TranscriptSegment,
  TranscriptSourceRef,
  WikiMemoryProposalPayload,
  WikiUpdateResult,
} from '../types';
import { ensureAurvaDirectory } from './audioService';

const SUBDIRS = ['people', 'meetings', 'topics', 'projects', 'tasks'] as const;

const memoryStore = new Map<string, string>();

function usesDisk(): boolean {
  return documentDirectory != null && documentDirectory.length > 0;
}

async function wikiRootUri(): Promise<string | null> {
  if (!usesDisk()) return null;
  await ensureAurvaDirectory();
  const dd = documentDirectory as string;
  return `${dd}aurva/Aurva Wiki/`;
}

function normalizeRelPath(rel: string): string {
  return rel.replace(/^\/+/, '').replace(/\\/g, '/');
}

export async function ensureWikiLayout(): Promise<WikiUpdateResult> {
  if (!usesDisk()) {
    seedMemoryIfEmpty();
    return { applied: true, message: 'Wiki layout ready (in-memory).' };
  }
  const root = await wikiRootUri();
  if (!root) return { applied: false, message: 'No document directory.' };
  const info = await getInfoAsync(root);
  if (!info.exists) {
    await makeDirectoryAsync(root, { intermediates: true });
  }
  for (const d of SUBDIRS) {
    const p = `${root}${d}/`;
    const di = await getInfoAsync(p);
    if (!di.exists) {
      await makeDirectoryAsync(p, { intermediates: true });
    }
  }
  await seedIndexAndLogIfMissing(root);
  return { applied: true, message: 'Wiki layout ready on disk.' };
}

function seedMemoryIfEmpty(): void {
  if (memoryStore.size > 0) return;
  memoryStore.set(
    'index.md',
    [
      '# Aurva Wiki (local mock)',
      '',
      'This in-memory tree is used when no `documentDirectory` exists (e.g. web).',
      '',
      '- [log](log.md)',
      '- people/',
      '- meetings/',
      '- topics/',
      '- projects/',
      '- tasks/',
      '',
    ].join('\n'),
  );
  memoryStore.set(
    'log.md',
    [
      '# log',
      '',
      'Chronological conversation log (local mock).',
      '',
      '---',
      '',
    ].join('\n'),
  );
}

async function seedIndexAndLogIfMissing(root: string): Promise<void> {
  const indexPath = `${root}index.md`;
  const logPath = `${root}log.md`;
  const i = await getInfoAsync(indexPath);
  if (!i.exists) {
    await writeAsStringAsync(
      indexPath,
      [
        '# Aurva Wiki',
        '',
        'Local markdown mirror of the planned Google Drive layout (Phase 6).',
        '',
        '- [Conversation log](log.md)',
        '- `people/` — profiles and mentions',
        '- `meetings/` — notes from recordings',
        '- `topics/` — themes and confirmed memory',
        '- `projects/` — project tags',
        '- `tasks/` — task stubs from synthesis',
        '',
      ].join('\n'),
    );
  }
  const l = await getInfoAsync(logPath);
  if (!l.exists) {
    await writeAsStringAsync(
      logPath,
      ['# log', '', 'Chronological conversation log.', '', '---', ''].join('\n'),
    );
  }
}

async function writePageRel(rel: string, content: string): Promise<void> {
  const key = normalizeRelPath(rel);
  if (!usesDisk()) {
    seedMemoryIfEmpty();
    memoryStore.set(key, content);
    return;
  }
  const root = await wikiRootUri();
  if (!root) throw new Error('Wiki root unavailable.');
  const full = `${root}${key}`;
  const parent = full.substring(0, full.lastIndexOf('/'));
  if (parent.length > root.length) {
    const pi = await getInfoAsync(parent);
    if (!pi.exists) {
      await makeDirectoryAsync(parent, { intermediates: true });
    }
  }
  await writeAsStringAsync(full, content);
}

async function readPageRel(rel: string): Promise<string | null> {
  const key = normalizeRelPath(rel);
  if (!usesDisk()) {
    seedMemoryIfEmpty();
    return memoryStore.has(key) ? memoryStore.get(key)! : null;
  }
  const root = await wikiRootUri();
  if (!root) return null;
  const full = `${root}${key}`;
  const info = await getInfoAsync(full);
  if (!info.exists) return null;
  return readAsStringAsync(full);
}

export function wikiStorageMode(): 'disk' | 'memory' {
  return usesDisk() ? 'disk' : 'memory';
}

export async function readWikiPage(relativePath: string): Promise<string | null> {
  await ensureWikiLayout();
  return readPageRel(relativePath);
}

export async function writeWikiPage(relativePath: string, content: string): Promise<WikiUpdateResult> {
  await ensureWikiLayout();
  await writePageRel(relativePath, content);
  return { applied: true, message: `Wrote ${relativePath}` };
}

function formatRefsLine(refs: TranscriptSourceRef[]): string {
  if (!refs.length) return '_no segment refs_';
  return refs
    .map((r) => {
      const t = r.startTime ? `@${r.startTime}` : '';
      const sp = r.speakerLabel ? ` (${r.speakerLabel})` : '';
      return `\`${r.segmentId}\`${t}${sp}`;
    })
    .join(', ');
}

function mergeBulletsUnderSection(markdown: string, sectionHeading: string, newBullets: string[]): string {
  const headingLine = `## ${sectionHeading}`;
  const lines = markdown.length ? markdown.split('\n') : [];
  const idx = lines.findIndex((l) => l.trim() === headingLine);
  if (idx === -1) {
    const base = markdown.trimEnd();
    const block = newBullets.map((b) => `- ${b}`).join('\n');
    return `${base}\n\n${headingLine}\n${block}\n`;
  }
  const existingLower = new Set<string>();
  let end = idx + 1;
  for (; end < lines.length; end++) {
    const line = lines[end];
    if (line.startsWith('## ')) break;
    if (line.startsWith('- ')) {
      existingLower.add(line.slice(2).trim().toLowerCase());
    }
  }
  const toAdd = newBullets.filter((b) => !existingLower.has(b.trim().toLowerCase()));
  if (!toAdd.length) return markdown;
  const insertLines = toAdd.map((b) => `- ${b}`);
  const next = [...lines.slice(0, end), ...insertLines, ...lines.slice(end)];
  return next.join('\n');
}

export async function appendConversationLogLine(line: string): Promise<WikiUpdateResult> {
  await ensureWikiLayout();
  const rel = 'log.md';
  const prev = (await readPageRel(rel)) ?? '';
  const stamp = new Date().toISOString();
  const entry = `- **${stamp}** — ${line}\n`;
  const merged = prev.trimEnd() + '\n' + entry;
  await writePageRel(rel, merged);
  return { applied: true, message: 'Logged conversation line.' };
}

function slugify(name: string): string {
  const s = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s.length ? s : 'unknown';
}

export async function applyWikiMemoryProposal(input: {
  proposal: WikiMemoryProposalPayload;
}): Promise<WikiUpdateResult> {
  await ensureWikiLayout();
  const { proposal } = input;
  const rec = proposal.recordingSessionId ?? 'unknown_session';
  const bullet = `**${proposal.title}** (proposal \`${proposal.proposalId}\`, recording \`${rec}\`): ${proposal.body} — _Sources:_ ${formatRefsLine(proposal.sourceRefs)}`;
  const rel = 'topics/confirmed-memory.md';
  const cur = (await readPageRel(rel)) ?? `# Confirmed memory\n\nMerged after user confirmation.\n`;
  const next = mergeBulletsUnderSection(cur, 'Applied proposals', [bullet]);
  await writePageRel(rel, next);
  await appendConversationLogLine(
    `Wiki memory confirmed — proposal \`${proposal.proposalId}\` for recording \`${rec}\` — ${proposal.title}`,
  );
  return { applied: true, message: 'Memory saved to local wiki.' };
}

export async function saveMeetingWikiSnapshot(input: {
  sessionId: string;
  segments: TranscriptSegment[];
  synthesis: LlmStructuredSynthesis;
}): Promise<WikiUpdateResult> {
  await ensureWikiLayout();
  const { sessionId, segments, synthesis } = input;
  const meetingPath = `meetings/${sessionId}.md`;
  const transcriptBlock = segments
    .map(
      (s) =>
        `- **${s.startTime}**${s.endTime ? `–${s.endTime}` : ''} _${s.speakerLabel}_ (\`${s.id}\`)${typeof s.confidence === 'number' ? ` conf ${(s.confidence * 100).toFixed(0)}%` : ''}: ${s.text}`,
    )
    .join('\n');
  const body = [
    `# Meeting ${sessionId}`,
    '',
    '## Summary',
    '',
    synthesis.summary,
    '',
    '## Decisions',
    '',
    ...synthesis.decisions.map((d) => `- ${d}`),
    '',
    '## Bullet points',
    '',
    ...synthesis.bulletPoints.map((b) => `- ${b}`),
    '',
    '## Transcript (source)',
    '',
    transcriptBlock,
    '',
    '## Project tags',
    '',
    synthesis.projectTags.map((t) => `- ${t}`).join('\n') || '- _none_',
    '',
  ].join('\n');
  await writePageRel(meetingPath, body);

  const stamp = new Date().toISOString().slice(0, 10);
  for (const p of synthesis.peopleMentioned) {
    const slug = slugify(p.name);
    const rel = `people/${slug}.md`;
    const cur = (await readPageRel(rel)) ?? `# ${p.name}\n\n## Mentions\n`;
    const line = `${stamp} — meeting \`${sessionId}\`${p.roleHint ? ` — _${p.roleHint}_` : ''} — _Refs:_ ${formatRefsLine(p.sourceRefs)}`;
    const next = mergeBulletsUnderSection(cur, 'Mentions', [line]);
    await writePageRel(rel, next);
  }

  for (const tag of synthesis.projectTags) {
    const slug = slugify(tag);
    for (const folder of ['projects', 'topics'] as const) {
      const rel = `${folder}/${slug}.md`;
      const cur =
        (await readPageRel(rel)) ??
        `# ${tag}\n\n## Mentions\n\n_Auto-created from meeting ${sessionId}._\n`;
      const line = `${stamp} — meeting \`${sessionId}\` — summary: _${synthesis.summary.slice(0, 120)}${synthesis.summary.length > 120 ? '…' : ''}_`;
      const next = mergeBulletsUnderSection(cur, 'Mentions', [line]);
      await writePageRel(rel, next);
    }
  }

  for (const t of synthesis.actionItems) {
    const rel = 'tasks/from-synthesis.md';
    const cur = (await readPageRel(rel)) ?? `# Tasks (suggested)\n\n## Open\n`;
    const line = `${stamp} — \`${sessionId}\` — **${t.title}**${t.dueHint ? ` — due _${t.dueHint}_` : ''} — _Refs:_ ${formatRefsLine(t.sourceRefs)}`;
    const next = mergeBulletsUnderSection(cur, 'Open', [line]);
    await writePageRel(rel, next);
  }

  await appendConversationLogLine(`Meeting wiki snapshot — \`${sessionId}\` — saved markdown + mentions merge`);
  return { applied: true, message: `Saved ${meetingPath} and updated people/topics/projects.` };
}

export async function listWikiRelativePaths(): Promise<string[]> {
  await ensureWikiLayout();
  if (!usesDisk()) {
    seedMemoryIfEmpty();
    return Array.from(memoryStore.keys()).sort();
  }
  const root = await wikiRootUri();
  if (!root) return [];
  const out: string[] = [];
  async function walk(dir: string, prefix: string): Promise<void> {
    const dirUri = dir.endsWith('/') ? dir : `${dir}/`;
    const entries = await readDirectoryAsync(dirUri);
    for (const name of entries) {
      const childPath = `${dirUri}${name}`;
      const info = await getInfoAsync(childPath);
      const rel = `${prefix}${name}`;
      if (info.isDirectory) {
        await walk(`${childPath}/`, `${rel}/`);
      } else {
        out.push(rel);
      }
    }
  }
  await walk(root, '');
  return out.sort();
}

export async function wikiOverviewText(): Promise<{ mode: 'disk' | 'memory'; index: string; logTail: string }> {
  await ensureWikiLayout();
  const mode = wikiStorageMode();
  const index = (await readWikiPage('index.md')) ?? '';
  const log = (await readWikiPage('log.md')) ?? '';
  const tail = log.split('\n').slice(-24).join('\n');
  return { mode, index, logTail: tail };
}
