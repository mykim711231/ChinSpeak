import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lessonDialogues } from '../src/lib/lessonDialogues';
import { studyLines, parseStudySource } from '../src/lib/studyContent';
import type { Lesson, Verse } from '../src/types/lesson';

const verse = (zh: string): Verse => ({ zh, pinyin: 'nǐ hǎo', ko: '안녕하세요', chunks: [] });
const lesson: Lesson = {
  id: 'v1-01', vol: 1, no: 1, level: 1, titleZh: '测试', titleKo: '검사', titlePinyin: 'cèshì',
  text: [], situation: [], tasks: [], related: [], grammar: [], traps: [],
  dialogs: [
    { title: '첫 대화', turns: [{ speaker: 'A', verse: verse('你好！最近忙吗？') }] },
    { title: '응용', turns: [{ speaker: 'B', verse: verse('我很好。') }] },
  ],
  patterns: [{ title: '기존 예문', meaning: '', examples: [
    verse('最近忙吗？'), verse('我很好!'), verse('我刚到。'), verse('我刚到！'),
  ] }],
  vocab: [{ ...verse('你好'), pos: '인사' }],
};

test('basic adds expressions absent from both dialogues in authored order', () => {
  const lines = studyLines(lesson, 'basic');
  assert.deepEqual(lines.map(({ verse }) => verse.zh), ['你好！最近忙吗？', '我刚到。']);
  assert.equal(lines[0].speaker, 'A');
  assert.equal(lines[1].speaker, undefined);
  assert.deepEqual(studyLines(lesson, 'applied').map(({ verse }) => verse.zh), ['我很好。']);
  assert.deepEqual(studyLines({ ...lesson, dialogs: [] }, 'applied'), []);
});

test('old expression links resolve to the original turn or the appended expression', () => {
  const { placements } = lessonDialogues(lesson);
  assert.equal(placements.get('pattern-0')?.key, 'dialog-0');
  assert.equal(placements.get('pattern-1')?.tab, 'applied');
  assert.equal(placements.get('pattern-1')?.key, 'dialog-1');
  assert.equal(placements.get('pattern-2')?.key, 'pattern-2');
  assert.equal(placements.get('pattern-3')?.key, 'pattern-2');
});

test('vocabulary uses the lesson or supplied group vocabulary in order', () => {
  assert.deepEqual(studyLines(lesson, 'vocab').map(({ verse }) => verse.zh), ['你好']);
  assert.deepEqual(studyLines(lesson, 'memory', [verse('下午好'), verse('早上好')]).map(({ verse }) => verse.zh), ['下午好', '早上好']);
  assert.deepEqual(studyLines(lesson, 'memory'), []);
});

test('old URLs and saved choices retain a valid target', () => {
  for (const source of ['basic', 'applied', 'vocab', 'memory'] as const) assert.equal(parseStudySource(source), source);
  for (const source of ['dialog', 'text', 'phrases', 'pattern', 'all']) assert.equal(parseStudySource(source), 'basic');
  assert.equal(parseStudySource('topic'), 'memory');
  assert.equal(parseStudySource(null, 'vocab'), 'vocab');
  assert.equal(parseStudySource('invalid', 'applied'), 'applied');
});
