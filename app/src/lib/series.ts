export type SeriesApp = {
  name: string; id: string; langKo: string;
  /** 대표 표준(지역·표준어 기준) */ standard: string;
  /** 발음 표기 방식 */ reading: string;
  /** 기기 음성 로케일(표시용) */ ttsLocale: string;
  /** Windows 설정에서 추가할 언어 이름 */ windowsLang: string;
  /** Windows 음성 로케일 */ windowsLocale: string;
};

/** Speak 시리즈 앱 목록(ChinSpeak·EngSpeak·JapanSpeak). Speak<언어> 앱과는 별개 시리즈다. 앱이 늘면 이 목록만 갱신한다. 모든 앱이 같은 출처의 `/앱이름/` 경로에 배포된다. */
export const SERIES: readonly SeriesApp[] = [
  {
    name: 'ChinSpeak', id: 'chinspeak', langKo: '중국어',
    standard: '본토 보통화', reading: '병음·성조', ttsLocale: 'zh-CN', windowsLang: '중국어 간체(중국)', windowsLocale: 'zh-CN',
  },
  {
    name: 'EngSpeak', id: 'engspeak', langKo: '영어',
    standard: '미국 영어', reading: 'IPA', ttsLocale: 'en-US', windowsLang: '영어(미국)', windowsLocale: 'en-US',
  },
  {
    name: 'JapanSpeak', id: 'japanspeak', langKo: '일본어',
    standard: '표준 일본어', reading: '가나·요미가나', ttsLocale: 'ja-JP', windowsLang: '일본어(일본)', windowsLocale: 'ja-JP',
  },
];

export const seriesUrl = (app: SeriesApp) => `${window.location.origin}/${app.name}/`;
// 아이콘·QR은 앱마다 public/series/에 내려받아 두어 오프라인에서도 보인다.
export const seriesIconUrl = (app: SeriesApp) => `${import.meta.env.BASE_URL}series/${app.id}.png`;
export const seriesQrUrl = (app: SeriesApp) => `${import.meta.env.BASE_URL}series/${app.id}-qr.svg`;

// 앱들은 같은 출처를 쓰므로 localStorage가 공유된다. 설치형으로 실행된 앱만 표시가 남는다(추정).
const key = (id: string) => `speak-series-installed-${id}`;
export function seemsInstalled(app: SeriesApp): boolean {
  try { return localStorage.getItem(key(app.id)) === '1'; } catch { return false; }
}
