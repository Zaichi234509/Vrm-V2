import { useEffect, useRef } from 'react';

/** One lore chapter. Reveals itself and claims "active chapter" from the band observer. */
export default function StoryCard({ chapter, index, active, onEnter }) {
  const ref = useRef(null);
  const seen = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            seen.current = true;
            node.classList.add('is-visible');
            onEnter(index);
          }
        }
      },
      // the middle band of the viewport decides who is "on stage"
      { rootMargin: '-38% 0px -38% 0px', threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [index, onEnter]);

  return (
    <section
      ref={ref}
      className={`chapter${active ? ' is-active' : ''}`}
      data-chapter={index}
      aria-labelledby={`chapter-${chapter.id}-title`}
    >
      <div className="watermark" data-parallax="0.35" aria-hidden="true">
        {chapter.cn}
      </div>

      <article className="card">
        <p className="kicker">{chapter.kicker}</p>
        <h2 id={`chapter-${chapter.id}-title`}>
          {chapter.title}
        </h2>

        {chapter.body.map((paragraph, i) => (
          <p key={i} className={i === 0 ? 'lead' : undefined}>
            {paragraph}
          </p>
        ))}

        <blockquote>{chapter.quote}</blockquote>

        <dl className="facts">
          {chapter.facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        {index === 0 && (
          <p className="scroll-cue">
            Scroll to keep touring <span aria-hidden="true">↓</span>
          </p>
        )}
      </article>
    </section>
  );
}
