import { ACTIVITIES, MAX_ACTIVITY_MIN, MIN_ACTIVITY_MIN, STEP_MIN, type ActivityId, type Plan } from '@cleanair/contracts';
import { formatMinutes } from '../../lib/format';
import { HoldButton } from '../HoldButton/HoldButton';
import { ActivityIcon, StumpsIcon } from '../Icons/Icons';
import './TrainingEditor.css';

interface TrainingEditorProps {
  plan: Plan;
  limitMessage: string | null;
  alreadyDefault: boolean;
  onChangeMinutes: (activityId: ActivityId, minutes: number) => void;
  onReset: () => void;
}

export function TrainingEditor({ plan, limitMessage, alreadyDefault, onChangeMinutes, onReset }: TrainingEditorProps) {
  const total = plan.minutes.warmup + plan.minutes.batting + plan.minutes.fielding + plan.minutes.running;

  return (
    <section className="co-panel" aria-labelledby="training-editor-heading" data-slot="training-editor">
      <div className="caw-editor-header">
        <div>
          <span className="co-eyebrow">Training</span>
          <h2 id="training-editor-heading">Customize training</h2>
        </div>
        <HoldButton
          label="RESET SIMULATION"
          onConfirm={onReset}
          alreadyDefault={alreadyDefault}
          testId="reset-button"
          slot="reset-button"
          icon={<StumpsIcon size={16} />}
        />
      </div>

      <div className="caw-editor-list">
        {ACTIVITIES.map((act) => {
          const val = plan.minutes[act.id];
          return (
            <div key={act.id} className="caw-editor-row" data-slot="editor-row">
              <div className="caw-editor-label-row">
                <label htmlFor={`minutes-${act.id}`} className="caw-editor-label">
                  <ActivityIcon id={act.id} size={15} />
                  {act.label}
                </label>
                <output className="co-mono caw-editor-out" data-testid={`minutes-out-${act.id}`}>
                  {formatMinutes(val)}
                </output>
              </div>
              <div className="caw-stepper-group">
                <button
                  type="button"
                  className="caw-ball-stepper"
                  aria-label={`Decrease ${act.label} minutes`}
                  disabled={val <= MIN_ACTIVITY_MIN}
                  onClick={() => onChangeMinutes(act.id, val - STEP_MIN)}
                >
                  −
                </button>
                <input
                  id={`minutes-${act.id}`}
                  type="range"
                  className="co-range"
                  min={MIN_ACTIVITY_MIN}
                  max={MAX_ACTIVITY_MIN}
                  step={STEP_MIN}
                  value={val}
                  onChange={(e) => onChangeMinutes(act.id, Number(e.target.value))}
                />
                <button
                  type="button"
                  className="caw-ball-stepper"
                  aria-label={`Increase ${act.label} minutes`}
                  disabled={val >= MAX_ACTIVITY_MIN}
                  onClick={() => onChangeMinutes(act.id, val + STEP_MIN)}
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="caw-editor-total" data-testid="editor-total-minutes" data-slot="editor-total">
        Total training duration: <strong className="co-mono">{formatMinutes(total)}</strong>
      </p>
      {limitMessage && (
        <p className="caw-editor-alert" role="alert" data-slot="editor-limit-message">
          {limitMessage}
        </p>
      )}
    </section>
  );
}
