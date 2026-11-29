import { useEffect, useMemo, useState } from 'react';
import { studyLines } from '../lib/studyContent';
import { loadStudyMemory } from '../lib/studyMemory';
import type { Lesson, StudySource, Verse } from '../types/lesson';

export function useStudyLines(lesson: Lesson | null | undefined, source: StudySource) {
  const [memory, setMemory] = useState<{ id: string; verses: Verse[] } | null>(null);
  const id = source === 'memory' ? lesson?.id : undefined;
  useEffect(() => {
    if (!id) return;
    let active = true;
    void loadStudyMemory(id).then((verses) => { if (active) setMemory({ id, verses }); });
    return () => { active = false; };
  }, [id]);
  const verses = id && memory?.id === id ? memory.verses : undefined;
  return useMemo(() => lesson ? studyLines(lesson, source, verses) : [], [lesson, source, verses]);
}
