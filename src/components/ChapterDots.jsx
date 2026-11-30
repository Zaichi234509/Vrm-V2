/** Right-hand chapter pager. */
export default function ChapterDots({ chapters, current, onSelect }) {
  return (
    <nav className="dots" aria-label="Chapters">
      {chapters.map((chapter, i) => (
        <button
          key={chapter.id}
          type="button"
          className={i === current ? 'is-active' : undefined}
          aria-label={chapter.title}
          aria-current={i === current ? 'step' : undefined}
          title={chapter.title}
          onClick={() => onSelect(i)}
        />
      ))}
    </nav>
  );
}
