import { memo, useMemo, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ACTIVITIES,
  MAX_ACTIVITY_MIN,
  STEP_MIN,
  type ActivityId,
  type ConcentrationSeries,
  type Plan,
  type SimulationResult,
} from '@cleanair/contracts/constants';
import { optimize } from '../../lib/engineAdapter';
import { formatUg, istClock } from '../../lib/format';
import { moveItem } from '../../lib/reorder';
import { useReducedMotion } from '../../lib/motion';
import { ActivityIcon, PinIcon } from '../Icons/Icons';
import { HoldButton } from '../HoldButton/HoldButton';
import './ScheduleStudio.css';

const label = (id: ActivityId) => ACTIVITIES.find((a) => a.id === id)!.label;
interface Props {
  plan: Plan;
  series: ConcentrationSeries;
  simulation: SimulationResult;
  alreadyDefault: boolean;
  limitMessage: string | null;
  onReset: () => void;
  onMinutes: (id: ActivityId, minutes: number) => void;
  onChangeOrder: (order: ActivityId[]) => void;
  onApplyPlan: (plan: Plan) => void;
}
function Drill({
  id,
  simulation,
  index,
  lock,
  move,
  onMinutes,
}: {
  id: ActivityId;
  simulation: SimulationResult;
  index: number;
  lock: boolean;
  move: (from: number, to: number) => void;
  onMinutes: Props['onMinutes'];
}) {
  const fixed = lock && id === 'warmup',
    reduced = useReducedMotion();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({
    id,
    disabled: fixed,
    transition: reduced ? null : { duration: 200, easing: 'ease-out' },
  });
  const minutes = simulation.plan.minutes[id],
    name = label(id);
  const mass = simulation.activities.find((a) => a.id === id)?.inhaledUg ?? 0;
  const share = simulation.totalUg ? Math.round((100 * mass) / simulation.totalUg) : 0;
  return (
    <div
      ref={setNodeRef}
      className="drill"
      data-testid={'schedule-chip-' + id}
      data-dragging={isDragging}
      data-over={isOver && !fixed}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <span className="rank">{index + 1}</span>
      <button
        className="drag"
        disabled={fixed}
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={'Drag to reorder ' + name}
        title="Drag or use Alt and an arrow key"
        onKeyDown={(e) => {
          if (e.altKey && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            move(index, index + (e.key === 'ArrowUp' ? -1 : 1));
          } else listeners?.onKeyDown?.(e);
        }}
      >
        <span aria-hidden="true">{fixed ? <PinIcon size={16} /> : '⠿'}</span>
      </button>
      <strong>
        <ActivityIcon id={id} size={21} /> {name}
      </strong>
      <span className="drill-mass">
        {formatUg(mass)} µg <small>{share}%</small>
      </span>
      <div className="steps">
        <button
          aria-label={'Decrease ' + name + ' minutes'}
          disabled={!minutes}
          onClick={() => onMinutes(id, minutes - STEP_MIN)}
        >
          −
        </button>
        <span>{minutes} min</span>
        <button
          aria-label={'Increase ' + name + ' minutes'}
          disabled={minutes >= MAX_ACTIVITY_MIN}
          onClick={() => onMinutes(id, minutes + STEP_MIN)}
        >
          +
        </button>
      </div>
      <div className="moves">
        <button
          aria-label={'Move ' + name + ' earlier'}
          data-testid={'move-earlier-' + id}
          title={'Move ' + name + ' earlier'}
          disabled={index <= (lock ? 1 : 0)}
          onClick={() => move(index, index - 1)}
        >
          <span aria-hidden="true">↑</span>
        </button>
        <button
          aria-label={'Move ' + name + ' later'}
          data-testid={'move-later-' + id}
          title={'Move ' + name + ' later'}
          disabled={fixed || index === 3}
          onClick={() => move(index, index + 1)}
        >
          <span aria-hidden="true">↓</span>
        </button>
      </div>
    </div>
  );
}

export const ScheduleStudio = memo(function ScheduleStudio({
  plan,
  series,
  simulation,
  alreadyDefault,
  limitMessage,
  onReset,
  onMinutes,
  onChangeOrder,
  onApplyPlan,
}: Props) {
  const [lock, setLock] = useState(false);
  const [searchTime, setSearchTime] = useState(false);
  const [preview, setPreview] = useState(false);
  const [undo, setUndo] = useState<{ before: Plan; after: Plan } | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const result = useMemo(
    () =>
      preview && simulation.totalMinutes
        ? optimize(
            { plan, objective: searchTime ? 'order-and-start' : 'order', keepWarmupFirst: lock },
            series,
          )
        : null,
    [preview, simulation.totalMinutes, plan, searchTime, lock, series],
  );
  const change = (after: Plan) => {
    setUndo({ before: plan, after });
    setPreview(false);
    if (after.startMinute === plan.startMinute) onChangeOrder(after.order);
    else onApplyPlan(after);
  };
  const move = (from: number, to: number) => {
    if (from === to || Math.min(from, to) < (lock ? 1 : 0) || Math.max(from, to) >= plan.order.length) return;
    change({ ...plan, order: moveItem(plan.order, from, to) });
  };
  const canUndo =
    undo &&
    (!lock || undo.before.order[0] === 'warmup') &&
    JSON.stringify(undo.after) === JSON.stringify(plan);
  const improvement = result && result.recommended.totalUg < result.baseline.totalUg;
  return (
    <section id="drills" className="co-panel lineup" aria-labelledby="lineup-title">
      <div className="spread">
        <div>
          <h2 id="lineup-title">Training lineup</h2>
        </div>
        <strong className="co-mono" data-testid="editor-total-minutes">
          {simulation.totalMinutes} min · {formatUg(simulation.totalUg)} µg
        </strong>
      </div>
      <div className="spread">
        <label>
          <input
            type="checkbox"
            checked={lock}
            onChange={(e) => {
              const checked = e.target.checked;
              setLock(checked);
              setUndo(null);
              setPreview(false);
              if (checked && plan.order[0] !== 'warmup')
                onChangeOrder(moveItem(plan.order, plan.order.indexOf('warmup'), 0));
            }}
          />{' '}
          Keep warm-up first
        </label>
        <small>Drag to reorder or use the arrow buttons.</small>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over)
            move(plan.order.indexOf(active.id as ActivityId), plan.order.indexOf(over.id as ActivityId));
        }}
      >
        <SortableContext items={plan.order} strategy={verticalListSortingStrategy}>
          {plan.order.map((id, index) => (
            <Drill key={id} {...{ id, index, simulation, lock, move, onMinutes }} />
          ))}
        </SortableContext>
      </DndContext>
      <span className="co-sr-only" role="status">
        {plan.order.map(label).join(', ')} · {simulation.totalMinutes} minutes
      </span>
      {!simulation.totalMinutes && <p>No training minutes selected. Add five minutes to a drill to start.</p>}
      {limitMessage && <p role="alert">{limitMessage}</p>}
      <div className="spread optimizer">
        <label>
          <input
            type="checkbox"
            checked={searchTime}
            onChange={(e) => {
              setSearchTime(e.target.checked);
              setPreview(false);
            }}
          />{' '}
          Include other start times
        </label>
        <button
          className="co-btn-primary magnetic"
          data-testid="find-lower-button"
          disabled={!simulation.totalMinutes}
          onClick={() => setPreview(true)}
        >
          <span>Find better order</span>
        </button>
        {canUndo && (
          <button
            className="co-btn-secondary"
            onClick={() => {
              onApplyPlan(undo.before);
              setUndo(null);
              setPreview(false);
            }}
          >
            Undo
          </button>
        )}
        <HoldButton
          label="Discard edits"
          alreadyDefault={alreadyDefault}
          onConfirm={() => {
            setPreview(false);
            setUndo(null);
            onReset();
          }}
        />
      </div>
      <small>Optimization keeps every drill’s minutes.</small>
      {result && (
        <div className="proposal" role="status">
          <p>
            Current · {istClock(plan.startMinute)} IST · {plan.order.map(label).join(' → ')} ·{' '}
            {formatUg(result.baseline.totalUg)} µg
          </p>
          {improvement ? (
            <>
              <p>
                Recommended — {istClock(result.recommendedPlan.startMinute)} IST ·{' '}
                {result.recommendedPlan.order.map(label).join(' → ')} · {formatUg(result.recommended.totalUg)}{' '}
                µg
              </p>
              <strong>
                −{formatUg(result.baseline.totalUg - result.recommended.totalUg)} µg ·{' '}
                {simulation.totalMinutes} min
              </strong>{' '}
              <button className="co-btn-primary" onClick={() => change(result.recommendedPlan)}>
                Apply new order
              </button>
            </>
          ) : (
            <p>
              {searchTime
                ? 'No better arrangement found in the search.'
                : 'No better arrangement found for this time.'}
            </p>
          )}
        </div>
      )}
    </section>
  );
});
