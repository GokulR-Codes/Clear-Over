import { useMemo, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ACTIVITIES,
  DEFAULT_ORDER,
  type ActivityId,
  type ConcentrationSeries,
  type Plan,
} from '@cleanair/contracts';
import { formatClock, optimize, roundHalfUp, simulate } from '../../lib/engineAdapter';
import { formatMinutes, formatPct, formatUg } from '../../lib/format';
import { moveEarlier, moveItem, moveLater } from '../../lib/reorder';
import { ActivityIcon, PinIcon } from '../Icons/Icons';
import './ScheduleStudio.css';

const LABEL_BY_ID = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a.label])) as Record<ActivityId, string>;

interface SortableChipProps {
  id: ActivityId;
  minutes: number;
  index: number;
  totalCount: number;
  keepWarmupFirst: boolean;
  onMoveEarlier: () => void;
  onMoveLater: () => void;
}

function SortableChip({
  id,
  minutes,
  index,
  totalCount,
  keepWarmupFirst,
  onMoveEarlier,
  onMoveLater,
}: SortableChipProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="caw-schedule-chip"
      data-slot="schedule-chip"
      data-state={isDragging ? 'dragging' : 'default'}
      data-testid={`schedule-chip-${id}`}
    >
      <div className="caw-chip-top">
        <span className="caw-chip-rank co-mono">{index + 1}</span>
        <button
          type="button"
          className="caw-drag-handle"
          aria-label={`Drag to reorder ${LABEL_BY_ID[id]}`}
          {...attributes}
          {...listeners}
        >
          <ActivityIcon id={id} size={15} />
          <span>{LABEL_BY_ID[id]}</span>
          {keepWarmupFirst && id === 'warmup' && <PinIcon size={12} />}
        </button>
      </div>
      <div className="caw-chip-bottom">
        <span className="co-mono caw-chip-min">{formatMinutes(minutes)}</span>
        <div className="caw-chip-controls">
          <button
            type="button"
            aria-label={`Move ${LABEL_BY_ID[id]} earlier`}
            data-testid={`move-earlier-${id}`}
            disabled={index === 0}
            onClick={onMoveEarlier}
          >
            ←
          </button>
          <button
            type="button"
            aria-label={`Move ${LABEL_BY_ID[id]} later`}
            data-testid={`move-later-${id}`}
            disabled={index === totalCount - 1}
            onClick={onMoveLater}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}

interface ScheduleStudioProps {
  plan: Plan;
  series: ConcentrationSeries;
  onChangeOrder: (order: ActivityId[]) => void;
  onApplyPlan: (plan: Plan) => void;
}

export function ScheduleStudio({ plan, series, onChangeOrder, onApplyPlan }: ScheduleStudioProps) {
  const [showRecommendation, setShowRecommendation] = useState(false);
  const [undo, setUndo] = useState<{ before: Plan; after: Plan } | null>(null);
  const [keepWarmupFirst, setKeepWarmupFirst] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const totalMinutes = plan.minutes.warmup + plan.minutes.batting + plan.minutes.fielding + plan.minutes.running;

  const conventionalSim = useMemo(
    () => simulate({ ...plan, order: [...DEFAULT_ORDER] }, series, 'hourly'),
    [plan, series],
  );
  const currentSim = useMemo(() => simulate(plan, series, 'hourly'), [plan, series]);
  // Use the same search range and step as the engine's evidence alerts.
  const optResult = useMemo(
    () => showRecommendation && totalMinutes > 0
      ? optimize({ plan, objective: 'order-and-start', keepWarmupFirst }, series)
      : null,
    [showRecommendation, totalMinutes, plan, series, keepWarmupFirst],
  );

  const undoPlan = undo && undo.after.groundId === plan.groundId && undo.after.date === plan.date &&
    undo.after.startMinute === plan.startMinute &&
    plan.order.every((id, i) => id === undo.after.order[i] && plan.minutes[id] === undo.after.minutes[id])
    ? undo.before : null;

  const changeOrder = (order: ActivityId[]) => {
    setUndo({ before: plan, after: { ...plan, order } });
    onChangeOrder(order);
    setShowRecommendation(false);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = plan.order.indexOf(active.id as ActivityId);
    const newIdx = plan.order.indexOf(over.id as ActivityId);
    if (oldIdx < 0 || newIdx < 0) return;
    changeOrder(moveItem(plan.order, oldIdx, newIdx));
  };

  const handleUseRecommended = () => {
    if (!optResult) return;
    setUndo({ before: plan, after: optResult.recommendedPlan });
    setShowRecommendation(false);
    onApplyPlan(optResult.recommendedPlan);
  };

  const handleUndo = () => {
    if (!undoPlan) return;
    onApplyPlan(undoPlan);
    setUndo(null);
    setShowRecommendation(false);
  };

  const diffFromConv = roundHalfUp(currentSim.totalUg - conventionalSim.totalUg, 1);

  return (
    <section className="co-panel" aria-labelledby="schedule-studio-heading" data-slot="schedule-studio">
      <div className="caw-studio-header">
        <div>
          <span className="co-eyebrow">Batting order</span>
          <h2 id="schedule-studio-heading">Rearrange your drills</h2>
        </div>
        <span className="caw-studio-badge" data-slot="studio-mode-note">
          Hour-by-hour estimate
        </span>
      </div>

      <p className="caw-minutes-line" data-testid="minutes-preserved" data-slot="minutes-preserved">
        Training minutes: <strong className="co-mono">{totalMinutes} → {totalMinutes}</strong> (unchanged)
      </p>

      <div className="caw-schedule-group" data-slot="schedule-conventional">
        <h3>
          Conventional order — <span className="co-mono">{formatUg(conventionalSim.totalUg)} µg</span>
        </h3>
        <div className="caw-bar-row">
          {DEFAULT_ORDER.map((id) => {
            const mins = plan.minutes[id];
            if (mins === 0) return null;
            return (
              <div key={id} className="caw-bar-segment" style={{ flexGrow: mins }}>
                <ActivityIcon id={id} size={13} /> {LABEL_BY_ID[id]} ({mins}m)
              </div>
            );
          })}
        </div>
      </div>

      <div className="caw-schedule-group" data-slot="schedule-yours">
        <h3>
          Your arrangement — <span className="co-mono" data-testid="studio-current-ug">{formatUg(currentSim.totalUg)} µg</span>{' '}
          <small className="caw-diff-note">
            ({diffFromConv === 0 ? 'same as conventional' : `${diffFromConv > 0 ? '+' : ''}${formatUg(diffFromConv)} µg vs conventional`})
          </small>
        </h3>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={plan.order} strategy={horizontalListSortingStrategy}>
            <div className="caw-chip-list">
              {plan.order.map((id, idx) => (
                <SortableChip
                  key={id}
                  id={id}
                  minutes={plan.minutes[id]}
                  index={idx}
                  totalCount={plan.order.length}
                  keepWarmupFirst={keepWarmupFirst}
                  onMoveEarlier={() => changeOrder(moveEarlier(plan.order, id))}
                  onMoveLater={() => changeOrder(moveLater(plan.order, id))}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      <div className="caw-studio-actions">
        <button
          type="button"
          className="co-btn-primary"
          data-slot="find-lower-button"
          data-testid="find-lower-button"
          disabled={totalMinutes === 0}
          onClick={() => setShowRecommendation(true)}
        >
          Find a lower-exposure arrangement
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={keepWarmupFirst}
          className="co-btn-secondary"
          onClick={() => setKeepWarmupFirst((v) => !v)}
        >
          <PinIcon size={14} /> Keep warm-up first: {keepWarmupFirst ? 'On' : 'Off'}
        </button>

        {undoPlan && (
          <button type="button" className="co-btn-secondary" data-slot="undo-button" onClick={handleUndo}>
            Undo
          </button>
        )}

        {optResult && (
          <span className="caw-eval-pill co-mono" role="status">
            Evaluated {optResult.candidatesEvaluated} arrangements
          </span>
        )}
      </div>

      {optResult && (
        <div
          className={`caw-review-card ${optResult.meaningful ? 'is-meaningful' : 'is-minimal'}`}
          data-slot="schedule-recommended"
          data-state={optResult.meaningful ? 'meaningful' : 'minimal'}
        >
          <h3>
            {optResult.savedUg < 0 ? 'Lowest with warm-up first' : 'Recommended'} — {formatClock(optResult.recommendedPlan.startMinute)} —{' '}
            <span className="co-mono">{formatUg(optResult.recommended.totalUg)} µg</span>{' '}
            ({optResult.savedUg < 0 ? `+${formatUg(-optResult.savedUg)} µg` :
              optResult.savedUg > 0 ? `−${formatUg(optResult.savedUg)} µg / −${formatPct(optResult.savedPct)}` : '0.0% change'})
          </h3>
          <div className="caw-bar-row">
            {optResult.recommendedPlan.order.map((id) => {
              const mins = optResult.recommendedPlan.minutes[id];
              if (mins === 0) return null;
              return (
                <div key={id} className="caw-bar-segment is-rec" style={{ flexGrow: mins }}>
                  {LABEL_BY_ID[id]} ({mins}m)
                </div>
              );
            })}
          </div>
          <ul>
            {optResult.reasons.map((reason, i) => (
              <li key={i}>{reason}</li>
            ))}
          </ul>
          <button
            type="button"
            className="co-btn-primary"
            data-slot="use-recommended-button"
            disabled={optResult.savedUg < 0}
            onClick={handleUseRecommended}
          >
            Use this arrangement
          </button>
        </div>
      )}
    </section>
  );
}
