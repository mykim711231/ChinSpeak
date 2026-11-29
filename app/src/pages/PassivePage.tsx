import { useCallback, useEffect, useRef, useState } from 'react';
import { onPlaybackExit, playbackDelay } from '../lib/playbackLifecycle';
import { Link, useSearchParams } from 'react-router-dom';
import { loadLesson, loadMeta } from '../lib/contentLoader';
import { playPassive, stopPassive } from '../lib/tts';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useOfflineStore } from '../stores/useOfflineStore';
import Icon from '../components/Icon';
import type { LessonMeta } from '../types/lesson';
import { loadStudyMemory } from '../lib/studyMemory';
import { studyLines, studySourceLabel, studyTargetText } from '../lib/studyContent';
import { useStudySource } from '../hooks/useStudySource';
import StudySourceSelector from '../components/StudySourceSelector';
import { isBasicMode } from '../lib/compatibility';

type Mode = 'one' | 'all' | 'shuffle';
const MODES: { v: Mode; l: string; icon: string }[] = [
  { v: 'one', l: '한 과 반복', icon: 'repeat' },
  { v: 'all', l: '순차', icon: 'arrowRight' },
  { v: 'shuffle', l: '랜덤', icon: 'shuffle' },
];
const btn = 'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white text-sm font-semibold px-3 py-2 disabled:opacity-40';
const btnBrand = 'inline-flex items-center gap-1.5 rounded-full bg-brand text-white text-sm font-semibold px-4 py-2 disabled:opacity-40';

export default function PassivePage() {
  const basic = isBasicMode();
  const { source, setSource } = useStudySource();
  const [meta, setMeta] = useState<LessonMeta[]>([]);
  const [params] = useSearchParams();
  const requestedId = params.get('id');
  const rate = useSettingsStore((s) => s.ttsRate);
  const [mode, setMode] = useState<Mode>('all');
  const [cur, setCur] = useState<string | null>(requestedId);
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [vol, setVol] = useState<number | null>(null);
  const session = useRef<AbortController | null>(null);
  const checkpoint = useRef<{ id: string; selection: string; index: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => { void loadMeta().then(setMeta); }, []);
  const listRef = useRef(meta);
  listRef.current = meta;

  const vols = [...new Set(meta.map((m) => m.vol))].sort((a, b) => a - b);
  const shownVol = vol ?? (meta[0]?.vol ?? 1);
  // 재생이 다른 vol 로 넘어가면 그 vol 을 펼치고 현재 카드로 스크롤
  useEffect(() => {
    const m = meta.find((x) => x.id === cur);
    if (m) setVol(m.vol);
  }, [cur, meta]);
  useEffect(() => {
    if (cur) document.getElementById('passive-' + cur)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [cur, vol]);

  const stop = useCallback(() => {
    session.current?.abort(); session.current = null;
    stopPassive();
    setPlaying(false);
    if (!basic && 'mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  }, [basic]);

  useEffect(() => onPlaybackExit(() => {
    if (!session.current) return;
    stop();
    setPaused(true);
  }), [stop]);

  const playFrom = useCallback(async (startId: string, resume = false) => {
    if (document.hidden || !startId) return;
    session.current?.abort();
    const controller = new AbortController();
    session.current = controller;
    const { signal } = controller;
    stopPassive();
    setPaused(false);
    if (!resume) checkpoint.current = null;
    let id: string | null = startId;
    setPlaying(true);
    setNote(null);
    let emptyLessons = 0;
    while (id && !signal.aborted) {
      const m = listRef.current.find((x) => x.id === id);
      const lesson = await loadLesson(id);
      if (!lesson || !m || signal.aborted) break;
      setCur(id);
      if (!basic && 'mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: `${lesson.no}. ${lesson.titleZh} · ${studySourceLabel(source)}`, artist: 'ChinSpeak', album: `Vol.${lesson.vol}` });
        navigator.mediaSession.playbackState = 'playing';
      }
      const memory = source === 'memory' ? await loadStudyMemory(id) : undefined;
      if (signal.aborted) return;
      const lines = studyLines(lesson, source, memory);
      const position = checkpoint.current;
      const offset = position?.id === id && position.selection === source ? position.index : 0;
      let played = offset;
      for (let index = offset; index < lines.length; index++) {
        const { verse: v } = lines[index];
        checkpoint.current = { id, selection: source, index };
        if (signal.aborted) return;
        if (await playPassive(v.zh, rate)) played++;
        if (signal.aborted) return;
        if (useOfflineStore.getState().playbackError) { stop(); return; }
        if (useSettingsStore.getState().koVoice) {
          await playbackDelay(300, signal);
          if (signal.aborted) return;
          await playPassive(v.ko, undefined, 'ko');
          if (signal.aborted) return;
        }
        await playbackDelay(700, signal);
      }
      if (signal.aborted) return;
      if (!played) setNote('이 과에서 선택한 대상을 재생하지 못했어요. 다른 과나 대상을 선택해 주세요.');
      emptyLessons = played ? 0 : emptyLessons + 1;
      const list = listRef.current;
      checkpoint.current = null;
      const mo = modeRef.current;
      if (mo === 'one') { if (!played) id = null; }
      else if (!list.length) id = null;
      else if (mo === 'shuffle') id = list[Math.floor(Math.random() * list.length)].id;
      else id = list[(list.findIndex((x) => x.id === id) + 1) % list.length].id;
      if (emptyLessons >= list.length) break; // 선택한 대상이 없는 과만 있을 때 무한 반복하지 않는다.
    }
    if (!signal.aborted) {
      session.current = null;
      setPlaying(false);
      if (!basic && 'mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    }
  }, [rate, source, stop, basic]);

  // 잠금화면/알림 컨트롤
  useEffect(() => {
    if (basic || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const step = (d: number) => {
      const list = listRef.current;
      if (!list.length) return;
      const i = Math.max(0, list.findIndex((x) => x.id === cur));
      void playFrom(list[(i + d + list.length) % list.length].id);
    };
    ms.setActionHandler('pause', stop);
    ms.setActionHandler('play', () => { if (cur) void playFrom(cur, true); });
    ms.setActionHandler('nexttrack', () => step(1));
    ms.setActionHandler('previoustrack', () => step(-1));
    return () => { (['pause', 'play', 'nexttrack', 'previoustrack'] as const).forEach((a) => ms.setActionHandler(a, null)); };
  }, [cur, playFrom, stop, basic]);

  useEffect(() => () => { session.current?.abort(); session.current = null; stopPassive(); }, []);

  return (
    <main className="p-4 pb-28 space-y-4">
      <h1 className="text-xl font-bold inline-flex items-center gap-2"><Icon name="headphones" size={22} className="text-brand" /> 편하게 듣기</h1>
      <StudySourceSelector value={source} onChange={(value) => { stop(); setNote(null); setSource(value); }} />
      <p className="text-sm text-brand">재생 대상: {studyTargetText(source)}</p>
      <p className="text-sm text-slate-600">모든 과에서 선택한 학습 대상을 들을 수 있어요. 화면을 켜 둔 상태에서 사용해 주세요.</p>

      {meta.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center space-y-3">
          <p className="text-sm" role="status">교재 목록을 불러오는 중이에요.</p>
          <div className="flex justify-center gap-2">
            <Link to="/study" className={btn}>학습 메뉴</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="반복 모드">
            {MODES.map((m) => (
              <button
                key={m.v} type="button" role="radio" aria-checked={mode === m.v} onClick={() => setMode(m.v)}
                className={`inline-flex items-center gap-1.5 rounded-full border text-sm px-3 py-1.5 ${mode === m.v ? 'bg-brand text-white border-brand' : 'bg-white border-slate-300'}`}
              ><Icon name={m.icon} size={14} /> {m.l}</button>
            ))}
          </div>
          <div className="flex gap-2 items-center">
            {playing ? (
              <button type="button" className={btnBrand} onClick={stop}><Icon name="pause" size={16} /> 멈춤</button>
            ) : (
              <button type="button" className={btnBrand} onClick={() => void playFrom(cur && meta.some((u) => u.id === cur) ? cur : meta[0].id, true)}>
                <Icon name="play" size={16} /> {paused ? '이어서 듣기' : '재생'}
              </button>
            )}
            <span className="text-xs text-slate-500">전체 {meta.length}과</span>
          </div>
          {note && <p role="status" className="text-xs text-amber-800">{note}</p>}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="권 선택">
            {vols.map((v) => {
              const n = meta.filter((u) => u.vol === v).length;
              return (
                <button
                  key={v} type="button" role="tab" aria-selected={shownVol === v} disabled={!n} onClick={() => setVol(v)}
                  className={`rounded-full border text-sm px-3 py-1.5 disabled:opacity-40 ${shownVol === v ? 'bg-brand text-white border-brand' : 'bg-white border-slate-300'}`}
                >Vol.{v} <span className="text-xs opacity-80">{n}</span></button>
              );
            })}
          </div>
          <ul className="space-y-2">
            {meta.filter((m) => m.vol === shownVol).map((m) => (
              <li key={m.id} id={'passive-' + m.id}>
                <button
                  type="button" onClick={() => void playFrom(m.id)} aria-current={cur === m.id && playing}
                  className={`w-full text-left rounded-xl border p-3 flex items-center gap-3 ${cur === m.id ? 'border-brand bg-brand-50' : 'border-slate-200 bg-white'}`}
                >
                  <Icon name={cur === m.id && playing ? 'speaker' : 'play'} size={18} className="text-brand flex-none" />
                  <span className="min-w-0">
                    <span className="block font-semibold truncate">Vol.{m.vol} · {m.no}. {m.titleZh}</span>
                    <span className="block text-xs text-slate-500 truncate">{m.titlePinyin} · {m.titleKo}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
