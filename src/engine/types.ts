export type Element = 'feu' | 'air' | 'eau' | 'terre' | 'ether';

export type IntegrityState =
  | 'stable'
  | 'fragilise'
  | 'fissure'
  | 'critique'
  | 'rupture';

export function getIntegrityState(integrity: number): IntegrityState {
  if (integrity <= 0) return 'rupture';
  if (integrity <= 25) return 'critique';
  if (integrity <= 50) return 'fissure';
  if (integrity <= 75) return 'fragilise';
  return 'stable';
}

export const INTEGRITY_STATE_LABELS: Record<IntegrityState, string> = {
  stable: 'Scellée',
  fragilise: 'Fragilisée',
  fissure: 'Éveillée',
  critique: 'Critique',
  rupture: 'Brisée',
};

export function formatIntegrityState(
  integrity: number,
  broken: boolean = false
): string {
  if (broken) return 'Brisée';
  return INTEGRITY_STATE_LABELS[getIntegrityState(integrity)];
}

export function isAwakenedIntegrity(integrity: number): boolean {
  return integrity > 0 && integrity <= 50;
}

export type DemonologistSealId =
  | 'sceau-pentacle'
  | 'sceau-orfevre'
  | 'sceau-braise'
  | 'sceau-kintsugi'
  | 'sceau-martyr'
  | 'sceau-archiviste';

export type AchievementId =
  | 'premier-eveil'
  | 'premiere-rupture'
  | 'maitre-kintsugi'
  | 'premier-cercle'
  | 'conquerant-abime'
  | 'chasseur-demons'
  | 'bestiaire-complet'
  | 'collectionneur'
  | 'serment-sang'
  | 'eclipse-totale';

export type AbilityKeyword =
  | 'egide'
  | 'ancre'
  | 'perce_sceau'
  | 'transmutation'
  | 'symbiose'
  | 'miroir'
  | 'osmose'
  | 'purge'
  | 'fiel'
  | 'siphon'
  | 'baume'
  | 'alchimie'
  | 'martyre'
  | 'elan'
  | 'heritage'
  | 'recolte';

export type AbilityPhase = 'mint' | 'awakened' | 'rupture';

export type AbilityCondition =
  | 'always'
  | 'friction'
  | 'pressure'
  | 'maintenance'
  | 'control';

export type AbilityResource = 'essence' | 'goldPowder';

export interface RelicAbility {
  keyword: AbilityKeyword;
  value?: number;
  condition?: AbilityCondition;
  resource?: AbilityResource;
  maxUsesPerDuel?: number;
  extraFragment?: boolean;
  purgeSquadOnBreak?: boolean;
}

export interface RelicAbilities {
  mint?: RelicAbility;
  awakened?: RelicAbility;
  rupture?: RelicAbility;
}

export interface DuelBonusLoot {
  essence: number;
  goldPowder: number;
  fragments: number;
}

export interface AbilityTriggerPreview {
  id: string;
  sourceName: string;
  vertexId: number;
  side: 'player' | 'enemy';
  phase: AbilityPhase | 'enemy';
  keyword: AbilityKeyword;
  label: string;
  detail: string;
  useKey?: string;
}

export interface ScarRecord {
  id: string;
  label: string;
  detail: string;
  turnOrContext: string;
  kind: 'awakening' | 'kintsugi' | 'reconstruction' | 'scarification' | 'fracture';
}

export interface AwakenedBonus {
  flowCCW: number;
  flowCW: number;
  relayPower: number;
  relayDirection: 'ccw' | 'cw' | 'both' | 'none';
  description: string;
}

export interface RelicInstance {
  instanceId: string;
  templateId: string;
  name: string;
  epithet: string;
  lore: string;
  element: Element;
  baseFlowCCW: number;
  baseFlowCW: number;
  awakenedBonus: AwakenedBonus;
  abilities: RelicAbilities;
  integrity: number;
  maxIntegrity: number;
  taint: number;
  gilded: boolean;
  sleeved: boolean;
  sleeveShield: number;
  broken: boolean;
  scars: ScarRecord[];
  duelsSurvived: number;
}

export interface EnemyRelic {
  id: string;
  name: string;
  element: Element;
  flowCCW: number;
  flowCW: number;
  awakened: boolean;
  integrity: number;
  maxIntegrity: number;
  /** Optional relay power when awakened */
  relayPower: number;
  relayDirection: 'ccw' | 'cw' | 'both' | 'none';
  ability?: RelicAbility;
}

export function isMintFaceActive(
  relic: Pick<RelicInstance, 'integrity' | 'broken'>
): boolean {
  return !relic.broken && relic.integrity > 50;
}

export function isAwakenedFaceActive(
  relic: Pick<RelicInstance, 'integrity' | 'broken' | 'gilded'>
): boolean {
  return !relic.broken && (relic.integrity <= 50 || relic.gilded);
}

export function isDoubleStateKintsugi(
  relic: Pick<RelicInstance, 'integrity' | 'broken' | 'gilded'>
): boolean {
  return !relic.broken && relic.gilded && relic.integrity > 50;
}

export type Owner = 'player' | 'enemy' | 'neutral';

export interface InteriorPointState {
  id: number; // 0..4 corresponding to I1..I5
  element: Element;
  gauge: number; // -3..+3 (positive = player, negative = enemy)
  owner: Owner;
}

export interface DeployedPlayerRelic {
  relicId: string;
  sleeping: boolean;
  ultimateChanneling: boolean;
  deployedAtTurn: number;
}

export interface WheelSlot {
  vertexId: number; // 0..4 corresponding to E1..E5
  playerRelic: DeployedPlayerRelic | null;
  enemyRelic: EnemyRelic | null;
}

export type DemonId =
  | 'greffier'
  | 'encenseur'
  | 'tisserande'
  | 'verrier'
  | 'falsificateur'
  | 'collecteur'
  | 'archiviste'
  | 'horloger';

export interface TransgressionState {
  demonId: DemonId;
  name: string;
  description: string;
  /** For Tisserande: interior point id (0..4) whose affinities are inverted on even turns, or null */
  invertedInteriorId: number | null;
  /** For Falsificateur: E->I link key `${vertexId}-${direction}` whose player flux is siphoned (-2), or null */
  falsifiedLink: { vertexId: number; direction: 'ccw' | 'cw' } | null;
  /** For Archiviste du Néant: exterior vertex id (0..4) hit by Décret d'Oubli (-1 flux, +4 wear), or null */
  oblivionVertex: number | null;
  /** For Encenseur de Cendre: interior point id (0..4) where positive player shift is capped to +1 unless fed by an Awakened relic */
  smotheredInteriorId: number | null;
  /** For Verrier d'Obsidienne: exterior vertex id (0..4) where Mint relics take +6 wear and Awakened relics gain +1 Flux */
  brittleVertex: number | null;
  /** For Collecteur de Dîme: interior point id (0..4) demanding tribute (player control or >=1 flux) or dealing 1 direct Cohesion damage */
  titheInteriorId: number | null;
  /** For Horloger Astral: exterior vertex id (0..4) locked by celestial pendulum (+1 enemy CW, -1 player CCW, +3 wear; every 3rd turn enemies gain +1 CW relay) */
  clockworkVertex: number | null;
}

export interface TelegraphedEnemyAction {
  kind: 'deploy' | 'move' | 'reinforce';
  description: string;
  targetVertex: number;
  fromVertex?: number;
  relicName: string;
  element: Element;
  flowCCW: number;
  flowCW: number;
}

export interface DemonProfile {
  id: DemonId;
  circle: number; // 1, 2, 3, 4
  name: string;
  title: string;
  maxCohesion: number;
  transgressionName: string;
  transgressionSummary: string;
  rewardEssence: number;
  rewardGold: number;
}

export interface LinkPreview {
  vertexId: number;
  direction: 'ccw' | 'cw';
  interiorId: number;
  playerFlux: number;
  enemyFlux: number;
  netFlux: number;
  playerResonance: 'friendly' | 'opposed' | 'neutral' | 'ether';
  enemyResonance: 'friendly' | 'opposed' | 'neutral' | 'ether';
  falsified: boolean;
  invertedPoint: boolean;
}

export interface RelayPreview {
  fromInteriorId: number;
  toInteriorId: number;
  direction: 'ccw' | 'cw';
  side: 'player' | 'enemy';
  power: number;
}

export interface InteriorPointPreview {
  id: number;
  element: Element;
  gaugeBefore: number;
  gaugeAfter: number;
  ownerBefore: Owner;
  ownerAfter: Owner;
  incomingPlayerFlux: number;
  incomingEnemyFlux: number;
  netFlux: number;
  invertedAffinities: boolean;
  smothered: boolean;
  titheMarked: boolean;
  titheTriggered: boolean;
}

export interface WearReason {
  label: string;
  delta: number; // negative = damage, positive = shield/mitigation
}

export interface RelicWearPreview {
  relicId: string;
  relicName: string;
  vertexId: number;
  integrityBefore: number;
  integrityAfter: number;
  totalWear: number;
  shieldAbsorbed: number;
  sleeveRemainingAfter: number;
  taintAdded: number;
  integrityHealed: number;
  shieldGranted: number;
  taintRemoved: number;
  willAwaken: boolean;
  willBreak: boolean;
  reasons: WearReason[];
}

export interface TurnPreview {
  links: LinkPreview[];
  relays: RelayPreview[];
  interiorPoints: InteriorPointPreview[];
  playerControlledBefore: number;
  playerControlledAfter: number;
  enemyControlledBefore: number;
  enemyControlledAfter: number;
  playerPentacleResonance: boolean;
  enemyPentacleResonance: boolean;
  playerPentacleBonusDamage: number;
  damageToEnemy: number;
  damageToPlayer: number;
  bonusDamageToEnemy: number;
  bonusDamageToPlayer: number;
  playerCohesionHealed: number;
  bonusPaNextTurn: number;
  resetGrimoireCooldowns: boolean;
  bonusLoot: DuelBonusLoot;
  triggeredAbilities: AbilityTriggerPreview[];
  enemyCohesionAfter: number;
  playerCohesionAfter: number;
  relicWear: RelicWearPreview[];
  willWin: boolean;
  willLose: boolean;
}

export interface GrimoireEntry {
  relicId: string;
  /** Turns remaining before ready again (0 = ready or deployed) */
  cooldownTurns: number;
  /** Turn index when the relic first becomes naturally available in the hybrid cycle */
  cycleReadyTurn: number;
}

export interface DuelLogEntry {
  turn: number;
  summary: string;
}

export interface DuelActionSnapshot {
  label: string;
  pa: number;
  relics: Record<string, RelicInstance>;
  grimoire: GrimoireEntry[];
  slots: WheelSlot[];
  freeScarifyUsed: boolean;
}

export interface DuelState {
  circle: number;
  pactLevel: number;
  activeSealId: DemonologistSealId | null;
  freeScarifyUsed: boolean;
  demon: DemonProfile;
  turn: number;
  pa: number;
  maxPa: number;
  playerCohesion: number;
  playerMaxCohesion: number;
  enemyCohesion: number;
  enemyMaxCohesion: number;
  /** Copies of the expedition squad relics used in this duel */
  relics: Record<string, RelicInstance>;
  grimoire: GrimoireEntry[];
  slots: WheelSlot[];
  interiorPoints: InteriorPointState[];
  transgression: TransgressionState;
  enemyIntents: TelegraphedEnemyAction[];
  /** Enemy reserves queue for deterministic AI deployment */
  enemyReserveIndex: number;
  abilityUses: Record<string, number>;
  pendingLoot: DuelBonusLoot;
  /** Undo history stack for player actions within the current turn (cleared on resolveTurn) */
  undoStack: DuelActionSnapshot[];
  status: 'ongoing' | 'victory' | 'defeat';
  log: DuelLogEntry[];
}

export interface WorkshopResources {
  essence: number;
  goldPowder: number;
  fragments: number;
}

export interface ExpeditionLoot {
  essence: number;
  goldPowder: number;
  fragments: number;
  newRelicIds: string[];
}

export interface ExpeditionState {
  seed: number;
  pactLevel: number;
  activeSealId: DemonologistSealId;
  circleDemons: DemonId[];
  currentCircle: number; // 1..4
  maxCircles: number;
  squadIds: string[];
  /** Relics actively mutated during the expedition (integrity, taint, broken, scars) */
  expeditionRelics: Record<string, RelicInstance>;
  playerCohesion: number;
  playerMaxCohesion: number;
  unsecuredLoot: ExpeditionLoot;
  /** Pending 1-of-3 relic draft choices offered upon defeating a Circle, or null once picked */
  pendingRelicDraft: string[] | null;
  completedCircles: number[];
  resolvedEventCircles: number[];
  activeDuel: DuelState | null;
  phase: 'duel' | 'extraction' | 'victory' | 'defeat';
}

export interface CampaignState {
  collection: Record<string, RelicInstance>;
  squadIds: string[];
  resources: WorkshopResources;
  expeditionsCompleted: number;
  expeditionsLost: number;
  /** Deterministic route seed for the next expedition (rotates demon variants & sanctuaries) */
  nextExpeditionSeed: number;
  /** Highest Pact level unlocked (0..5) */
  highestUnlockedPact: number;
  /** Highest Pact level cleared across all 4 Circles (-1 if none yet) */
  highestClearedPact: number;
  /** Currently selected Pact level for launching expeditions (0..highestUnlockedPact) */
  selectedPactLevel: number;
  /** Unlocked major Demonologist Seals */
  unlockedSeals: DemonologistSealId[];
  /** Equipped major Demonologist Seal for expeditions */
  selectedSealId: DemonologistSealId;
  /** Unlocked occult achievements / masteries */
  unlockedAchievements: AchievementId[];
  /** List of DemonIds defeated at least once (for Bestiaire tracking) */
  defeatedDemons: DemonId[];
  /** Whether the step-by-step scripted tutorial is currently active */
  tutorialActive?: boolean;
  /** Whether the player has completed or skipped the tutorial at least once */
  tutorialCompleted?: boolean;
  /** Whether the opening tutorial welcome modal in Turn 1 has been dismissed */
  tutorialIntroSeen?: boolean;
  activeExpedition: ExpeditionState | null;
}
