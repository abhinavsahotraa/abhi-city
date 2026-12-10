import { MapConfig } from '../types.js';
import { mrWorldwideMap } from './mrWorldwide.js';
import { deathValleyMap } from './deathValley.js';
import { neonMetropolisMap } from './neonMetropolis.js';
import { rivieraGoldMap } from './rivieraGold.js';

export const MAPS: Record<string, MapConfig> = {
  [mrWorldwideMap.id]: mrWorldwideMap,
  [death_valley_id()]: deathValleyMap,
  [neonMetropolisMap.id]: neonMetropolisMap,
  [rivieraGoldMap.id]: rivieraGoldMap,
};

function death_valley_id() {
  return deathValleyMap.id;
}

export const MAP_LIST: MapConfig[] = [
  mrWorldwideMap,
  deathValleyMap,
  neonMetropolisMap,
  rivieraGoldMap,
];

export function getMapById(mapId: string): MapConfig {
  return MAPS[mapId] ?? mrWorldwideMap;
}
