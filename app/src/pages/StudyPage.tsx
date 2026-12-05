import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { useLessonMeta } from '../hooks/useLessonMeta';
import { recommendLesson } from '../lib/recommend';
import { useProgressStore } from '../stores/useProgressStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import Icon from '../components/Icon';
import StudySourceSelector from '../components/StudySourceSelector';
import { Toggle } from '../components/ui';
import { useStudySource } from '../hooks/useStudySource';
import { parseLessonTab, studySourceLabel } from '../lib/studyContent';
import { isBasicMode } from '../lib/compatibility';
import { dueCards, useReviewStore } from '../stores/useReviewStore';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm flex items-center gap-3 p-4';

/** 학습 메뉴: 10분 데일리 · 편하게 듣기 · 심화 학습 · 심화 학습 복습 */
export default function StudyPage() {
  const simple = useSettingsStore((st) => st.simpleMode);
  const setSimpleMode = useSettingsStore((st) => st.setSimpleMode);
  const basic = isBasicMode();
  const { source, setSource } = useStudySource();
  const { meta: loadedMeta } = useLessonMeta();
  const meta = loadedMeta ?? [];
  const prog = useProgressStore();
  const reviewCards = useReviewStore((s) => s.cards);
  const dueCount = dueCards(reviewCards).length;
  const level = useSettingsStore((s) => s.level);
  const { koVoice, setKoVoice } = useSettingsStore();
  const rec = recommendLesson(meta, prog, level);
  const [params] = useSearchParams();
  const sel = params.get('id') ?? rec?.id ?? null;
  const selLesson = meta.find((m) => m.id === sel);

  const masteryCard = (
      <Link to={sel ? `/lesson/${sel}/mastery?source=${source}` : '/path'} className={card}>
        <Icon name="target" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1">
          <b className="block">심화 학습</b>
          <span className="block text-xs text-slate-500">{studySourceLabel(source)} · 듣고 이해 → 보고 떠올리기(한글/간체) → 따라 말하기로 깊이 익혀요.</span>
        </span>
        <Icon name="arrowRight" size={18} className="text-slate-400" />
      </Link>
  );
  const reviewCard = (
<Link to="/review" className={card}>
        <Icon name="repeat" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1">
          <b className="block">심화 학습 복습{dueCount ? ` (${dueCount}장)` : ''}</b>
          <span className="block text-xs text-slate-500">{dueCount ? '심화 학습에서 못한 문장을 다시 확인해요.' : '못한 문장이 생기면 여기서 언제든 복습해요.'}</span>
        </span>
        <Icon name="arrowRight" size={18} className="text-slate-400" />
      </Link>
  );
  const flashCard = (
      <Link to={sel ? `/flashcards?id=${sel}` : '/flashcards'} className={card}>
        <Icon name="book" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1"><b className="block">플래시카드</b><span className="block text-xs text-slate-500">기본·응용 대화와 주요·묶음 단어를 복습해요.</span></span>
        <Icon name="arrowRight" size={18} className="text-slate-400" />
      </Link>
  );
  const koVoiceCard = (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
        <span className="min-w-0">
          <b className="block">한글 음성</b>
          <span className="block text-xs text-slate-500">{basic ? '편하게 듣기에서' : '세 학습에서'} 중국어 뒤에 한글 번역을 읽어 줘요.</span>
        </span>
        <Toggle label="한글 음성" on={koVoice} onClick={() => setKoVoice(!koVoice)} />
      </div>
  );

  return (
    <main className="p-4 pb-28 space-y-3">
      <h1 className="text-xl font-bold">학습</h1>
      <label className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2">
        <span className="min-w-0"><b className="block">간단 모드</b><span className="block text-xs text-slate-500">꼭 필요한 기능만 크게 보여 줘요.</span></span>
        <input type="checkbox" role="switch" checked={simple} onChange={(e) => setSimpleMode(e.target.checked)} className="h-6 w-6 accent-brand" aria-label="간단 모드" />
      </label>
      {selLesson ? (
        <p className="text-sm text-slate-600">{selLesson.vol}권 {selLesson.no}과 · <span className="font-medium">{selLesson.titleZh}</span> <span className="text-slate-400">{selLesson.titleKo}</span></p>
      ) : (
        <p className="text-sm text-slate-600">{basic ? '학습 대상을 고른 뒤 교재나 편하게 듣기를 여세요.' : '학습 대상을 고르고 원하는 학습을 시작하세요.'}</p>
      )}
      <StudySourceSelector value={source} onChange={setSource} />

      {basic ? (
        <Link to={sel ? `/lesson/${sel}?tab=${parseLessonTab(source)}` : '/path'} className={card}>
          <Icon name="map" size={26} className="text-brand flex-none" />
          <span className="min-w-0 flex-1"><b className="block">교재 학습</b><span className="block text-xs text-slate-500">대화와 단어 전체 듣기</span></span>
          <Icon name="arrowRight" size={18} className="text-slate-400" />
        </Link>
      ) : <>
      <Link to={`/daily?source=${source}${sel ? `&id=${sel}` : ''}`} className={card}>
        <Icon name="timer" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1">
          <b className="block">10분 데일리</b>
          <span className="block text-xs text-slate-500">{studySourceLabel(source)} · 6단계 타이머로 듣고 따라 해요.</span>
        </span>
        <Icon name="arrowRight" size={18} className="text-slate-400" />
      </Link>

      {!simple && masteryCard}

      </>}
      {!basic && !simple && reviewCard}

      <Link to={`/passive?source=${source}${sel ? `&id=${sel}` : ''}`} className={card}>
        <Icon name="headphones" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1">
          <b className="block">편하게 듣기</b>
          <span className="block text-xs text-slate-500">{studySourceLabel(source)} · 전체 {meta.length}과를 바로 들어요.</span>
        </span>
        <Icon name="arrowRight" size={18} className="text-slate-400" />
      </Link>
      {simple && (
        <details className="rounded-2xl border border-slate-200 bg-white p-3">
          <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold">더 보기 (심화 학습·복습·플래시카드·한글 음성)</summary>
          <div className="mt-2 space-y-3">
            {!basic && masteryCard}
            {!basic && reviewCard}
            {flashCard}
            {koVoiceCard}
          </div>
        </details>
      )}

      {!simple && flashCard}

      {!simple && koVoiceCard}
      
    </main>
  );
}
