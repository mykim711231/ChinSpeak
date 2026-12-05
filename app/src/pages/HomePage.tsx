import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LEVEL_NAMES } from '../lib/contentLoader';
import { useLessonMeta } from '../hooks/useLessonMeta';
import { calcStreak, useProgressStore } from '../stores/useProgressStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useHighlightStore } from '../stores/useHighlightStore';
import { dueCards, useReviewStore } from '../stores/useReviewStore';
import { isInAppBrowser, isIOS, isStandalone } from '../lib/inapp';
import { isBasicMode } from '../lib/compatibility';
import { toLocalDateKey } from '../lib/date';
import Icon from '../components/Icon';
import InviteQrModal from '../components/InviteQrModal';
import VoiceSetupBanner from '../components/VoiceSetupBanner';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm';
const cardLink = `${card} flex items-center gap-3 p-4`;

/**
 * 홈 첫 화면은 큰 버튼 3개(이어서 배우기·교재 목차·편하게 듣기)만 보여 준다.
 * 나머지 학습 메뉴와 기록은 "다른 학습·기록" 한 곳에 접어 둔다.
 */
export default function HomePage() {
  const basic = isBasicMode();
  const { meta: loadedMeta, retry } = useLessonMeta();
  const meta = loadedMeta ?? [];
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const appUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
  const inApp = isInAppBrowser();
  const prog = useProgressStore();
  const level = useSettingsStore((s) => s.level);
  const dueCount = dueCards(useReviewStore((s) => s.cards)).length;
  const marks = useHighlightStore((s) => s.marks);
  const today = toLocalDateKey();

  const lastIndex = meta.findIndex((m) => m.id === prog.last);
  const lastLesson = lastIndex >= 0 ? meta[lastIndex] : undefined;
  const nextLesson = meta.find((m) => !prog.done[m.id]) ?? meta[0];
  // 마지막 과를 이미 끝냈으면 그다음 안 끝낸 과를 연다.
  const resume = lastLesson && !prog.done[lastLesson.id] ? lastLesson
    : (lastLesson && meta.slice(lastIndex + 1).find((m) => !prog.done[m.id])) || nextLesson;
  const passiveLesson = meta.find((m) => m.id === prog.passiveLast);
  const volumeCount = new Set(meta.map((m) => m.vol)).size;
  const levelRows = meta.filter((m) => m.level === level);
  const dailyRec = levelRows.find((m) => !prog.done[m.id] && prog.dailyDone[m.id] !== today) ?? levelRows[0] ?? resume;
  const doneInLevel = levelRows.filter((m) => prog.done[m.id]).length;
  const totalDone = meta.filter((m) => prog.done[m.id]).length;
  const totalCompletion = meta.length ? Math.round(totalDone * 100 / meta.length) : 0;
  const streakDays = calcStreak(prog.days);
  const lessonLabel = (m: { vol: number; no: number; titleKo: string }) => `${m.vol}권 ${m.no}과 · ${m.titleKo}`;

  const mv = Object.values(marks);
  const markGroups = [
    { name: '바로 이해', value: 'green' as const, color: 'bg-green-600' },
    { name: '헷갈림', value: 'yellow' as const, color: 'bg-yellow-500' },
    { name: '생소', value: 'red' as const, color: 'bg-red-600' },
  ].map((entry) => {
    const count = mv.filter((c) => c === entry.value).length;
    const percentage = mv.length ? count * 100 / mv.length : 0;
    return { ...entry, count, percentage };
  });

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* ignore */ }
  };

  return (
    <main className="space-y-4 p-4 pb-28">
      {inApp.kind && (
        <div role="alert" className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm">
          <p className="inline-flex items-center gap-1.5 font-bold"><Icon name="alert" size={16} /> {inApp.label} 안의 브라우저로 열렸어요</p>
          <p className="text-slate-700">음성 재생과 설치가 제한될 수 있어요. 주소를 복사해 Chrome 또는 Safari에서 열어 주세요.</p>
          <button type="button" onClick={() => void copyUrl()} className="rounded-full bg-brand px-3 py-1.5 text-sm font-semibold text-white">
            {copied ? '복사했어요' : '주소 복사'}
          </button>
        </div>
      )}

      {loadedMeta?.length === 0 && (
        <div className="card space-y-2">
          <p role="status" className="text-sm text-slate-600">교재 목록을 불러오지 못했어요.</p>
          <button type="button" onClick={retry} className="min-h-11 rounded-full border border-brand px-3 text-sm font-semibold text-brand">교재 다시 불러오기</button>
        </div>
      )}

      <section className="rounded-2xl bg-brand p-5 text-white shadow-sm">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <span className="mb-1 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">Speak 클래식</span>
            <p className="text-sm opacity-80">현대 중국어 회화</p>
            <h1 className="mt-1 text-3xl font-extrabold leading-tight break-keep">대화로 배우는 중국어</h1>
          </div>
          <button type="button" aria-haspopup="dialog" aria-label="QR 코드로 앱 공유" onClick={() => setShareOpen(true)} className="flex min-h-14 min-w-14 flex-none flex-col items-center justify-center rounded-xl bg-white/20 px-2 text-xs font-semibold">
            <Icon name="qr" size={26} /> QR
          </button>
        </div>
        <p className="mt-2 text-base leading-snug opacity-95 break-keep">실제 대화를 듣고, 패턴과 단어를 익히고, 롤플레이로 말해 보세요.</p>
        <div role="status" className="mt-3 rounded-xl border border-white/40 bg-white/15 p-2.5 text-xs leading-snug">
          <b>AI 초안 · 원어민 미검증</b>
          <span className="mt-0.5 block opacity-90">원어민 검수 전 초안입니다. 표현·격식·문화 적절성은 검증되지 않았습니다.</span>
        </div>
      </section>

      <VoiceSetupBanner locale="zh-CN" languageLabel="중국어" settingsTo="/settings" />

      <nav aria-label="주요 학습" className="space-y-2.5">
        <Link to={resume ? `/lesson/${resume.id}` : '/path'} className="flex min-h-14 items-center gap-4 rounded-2xl border-2 border-brand bg-white px-5 py-2 text-brand shadow-sm">
          <Icon name="play" size={30} className="flex-none" />
          <span className="min-w-0 flex-1">
            <b className="block text-xl font-extrabold">{prog.last ? '이어서 배우기' : '처음부터 배우기'}</b>
            {resume && <span className="block truncate text-sm text-slate-600">{resume.vol}권 {resume.no}과 · {resume.titleKo}</span>}
          </span>
          <Icon name="chevronRight" size={24} className="flex-none opacity-80" />
        </Link>
        <Link to="/path" className="flex min-h-14 items-center gap-4 rounded-2xl border-2 border-brand bg-white px-5 py-2 text-brand shadow-sm">
          <Icon name="book" size={30} className="flex-none" />
          <span className="min-w-0 flex-1">
            <b className="block text-xl font-extrabold">교재 목차</b>
            <span className="block text-sm text-slate-600">{meta.length ? `${volumeCount}권 · ${meta.length}과에서 골라 배우기` : '권·과를 골라 배우기'}</span>
          </span>
          <Icon name="chevronRight" size={24} className="flex-none opacity-80" />
        </Link>
        <Link to="/passive" className="flex min-h-14 items-center gap-4 rounded-2xl border-2 border-brand bg-white px-5 py-2 text-brand shadow-sm">
          <Icon name="headphones" size={30} className="flex-none" />
          <span className="min-w-0 flex-1">
            <b className="block text-xl font-extrabold">편하게 듣기</b>
            <span className="block truncate text-sm text-slate-600">{passiveLesson ? `${passiveLesson.vol}권 ${passiveLesson.no}과부터 이어 듣기` : '켜 두면 대화를 차례로 들려줘요'}</span>
          </span>
          <Icon name="chevronRight" size={24} className="flex-none opacity-80" />
        </Link>
      </nav>

      {!isStandalone() && !inApp.kind && (
        <button type="button" aria-haspopup="dialog" onClick={() => window.dispatchEvent(new Event('open-install-guide'))} className={`${card} flex w-full items-center gap-3 p-3 text-left text-sm`}>
          <Icon name="download" size={20} className="flex-none text-brand" />
          <span className="flex-1"><b>앱으로 설치하세요.</b>{' '}<span className="text-slate-500">{isIOS() ? 'Safari 공유 → 홈 화면에 추가' : '브라우저 메뉴 → 홈 화면에 추가'}</span></span>
          <Icon name="chevronRight" size={16} className="text-slate-400" />
        </button>
      )}

      <div className="flex items-center gap-2">
        <span aria-label={`연속 학습 ${streakDays}일`} className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-sm font-semibold text-brand">
          <Icon name="flame" size={16} /> 연속 학습 {streakDays}일
        </span>
      </div>

      <details className={`${card} group`}>
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 text-base font-semibold text-slate-700">
          <Icon name="apps" size={22} className="flex-none text-brand" />
          <span className="flex-1">다른 학습·기록</span>
          <Icon name="chevronRight" size={18} className="text-slate-400 transition-transform group-open:rotate-90" />
        </summary>
        <div className="space-y-5 border-t border-slate-200 p-3">
          <section aria-labelledby="home-today" className="space-y-3">
            <h2 id="home-today" className="px-1 text-sm font-bold text-slate-500">오늘 할 일</h2>
            {dueCount > 0 && (
              <Link to="/review" className={cardLink}>
                <Icon name="repeat" size={24} className="flex-none text-brand" />
                <span className="min-w-0 flex-1">
                  <b className="block">심화 학습 복습 {dueCount}장</b>
                  <span className="block text-sm text-slate-500">심화 학습에서 못한 문장을 다시 확인해요.</span>
                </span>
                <Icon name="chevronRight" size={16} className="text-slate-400" />
              </Link>
            )}
            {loadedMeta?.length !== 0 && (
              <Link to={basic ? (dailyRec ? `/lesson/${dailyRec.id}` : '/path') : (dailyRec ? `/daily?id=${dailyRec.id}` : '/daily')} className={cardLink}>
                <Icon name="timer" size={24} className="flex-none text-brand" />
                <span className="min-w-0 flex-1">
                  <b className="block">{basic ? '오늘의 기본 학습' : '오늘의 10분 데일리'}</b>
                  <span className="block truncate text-sm text-slate-500">{dailyRec ? `추천: ${lessonLabel(dailyRec)}` : '불러오는 중…'}</span>
                </span>
                <Icon name="chevronRight" size={16} className="text-slate-400" />
              </Link>
            )}
            {lastLesson && (
              <Link to={basic ? `/lesson/${lastLesson.id}` : `/lesson/${lastLesson.id}/mastery`} className={cardLink}>
                <Icon name="target" size={24} className="flex-none text-brand" />
                <span className="min-w-0 flex-1">
                  <b className="block">{basic ? '이어서 학습하기' : '심화 학습'}</b>
                  <span className="block truncate text-sm text-slate-500">{lessonLabel(lastLesson)}</span>
                </span>
                <Icon name="chevronRight" size={16} className="text-slate-400" />
              </Link>
            )}
          </section>

          <section aria-labelledby="home-lookup" className="space-y-3">
            <h2 id="home-lookup" className="px-1 text-sm font-bold text-slate-500">찾아보기</h2>
            <Link to="/search" className={cardLink}>
              <Icon name="search" size={24} className="flex-none text-brand" />
              <span className="min-w-0 flex-1"><b className="block">검색</b><span className="text-sm text-slate-500">문장·단어 찾기</span></span>
              <Icon name="chevronRight" size={16} className="text-slate-400" />
            </Link>
          </section>

          <section aria-labelledby="home-record" className="space-y-3">
            <h2 id="home-record" className="px-1 text-sm font-bold text-slate-500">기록</h2>
            <div className={`${card} p-4`}>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-bold">학습 진도</h3>
                <span className="text-sm text-slate-500">{totalDone}/{meta.length}과 ({totalCompletion}%)</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full bg-brand" style={{ width: `${totalCompletion}%` }} />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                지금 레벨: Lv.{level} {LEVEL_NAMES[level]} {doneInLevel}/{levelRows.length}과
                {lastLesson && <> · 최근: <Link to={`/lesson/${lastLesson.id}`} className="text-brand underline">{lastLesson.vol}권 {lastLesson.no}과</Link></>}
              </p>
            </div>
            {mv.length > 0 && (
              <div className={`${card} p-4`}>
                <h3 className="font-bold">이해도 달성률</h3>
                <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                  {markGroups.map((group) => <div key={group.value} className={group.color} style={{ width: `${group.percentage}%` }} />)}
                </div>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {markGroups.map((group) => (
                    <li key={group.value}><span className={`mr-1 inline-block h-2.5 w-2.5 rounded-full ${group.color}`} />{group.name} {Math.round(group.percentage)}%</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </details>

      {shareOpen && <InviteQrModal url={appUrl} onClose={() => setShareOpen(false)} />}
    </main>
  );
}
