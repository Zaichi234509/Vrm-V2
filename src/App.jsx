import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAPTERS } from './poses.js';
import { useHuTaoStage } from './three/useHuTaoStage.js';
import StoryCard from './components/StoryCard.jsx';
import SpeechBubble from './components/SpeechBubble.jsx';
import TopBar from './components/TopBar.jsx';
import ChapterDots from './components/ChapterDots.jsx';
import Loader from './components/Loader.jsx';

export default function App() {
  const { hostRef, status, progress, pokeLine, headScreen, setChapter, poke, addScrollDelta } =
    useHuTaoStage();

  const [current, setCurrent] = useState(0);
  const [line, setLine] = useState(CHAPTERS[0].bubble);
  const [readProgress, setReadProgress] = useState(0);
  const lastScroll = useRef(window.scrollY);
  const sectionRefs = useRef([]);

  /* Chapter changes: swap her pose and let her speak. */
  const handleChapterEnter = useCallback(
    (index) => {
      if (index === current) return;
      setCurrent(index);
      setLine(CHAPTERS[index].bubble);
      setChapter(index);
    },
    [current, setChapter],
  );

  /* Poke lines from the 3D layer win until the next chapter change. */
  useEffect(() => {
    if (pokeLine) setLine(pokeLine.line);
  }, [pokeLine]);

  /* Scroll: reading progress, velocity lean, and background parallax. */
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setReadProgress(max > 0 ? Math.min(100, (y / max) * 100) : 0);

        const delta = y - lastScroll.current;
        lastScroll.current = y;
        if (Math.abs(delta) > 0.5) addScrollDelta(delta);

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        for (const el of document.querySelectorAll('[data-parallax]')) {
          const speed = Number(el.dataset.parallax) || 0.2;
          const rect = el.getBoundingClientRect();
          const offset = -(rect.top + rect.height / 2 - window.innerHeight / 2) * speed;
          el.style.transform = el.classList.contains('watermark')
            ? `translateY(calc(-50% + ${offset.toFixed(1)}px))`
            : `translateY(${offset.toFixed(1)}px)`;
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [addScrollDelta]);

  const goToChapter = useCallback((index) => {
    const node = sectionRefs.current[index];
    if (!node) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, []);

  /* Clicking her (right side of the stage) counts as a poke. */
  useEffect(() => {
    const onPointerDown = (event) => {
      if (event.target.closest('button, a, .card, .topbar, .dots')) return;
      if (event.clientX > window.innerWidth * 0.5) poke();
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [poke]);

  return (
    <>
      <div className="backdrop" aria-hidden="true">
        <div className="backdrop-sky" />
        <div className="backdrop-moon" data-parallax="0.08" />
        <svg className="ridge ridge-far" data-parallax="0.15" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path d="M0,220 L180,140 L340,200 L520,110 L700,190 L880,120 L1060,200 L1240,130 L1440,210 L1440,320 L0,320 Z" />
        </svg>
        <svg className="ridge ridge-near" data-parallax="0.3" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path d="M0,260 L220,190 L420,250 L640,170 L860,250 L1080,180 L1300,250 L1440,210 L1440,320 L0,320 Z" />
        </svg>
        <div className="backdrop-vignette" />
      </div>

      <div className="stage-host" ref={hostRef} aria-hidden="true" />

      <TopBar progress={readProgress} chapterTitle={CHAPTERS[current]?.kicker} onPoke={poke} />
      <ChapterDots chapters={CHAPTERS} current={current} onSelect={goToChapter} />
      <SpeechBubble line={line} headScreen={headScreen} ready={status !== 'error'} />
      <Loader status={status} progress={progress} />

      <main className="story">
        {CHAPTERS.map((chapter, index) => (
          <div key={chapter.id} ref={(node) => (sectionRefs.current[index] = node)}>
            <StoryCard
              chapter={chapter}
              index={index}
              active={index === current}
              onEnter={handleChapterEnter}
            />
          </div>
        ))}

        <footer className="footer">
          <p>Fan-made lore scroll · Hu Tao © HoYoverse / miHoYo · VRM model provided by miHoYo</p>
          <p className="footer-cn">胡桃 · 往生堂 · 蝶引馆</p>
          <button type="button" className="ghost-button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            ↺ Tour again
          </button>
        </footer>
      </main>
    </>
  );
}
