/** Brand, reading progress, current chapter, and the "say hi" button. */
export default function TopBar({ progress, chapterTitle, onPoke }) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-cn">胡桃</span>
        <span className="brand-en">A Butterfly&rsquo;s Tour</span>
      </div>

      <div className="progress-track" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="topbar-right">
        <span className="chapter-label">{chapterTitle}</span>
        <button type="button" className="ghost-button" onClick={onPoke}>
          Say hi ✦
        </button>
      </div>
    </header>
  );
}
