/** Loading veil while the 17 MB VRM streams in (scroll still works underneath). */
export default function Loader({ status, progress }) {
  const hidden = status === 'ready' || status === 'error';
  return (
    <div className={`loader${hidden ? ' is-hidden' : ''}`} aria-live="polite" aria-hidden={hidden}>
      <div className="loader-inner">
        <div className="loader-portrait">
          <img src="/hutao.png" alt="" />
        </div>
        <div className="loader-title">
          胡桃 <span>Hu Tao</span>
        </div>
        <p className="loader-sub">
          {status === 'error' ? 'Her model could not load — the story still works.' : 'Summoning the 77th Director…'}
        </p>
        <div className="loader-track">
          <div className="loader-fill" style={{ width: `${Math.max(6, progress)}%` }} />
        </div>
        <p className="loader-hint">{progress > 0 ? `${progress}%` : 'lighting the lanterns'}</p>
      </div>
    </div>
  );
}
