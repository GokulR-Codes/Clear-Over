import type { Ground } from '@cleanair/contracts';
import { CheckIcon, GroundOvalIcon, HighwayIcon } from '../Icons/Icons';
import './GroundSelector.css';

interface GroundSelectorProps {
  grounds: Ground[];
  selectedId: string;
  onSelect: (groundId: string) => void;
}

export function GroundSelector({ grounds, selectedId, onSelect }: GroundSelectorProps) {
  return (
    <section aria-labelledby="ground-selector-heading" data-slot="ground-selector">
      <span className="co-eyebrow">The toss</span>
      <h2 id="ground-selector-heading">Set up your session</h2>
      <div className="caw-ground-grid" role="radiogroup" aria-labelledby="ground-selector-heading">
        {grounds.map((ground) => {
          const checked = ground.id === selectedId;
          const isHighway = ground.description.toLowerCase().includes('highway');
          return (
            <label
              key={ground.id}
              className="caw-ground-option"
              data-slot="ground-option"
              data-state={checked ? 'selected' : 'default'}
            >
              <input
                type="radio"
                name="ground"
                value={ground.id}
                checked={checked}
                onChange={() => onSelect(ground.id)}
                className="co-sr-only"
              />
              <span className="caw-ground-icon">
                <GroundOvalIcon size={20} />
              </span>
              <span className="caw-ground-text">
                <strong data-slot="ground-name">
                  {ground.name}
                  {isHighway && (
                    <span className="caw-hw-badge" title="Near highway">
                      <HighwayIcon size={12} />
                    </span>
                  )}
                </strong>
                <span data-slot="ground-description">{ground.description}</span>
              </span>
              {checked && (
                <span className="caw-ground-check" aria-hidden="true">
                  <CheckIcon size={15} />
                </span>
              )}
            </label>
          );
        })}
      </div>
    </section>
  );
}
