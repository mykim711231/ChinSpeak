import type { Lesson, StudySource, Verse } from '../types/lesson';
import { lessonDialogues } from './lessonDialogues';

export type StudyLine = { verse: Verse; source: 'dialog' | 'vocab'; speaker?: string; section?: string };
export const STUDY_SOURCES = [
  { value: 'basic', label: '기본 대화' },
  { value: 'applied', label: '응용 대화' },
  { value: 'vocab', label: '주요 단어' },
  { value: 'memory', label: '묶음 단어' },
] as const satisfies readonly { value: StudySource; label: string }[];

export function parseStudySource(value: string | null, fallback: string = 'basic'): StudySource {
  const source = value ?? fallback;
  if (source === 'applied' || source === 'vocab' || source === 'memory') return source;
  if (source === 'topic') return 'memory';
  if (['basic', 'dialog', 'text', 'phrases', 'pattern', 'all'].includes(source)) return 'basic';
  return value === null ? 'basic' : parseStudySource(null, fallback);
}

export const studySourceLabel = (source: StudySource) => STUDY_SOURCES.find((item) => item.value === source)!.label;
export const studyTargetText = (source: StudySource, count?: number) =>
  studySourceLabel(source) + (count === undefined ? '' : ' · ' + count + (source === 'vocab' || source === 'memory' ? '항목' : '문장'));

export const vocabularyVerse = (word: Pick<Verse, 'zh' | 'pinyin' | 'ko'>): Verse => ({
  zh: word.zh, pinyin: word.pinyin, ko: word.ko, chunks: [],
});

export function studyLines(lesson: Lesson, source: StudySource, memory: Verse[] = []): StudyLine[] {
  if (source === 'vocab' || source === 'memory') {
    const words = source === 'vocab' ? lesson.vocab.map(vocabularyVerse) : memory;
    return words.map((verse) => ({ verse, source: 'vocab' }));
  }
  const dialogues = lessonDialogues(lesson);
  const lines: StudyLine[] = dialogues[source].flatMap((dialogue) =>
    dialogue.turns.map((turn, index) => ({
      ...turn, source: 'dialog' as const, section: index === 0 ? dialogue.title : undefined,
    })));
  if (source === 'basic') {
    lines.push(...dialogues.extra.map(({ verse }, index) => ({
      verse, source: 'dialog' as const, section: index === 0 ? '기본 대화 추가 표현' : undefined,
    })));
  }
  return lines;
}
