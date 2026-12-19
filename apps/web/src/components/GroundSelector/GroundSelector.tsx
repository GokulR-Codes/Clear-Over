import type { Ground } from '@cleanair/contracts';
export function GroundSelector({
  grounds,
  selectedId,
  onSelect,
}: {
  grounds: Ground[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <label>
      Practice ground
      <select value={selectedId} onChange={(e) => onSelect(e.target.value)}>
        {grounds.map((g) => (
          <option value={g.id} key={g.id}>
            {g.name}
          </option>
        ))}
      </select>
    </label>
  );
}
