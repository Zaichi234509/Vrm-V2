import React, { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, useProgress } from "@react-three/drei";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { chapters, chapterIndex } from "../lib/story";
import { World, type ScrollState } from "../scenes/World";
import { preloadCharacterAssets } from "../character/vrmLoader";
import "./experience.css";

gsap.registerPlugin(ScrollTrigger);

function LoadingStatus() {
  const { progress, active } = useProgress();
  return (
    <Html center>
      <span>
        {active
          ? `Preparing the lantern light · ${Math.round(progress)}%`
          : "Opening the parlor doors…"}
      </span>
    </Html>
  );
}

function AudioControl() {
  const [enabled, setEnabled] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const audio = useRef<{ ctx: AudioContext; master: GainNode } | null>(null);
  useEffect(
    () => () => {
      audio.current?.ctx.close();
    },
    [],
  );
  const toggle = async () => {
    if (!audio.current) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = volume * 0.018;
      master.connect(ctx.destination);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 420;
      filter.connect(master);
      [110, 164.81, 220.01].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = i === 1 ? "triangle" : "sine";
        o.frequency.value = freq;
        g.gain.value = i === 2 ? 0.14 : 0.3;
        o.connect(g);
        g.connect(filter);
        o.start();
      });
      audio.current = { ctx, master };
    }
    const next = !enabled;
    if (next) await audio.current.ctx.resume();
    else await audio.current.ctx.suspend();
    setEnabled(next);
  };
  const updateVolume = (value: number) => {
    setVolume(value);
    if (audio.current)
      audio.current.master.gain.setTargetAtTime(
        value * 0.018,
        audio.current.ctx.currentTime,
        0.12,
      );
  };
  return (
    <div className="audio-control">
      <button
        className={`sound-button ${enabled ? "is-on" : ""}`}
        aria-label={enabled ? "Mute ambient sound" : "Enable ambient sound"}
        onClick={toggle}
      >
        <span className="sound-icon">{enabled ? "♫" : "♪"}</span>
        <span className="sound-label">
          {enabled ? "SOUND ON" : "SOUND OFF"}
        </span>
      </button>
      {enabled && (
        <input
          aria-label="Ambient volume"
          type="range"
          min="0"
          max="1"
          step=".01"
          value={volume}
          onChange={(e) => updateVolume(Number(e.target.value))}
        />
      )}
    </div>
  );
}

function CustomCursor() {
  const cursor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const move = (e: MouseEvent) => {
      if (cursor.current) {
        cursor.current.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
        cursor.current.classList.add("cursor-ready");
      }
    };
    const down = () => cursor.current?.classList.add("cursor-click");
    const up = () => cursor.current?.classList.remove("cursor-click");
    window.addEventListener("mousemove", move);
    window.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mousedown", down);
      window.removeEventListener("mouseup", up);
    };
  }, []);
  return (
    <div className="custom-cursor" ref={cursor} aria-hidden="true">
      <i />
    </div>
  );
}

function LoadingScreen({
  progress,
  ready,
  onEnter,
}: {
  progress: number;
  ready: boolean;
  onEnter: () => void;
}) {
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (ready) {
      const timer = setTimeout(() => setDismissed(true), 900);
      return () => clearTimeout(timer);
    }
  }, [ready]);
  return (
    <div
      className={`loading-screen ${dismissed ? "loading-done" : ""}`}
      aria-live="polite"
    >
      <div className="loading-ornament">✦</div>
      <div className="loading-kicker">WANGSHENG FUNERAL PARLOR · LIYUE</div>
      <div className="loading-title">A lantern in the dark</div>
      <div className="loading-track">
        <span style={{ width: `${ready ? 100 : Math.max(progress, 4)}%` }} />
      </div>
      <p>
        {ready
          ? "The night is yours to wander."
          : "Gathering the quiet things…"}
      </p>
      {ready && (
        <button
          className="enter-button"
          onClick={() => {
            setDismissed(true);
            onEnter();
          }}
        >
          Step inside <span>↗</span>
        </button>
      )}
    </div>
  );
}

function ExperienceBoundary({
  children,
  onFailure,
}: {
  children: React.ReactNode;
  onFailure: () => void;
}) {
  // A failed model or unavailable graphics context leaves the story and controls usable.
  return <BoundaryClass onFailure={onFailure}>{children}</BoundaryClass>;
}
class BoundaryClass extends React.Component<
  { children: React.ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? (
      <div className="graphics-fallback">
        <span>✦</span>
        <p>
          The lanterns still shine.
          <br />
          Your browser could not open the 3D scene, but Hu Tao’s story is ready
          below.
        </p>
      </div>
    ) : (
      this.props.children
    );
  }
}

export function StoryExperience() {
  const shell = useRef<HTMLDivElement>(null);
  const progressBar = useRef<HTMLSpanElement>(null);
  const story = useRef<ScrollState>({
    progress: 0,
    chapter: 0,
    reduced:
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  });
  const [chapter, setChapter] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const { progress: loadProgress } = useProgress();
  const markReady = useCallback(() => setReady(true), []);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    try {
      const probe = document.createElement("canvas");
      const context = probe.getContext("webgl2");
      const supported = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
      setWebglReady(supported);
      if (!supported) {
        setFailed(true);
        setReady(true);
      }
    } catch {
      setFailed(true);
      setReady(true);
    }
  }, []);
  useEffect(() => {
    if (webglReady) preloadCharacterAssets();
  }, [webglReady]);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    story.current.reduced = mq.matches;
    const listener = () => {
      setReduced(mq.matches);
      story.current.reduced = mq.matches;
    };
    mq.addEventListener?.("change", listener);
    const trigger = ScrollTrigger.create({
      trigger: shell.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate(self) {
        const p = self.progress;
        const index = chapterIndex(p);
        story.current.progress = p;
        if (story.current.chapter !== index) {
          story.current.chapter = index;
          setChapter(index);
        }
        if (progressBar.current)
          progressBar.current.style.transform = `scaleX(${p})`;
      },
    });
    ScrollTrigger.refresh();
    return () => {
      trigger.kill();
      mq.removeEventListener?.("change", listener);
    };
  }, []);
  const jumpTo = (i: number) => {
    document.getElementById(chapters[i].id)?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
  };
  const onEnter = () => {
    document
      .getElementById("arrival")
      ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };
  return (
    <>
      <div className="scene-backdrop" aria-hidden="true" />
      {!failed && webglReady && (
        <ExperienceBoundary
          onFailure={() => {
            setFailed(true);
            setReady(true);
          }}
        >
          <Canvas
            className="world-canvas"
            dpr={[1, 1.4]}
            camera={{ position: [0, 1.42, 5.85], fov: 36, near: 0.1, far: 80 }}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: "high-performance",
            }}
            frameloop="always"
          >
            <color attach="background" args={["#180d15"]} />
            <React.Suspense fallback={<LoadingStatus />}>
              <World story={story} onReady={markReady} />
            </React.Suspense>
          </Canvas>
        </ExperienceBoundary>
      )}
      <header className="topbar">
        <button
          className="brand-mark"
          onClick={() => jumpTo(0)}
          aria-label="Return to the beginning"
        >
          <span className="brand-seal">胡</span>
          <span>
            <b>WANGSHENG</b>
            <small>FUNERAL PARLOR · LIYUE</small>
          </span>
        </button>
        <div className="topbar-right">
          <span className="issue-mark">
            NO. 77 <i>✳</i> NIGHT EDITION
          </span>
          <AudioControl />
        </div>
      </header>
      <div className="scroll-progress" aria-hidden="true">
        <span ref={progressBar} />
      </div>
      <nav className="chapter-rail" aria-label="Story chapters">
        <span className="rail-caption">THE STORY</span>
        {chapters.map((c, i) => (
          <button
            key={c.id}
            className={`rail-dot ${chapter === i ? "active" : ""}`}
            aria-label={`Go to chapter ${i + 1}: ${c.title.replace("\n", " ")}`}
            aria-current={chapter === i ? "step" : undefined}
            onClick={() => jumpTo(i)}
          >
            <i>{c.number}</i>
            <span>{c.title.replace("\n", " ")}</span>
          </button>
        ))}
        <span className="rail-end">✦</span>
      </nav>
      <main
        ref={shell}
        className={`story-shell ${reduced ? "reduced-motion" : ""}`}
      >
        {chapters.map((c, i) => (
          <section
            id={c.id}
            key={c.id}
            className={`story-chapter chapter-${c.align} ${chapter === i ? "is-active" : ""}`}
            aria-label={`Chapter ${c.number}: ${c.title.replace("\n", " ")}`}
          >
            <div className="chapter-copy">
              <div className="chapter-eyebrow">
                <span>{c.number}</span>
                <i />
                {c.eyebrow}
              </div>
              <h1>
                {c.title.split("\n").map((line, j) => (
                  <span key={j}>{line}</span>
                ))}
              </h1>
              <div className="chapter-accent">{c.accent}</div>
              <p className="chapter-body">{c.body}</p>
              <p className="chapter-note">{c.note}</p>
              {i === 0 && (
                <button className="discover-button" onClick={() => jumpTo(1)}>
                  <span className="discover-icon">↓</span>
                  <span>
                    FOLLOW THE BUTTERFLIES<small>SCROLL TO BEGIN</small>
                  </span>
                </button>
              )}
              {i === 7 && (
                <button
                  className="discover-button ending-button"
                  onClick={() => jumpTo(0)}
                >
                  <span className="discover-icon">↺</span>
                  <span>
                    TAKE ANOTHER WALK<small>THE NIGHT IS STILL YOUNG</small>
                  </span>
                </button>
              )}
              <div className="chapter-footnote">
                A LORE-INSPIRED PORTRAIT <span>·</span> NOT AN OFFICIAL STORY
              </div>
            </div>
          </section>
        ))}
      </main>
      <div className="scene-caption" aria-live="polite">
        <span>LIYUE · {String(chapter + 1).padStart(2, "0")} / 08</span>
        <i />
        {chapters[chapter].mood.toUpperCase()}
      </div>
      <footer className="credits">
        <span>AN UNOFFICIAL FAN EXPERIENCE</span>
        <button
          onClick={() =>
            document.getElementById("credits-detail")?.classList.toggle("show")
          }
        >
          MODEL & ASSET CREDITS <i>↗</i>
        </button>
        <div id="credits-detail" className="credits-detail">
          Hu Tao VRM: miHoYo · original creator attribution retained · Staff of
          Homa: Radhlya, Sketchfab · CC BY 4.0. Genshin Impact and its
          characters are property of HoYoverse. This fan-made, non-commercial
          experience is not affiliated with or endorsed by HoYoverse.
        </div>
      </footer>
      {!failed && (
        <LoadingScreen
          ready={ready}
          progress={loadProgress}
          onEnter={onEnter}
        />
      )}
      <CustomCursor />
    </>
  );
}
