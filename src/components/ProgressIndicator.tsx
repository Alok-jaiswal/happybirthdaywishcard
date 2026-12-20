interface Props {
  index: number;
  total: number;
  onSelect: (i: number) => void;
}

/** Card counter "01 / 06" plus six animated progress dots. */
export default function ProgressIndicator({ index, total, onSelect }: Props) {
  return (
    <div className="progress" role="group" aria-label="Birthday card progress">
      <span className="progress__count" aria-live="polite">
        <strong>{String(index + 1).padStart(2, '0')}</strong>
        <span className="progress__sep">/</span>
        {String(total).padStart(2, '0')}
      </span>
      <div className="progress__dots">
        {Array.from({ length: total }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`progress__dot${i === index ? ' is-active' : ''}`}
            onClick={() => onSelect(i)}
            aria-label={`Go to card ${i + 1} of ${total}`}
            aria-current={i === index ? 'step' : undefined}
          />
        ))}
      </div>
    </div>
  );
}
