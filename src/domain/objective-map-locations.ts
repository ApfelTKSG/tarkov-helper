import catalog from './map-location-catalog.json' with { type: 'json' };
import type { GameSnapshot, MapLocations, Objective } from './game';
import { taskMaps } from './task-maps.ts';

export type MapLocationContext = Pick<GameSnapshot, 'mode' | 'maps'>;

export function isTransitObjective(objective: Objective) {
  return (
    objective.type === 'extract' &&
    ((objective.exitStatus?.length === 1 && objective.exitStatus[0] === 'Transition') ||
      /\btransit\b|トランジット/i.test(objective.originalDescription ?? objective.description))
  );
}

/** Task data supplies the route/exit; the map catalog supplies its actual coordinates. */
export function objectiveMapLocations(
  objective: Objective,
  mapId: string,
  context?: MapLocationContext,
) {
  if (objective.type !== 'extract' || !objective.maps?.includes(mapId)) return [];
  const snapshotMap = context?.maps.find((map) => map.id === mapId);
  const fallback = (catalog[context?.mode ?? 'regular'] as Record<string, MapLocations>)[mapId];
  const transits = snapshotMap?.transits ?? fallback?.transits ?? [];
  const extracts = snapshotMap?.extracts ?? fallback?.extracts ?? [];
  if (isTransitObjective(objective)) {
    const names =
      context?.maps ??
      Object.values(taskMaps).map((map) => ({ id: map.id, name: map.name, englishName: map.name }));
    const description = objective.originalDescription ?? objective.description;
    const compact = description.replace(/\s/g, '').toLowerCase();
    const destinations = names.filter(
      (map) =>
        map.id !== mapId &&
        [map.name, map.englishName].some((name) => {
          const normalized = name.replace(/\s/g, '').toLowerCase();
          const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
          return (
            compact.includes(`から${normalized}へ`) ||
            compact.includes(`から${normalized}に`) ||
            new RegExp(`\\bto\\s+${escaped}(?=\\s*\\(|$|[.,])`, 'i').test(description)
          );
        }),
    );
    // An ambiguous or unspecified destination never becomes a guessed marker.
    if (destinations.length !== 1) return [];
    return transits.filter((point) => point.map === destinations[0].id);
  }
  if (!objective.exitName) return [];
  const name = objective.exitName.trim().toLowerCase();
  return extracts.filter(
    (point) => point.faction !== 'scav' && point.name.trim().toLowerCase() === name,
  );
}
