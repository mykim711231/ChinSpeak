import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import VoiceHelp from '../components/VoiceHelp';
import { isIOS, openInChromeUrl } from '../lib/inapp';
import { feedbackUrl } from '../lib/feedback';
import { speak } from '../lib/tts';

const L = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="text-brand font-semibold underline">{children}</Link>
);

function Section({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
  return (
    <section className="card space-y-2">
      <h2 className="font-bold inline-flex items-center gap-2"><Icon name={icon} size={18} className="text-brand" />{title}</h2>
      <div className="space-y-2 text-sm text-slate-700">{children}</div>
    </section>
  );
}

/** 도움말은 메뉴 설명이 아니라 "하고 싶은 일·막힌 일" 순서로 둔다. */
export default function HelpPage() {
  const reportUrl = feedbackUrl('/help');
  return (
    <main className="p-4 pb-24 space-y-3">
      <h1 className="text-xl font-bold inline-flex items-center gap-2"><Icon name="help" size={22} /> 도움말</h1>
      <p className="text-xs text-slate-500">앱 버전: <b>v{__APP_VERSION__}</b></p>

      <Section title="처음 시작하기" icon="play">
        <p>홈의 큰 버튼 3개로 시작하세요.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>이어서 배우기</b>: 마지막으로 공부한 과를 열어요. 그 과를 끝냈으면 다음 과를 열어요.</li>
          <li><b>교재 목차</b>: 권·과를 직접 골라요. <L to="/path">교재 목차 열기</L></li>
          <li><b>편하게 듣기</b>: 켜 두기만 하면 대화를 차례로 들려줘요.</li>
        </ul>
        <p>교재에서 한자를 탭하면 그 글자의 뜻·병음·예문을 볼 수 있어요. 문장 옆 형광펜(○)으로 이해도를 표시하면 <L to="/study">학습</L>의 복습에서 다시 볼 수 있어요.</p>
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-2 text-amber-900"><b>AI 초안 · 원어민 미검증</b>: 원어민 검수 전 초안입니다. 표현·격식·문화 적절성은 아직 검증되지 않았어요.</p>
        <p className="text-xs text-slate-500">현재 파일럿 버전입니다. vol1 1과만 수록되어 있으며, 나머지 권은 순차적으로 추가합니다.</p>
      </Section>

      <Section title="소리가 안 나요" icon="speaker">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => void speak('你好，欢迎学习中文。')}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand text-white text-sm font-semibold px-4 py-2">
            <Icon name="speaker" size={16} /> 테스트 재생
          </button>
        </div>
        <ol className="list-decimal pl-5 space-y-1">
          <li>휴대폰 음량을 올리고 무음(매너) 모드를 꺼 주세요. {isIOS() ? '아이폰은 무음 스위치가 켜져 있으면 소리가 나지 않을 수 있어요.' : ''}</li>
          <li><L to="/settings">설정 → 소리</L>에서 <b>녹음 음성</b>을 골라 보세요. 기기에 중국어 음성이 없어도 들을 수 있어요.</li>
          <li>녹음 음성인데도 안 나면 인터넷 연결을 확인하세요. 인터넷 없이 들으려면 <L to="/settings">설정 → 인터넷 없이 듣기</L>에서 음원을 미리 저장해 두세요.</li>
          <li>카카오톡·네이버 같은 앱 안에서 열었다면 {isIOS() ? 'Safari' : 'Chrome'}에서 다시 열어 주세요. 앱 안 브라우저는 소리가 제한될 수 있어요.</li>
        </ol>
        <p>너무 빠르게 들리면 <L to="/settings">설정 → 소리</L>에서 <b>속도</b>를 0.80× 정도로 낮춰 보세요.</p>
      </Section>

      <Section title="편하게 듣기" icon="headphones">
        <p>마지막으로 들은 과부터 이어서 들려줘요. 기본/응용 대화 중 듣고 싶은 대상을 고른 뒤 재생하세요.</p>
        <p>한국어 뜻을 먼저 읽고 중국어 문장을 들려줘요. 한국어 뜻 읽기는 <L to="/settings">설정 → 한국어 뜻 읽기</L>에서 끌 수 있어요.</p>
        <p>화면을 켜 둔 상태에서 사용해 주세요. 화면이 꺼지면 재생이 멈출 수 있어요.</p>
      </Section>

      <Section title="기기를 바꿀 때" icon="repeat">
        <p>학습 기록은 서버 없이 이 기기에만 저장돼요. 기기를 바꾸거나 브라우저 데이터를 지우기 전에 <L to="/settings">설정 → 기록 백업</L>에서 백업 파일을 만들고, 새 기기에서 그 파일로 복원하세요.</p>
      </Section>

      <Section title="앱으로 설치하기" icon="download">
        <p>{isIOS() ? 'Safari 하단의 공유(↑) → 홈 화면에 추가를 고르세요.' : 'Chrome 메뉴(⋮) → 홈 화면에 추가(또는 앱 설치)를 고르세요.'} 그러면 홈 화면에서 앱처럼 열 수 있어요.</p>
        <p>새 버전은 자동으로 확인해요. 준비되면 <L to="/settings">설정 → 정보 → 앱 업데이트</L>에서 적용할 수 있어요.</p>
        <p><b>설치 앱이 바로 닫히거나 Android 8·9 기기</b>라면 Chrome에서 사이트를 직접 열어 보세요. 정상 실행되면 Chrome의 홈 화면에 추가 → <b>바로가기 만들기</b>를 사용하세요. 구형 기기는 기본 학습·듣기를 제공하며 최신 버전으로 계속 업데이트돼요.</p>
        <p><b>삼성 인터넷으로 설치하면</b> "안전하지 않은 앱 차단됨" 경고가 날 수 있어요. 무시하고 설치하거나, Chrome에서 다시 설치하세요.</p>
        <p className="text-xs text-slate-500">카카오톡·네이버 같은 앱 안 브라우저에서는 설치가 안 될 수 있어요.{!isIOS() ? <>{' '}<a className="text-brand underline" href={openInChromeUrl(window.location.href)}>Chrome에서 열기</a></> : null}</p>
      </Section>

      <Section title="목소리 자세히" icon="settings">
        <p><b>녹음 음성</b>은 미리 만들어 둔 MP3로, 어느 기기에서나 같은 목소리로 들려요. A 대사는 Xiaoxiao(여성), B 대사는 Yunxi(남성)으로 나뉘어요.</p>
        <p><b>기기 음성</b>은 스마트폰에 설치된 중국어 음성으로 읽어요. 중국어 음성팩이 필요하고, iPhone은 웹에서 언어당 목소리 1개만 보여요.</p>
        <p>기기 음성을 쓰려면 아래 경로에서 중국어 음성을 설치한 뒤 앱을 다시 열어 주세요.</p>
        <VoiceHelp />
      </Section>

      {reportUrl && (
        <Section title="오류 알려주기" icon="flag">
          <p>잘못된 표현이나 앱 오류를 발견하셨나요?</p>
          <a href={reportUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand text-brand text-sm font-semibold px-4 py-2">
            <Icon name="flag" size={16} /> 오류·표현 제보하기
          </a>
        </Section>
      )}
    </main>
  );
}
