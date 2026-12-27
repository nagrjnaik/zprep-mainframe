import rawBundle from './studyContent.json';
import type {
  Flashcard,
  McqQuestion,
  ModuleId,
  QuickNote,
  StudyContentBundle,
  StudyModule,
} from '@/types/app';

export const STUDY_BUNDLE = rawBundle as unknown as StudyContentBundle;

export const MODULES: StudyModule[] = [...STUDY_BUNDLE.modules].sort((a, b) => a.order - b.order);
export const ALL_NOTES: QuickNote[] = STUDY_BUNDLE.quickNotes;
export const ALL_FLASHCARDS: Flashcard[] = STUDY_BUNDLE.flashcards;
export const ALL_MCQS: McqQuestion[] = STUDY_BUNDLE.mcqs;

const MODULE_MAP = new Map<ModuleId, StudyModule>(MODULES.map((m) => [m.id, m]));
const NOTES_BY_MODULE = new Map<ModuleId, QuickNote[]>();
const CARDS_BY_MODULE = new Map<ModuleId, Flashcard[]>();
const MCQS_BY_MODULE = new Map<ModuleId, McqQuestion[]>();

for (const m of MODULES) {
  NOTES_BY_MODULE.set(m.id, ALL_NOTES.filter((n) => n.moduleId === m.id));
  CARDS_BY_MODULE.set(m.id, ALL_FLASHCARDS.filter((f) => f.moduleId === m.id));
  MCQS_BY_MODULE.set(m.id, ALL_MCQS.filter((q) => q.moduleId === m.id));
}

export function getModuleById(id: ModuleId): StudyModule {
  return MODULE_MAP.get(id) ?? MODULES[0];
}

export function isValidModuleId(value: string | undefined): value is ModuleId {
  if (!value) return false;
  return MODULE_MAP.has(value as ModuleId);
}

export function getNotesForModule(moduleId: ModuleId | 'all'): QuickNote[] {
  if (moduleId === 'all') return ALL_NOTES;
  return NOTES_BY_MODULE.get(moduleId) ?? [];
}

export function getFlashcardsForModule(moduleId: ModuleId | 'all'): Flashcard[] {
  if (moduleId === 'all') return ALL_FLASHCARDS;
  return CARDS_BY_MODULE.get(moduleId) ?? [];
}

export function getMcqsForModule(moduleId: ModuleId | 'all'): McqQuestion[] {
  if (moduleId === 'all') return ALL_MCQS;
  return MCQS_BY_MODULE.get(moduleId) ?? [];
}

export function searchNotes(items: QuickNote[], query: string): QuickNote[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((n) => {
    if (n.title.toLowerCase().includes(q)) return true;
    if (n.summary.toLowerCase().includes(q)) return true;
    if (n.howItWorks?.toLowerCase().includes(q)) return true;
    if (n.subtopic.toLowerCase().includes(q)) return true;
    if (n.interviewQA?.some((qa) => qa.q.toLowerCase().includes(q) || qa.a.toLowerCase().includes(q))) return true;
    if (n.bullets.some((b) => b.toLowerCase().includes(q))) return true;
    if (n.syntax?.some((s) => s.label.toLowerCase().includes(q) || s.code.toLowerCase().includes(q))) return true;
    if (
      n.pitfalls?.some(
        (p) =>
          p.code.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.detail.toLowerCase().includes(q)
      )
    ) {
      return true;
    }
    if (n.tip?.toLowerCase().includes(q)) return true;
    return false;
  });
}

export function searchFlashcards(items: Flashcard[], query: string): Flashcard[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (c) =>
      c.front.toLowerCase().includes(q) ||
      c.back.toLowerCase().includes(q) ||
      c.tag.toLowerCase().includes(q) ||
      c.subtopic.toLowerCase().includes(q)
  );
}

export function searchMcqs(items: McqQuestion[], query: string): McqQuestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (m) =>
      m.question.toLowerCase().includes(q) ||
      m.explanation.toLowerCase().includes(q) ||
      m.subtopic.toLowerCase().includes(q) ||
      m.options.some((o) => o.toLowerCase().includes(q))
  );
}

export function shuffleItems<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
