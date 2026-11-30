import { useEffect, useRef, useState, useCallback } from 'react';
import HuTaoStage from '../three/HuTaoStage.js';

/**
 * Owns the Three.js stage lifecycle and exposes an imperative handle so React
 * can drive her (chapter changes, pokes, resize) without re-rendering the 3D scene.
 */
export function useHuTaoStage() {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [progress, setProgress] = useState(0);
  const [pokeLine, setPokeLine] = useState(null);
  const [headScreen, setHeadScreen] = useState(null);

  useEffect(() => {
    if (!hostRef.current) return undefined;
    const stage = new HuTaoStage(hostRef.current, {
      onProgress: setProgress,
      onPokeLine: (line) => setPokeLine({ line, id: Date.now() }),
      onLoad: ({ ok }) => setStatus(ok ? 'ready' : 'error'),
    });
    stageRef.current = stage;

    const onPointerMove = (event) => {
      stage.look(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    };
    const onResize = () => stage.resize();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    // Keep the speech bubble pinned to her head without re-rendering React
    let raf = 0;
    let lastSend = 0;
    const follow = (now) => {
      raf = requestAnimationFrame(follow);
      if (now - lastSend < 100) return;
      lastSend = now;
      const pos = stage.headScreenPosition();
      if (pos) setHeadScreen(pos);
    };
    raf = requestAnimationFrame(follow);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
      stage.dispose();
      stageRef.current = null;
    };
  }, []);

  const setChapter = useCallback((index, options) => {
    stageRef.current?.setChapter(index, options);
  }, []);

  const poke = useCallback(() => {
    stageRef.current?.poke();
  }, []);

  const addScrollDelta = useCallback((delta) => {
    stageRef.current?.setScrollDelta(delta);
  }, []);

  const setStoryProgress = useCallback((progress) => {
    stageRef.current?.setStoryProgress(progress);
  }, []);

  return { hostRef, status, progress, pokeLine, headScreen, setChapter, poke, addScrollDelta, setStoryProgress };
}
