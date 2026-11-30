/**
 * Cantines: deterministic teaching experiment, not measured canteen outcomes.
 * Shared by the article, Three.js scene, Node reproduction and video replay.
 * No DOM, clock, network or third-party dependencies in this module.
 */
export const DEFAULT_SEED = 20261130;
export const SPLIT = Object.freeze({ train: 120, calibration: 40, test: 60 });
export const WEEKDAYS = Object.freeze(['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']);
export const FEATURE_NAMES = Object.freeze(['constante', 'réservations − 200', 'sorties annoncées', 'mardi', 'mercredi', 'jeudi', 'vendredi']);
export const STRATEGIES = Object.freeze([
  { id: 'reservations', label: 'Toutes les réservations' },
  { id: 'moyenne', label: 'La moyenne passée' },
  { id: 'contexte', label: 'Une règle par jour' },
  { id: 'regression', label: 'La régression' },
  { id: 'prudente', label: 'La régression + une marge' },
]);

const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
const clamp = (x, low, high) => Math.max(low, Math.min(high, x));

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDays({ seed = DEFAULT_SEED, shock = 0 } = {}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new RangeError('seed doit être un entier uint32');
  if (!Number.isInteger(shock) || shock < -100 || shock > 100) throw new RangeError('shock doit être un entier entre −100 et 100');
  const random = rng(seed);
  const weekdayEffect = [-5, 1, -12, 3, -2];
  const count = SPLIT.train + SPLIT.calibration + SPLIT.test;
  return Array.from({ length: count }, (_, dayIndex) => {
    const weekday = dayIndex % 5;
    const reservations = 180 + Math.floor(random() * 41);
    const outingDraw = random();
    const announcedOuting = outingDraw < .12 ? 36 : outingDraw < .26 ? 24 : 0;
    const fluctuation = Math.round((Array.from({ length: 6 }, () => random()).reduce((a, b) => a + b, 0) - 3) * 4.5);
    const surpriseDraw = random();
    const unannouncedChange = surpriseDraw < .035 ? -14 : surpriseDraw > .965 ? 10 : 0;
    const ordinaryAttendance = clamp(Math.round(.94 * (reservations - announcedOuting) + weekdayEffect[weekday] + fluctuation + unannouncedChange), 0, reservations);
    const shockApplied = dayIndex === SPLIT.train + SPLIT.calibration + 12 ? shock : 0;
    return {
      dayIndex, day: dayIndex + 1, weekday, weekdayLabel: WEEKDAYS[weekday],
      reservations, announcedOuting,
      attendance: Math.max(0, ordinaryAttendance + shockApplied),
      // Audit-only fields. The predictor explicitly extracts the known features.
      fluctuation, unannouncedChange, shockApplied,
      split: dayIndex < SPLIT.train ? 'train' : dayIndex < SPLIT.train + SPLIT.calibration ? 'calibration' : 'test',
    };
  });
}

export function features(day) {
  return [1, day.reservations - 200, day.announcedOuting, ...[1, 2, 3, 4].map(d => Number(day.weekday === d))];
}

function solve(matrix, vector) {
  const n = vector.length;
  const a = matrix.map((row, i) => [...row, vector[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    if (Math.abs(a[col][col]) < 1e-12) throw new Error('Matrice singulière');
    const divisor = a[col][col];
    for (let j = col; j <= n; j++) a[col][j] /= divisor;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let j = col; j <= n; j++) a[row][j] -= factor * a[col][j];
    }
  }
  return a.map(row => row[n]);
}

export function trainModel(trainingDays) {
  if (trainingDays.length < FEATURE_NAMES.length) throw new RangeError('Pas assez de services pour ajuster le modèle');
  const n = FEATURE_NAMES.length;
  const matrix = Array.from({ length: n }, () => Array(n).fill(0));
  const target = Array(n).fill(0);
  for (const day of trainingDays) {
    const x = features(day);
    for (let i = 0; i < n; i++) {
      target[i] += x[i] * day.attendance;
      for (let j = 0; j < n; j++) matrix[i][j] += x[i] * x[j];
    }
  }
  for (let i = 0; i < n; i++) matrix[i][i] += 1e-8;
  return { coefficients: solve(matrix, target), featureNames: [...FEATURE_NAMES], trainingDays: trainingDays.length };
}

export function predict(model, day) {
  const x = features(day);
  return clamp(model.coefficients.reduce((sum, b, i) => sum + b * x[i], 0), 0, day.reservations);
}

export function quantile(values, probability) {
  if (!values.length || probability <= 0 || probability > 1) throw new RangeError('Quantile invalide');
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(probability * sorted.length) - 1];
}

export function settleMeal(prepared, attendance) {
  if (![prepared, attendance].every(x => Number.isInteger(x) && x >= 0)) throw new RangeError('Les quantités doivent être des entiers positifs ou nuls');
  const served = Math.min(prepared, attendance);
  return { prepared, attendance, served, leftovers: prepared - served, shortages: attendance - served };
}

function totals(rows) {
  const result = { days: rows.length, attendance: 0, prepared: 0, served: 0, leftovers: 0, shortages: 0, daysWithShortage: 0, mae: 0, conventionalCost: 0 };
  for (const row of rows) {
    for (const key of ['attendance', 'prepared', 'served', 'leftovers', 'shortages']) result[key] += row[key];
    result.daysWithShortage += Number(row.shortages > 0);
    result.mae += Math.abs(row.prediction - row.attendance);
  }
  result.mae /= rows.length;
  result.conventionalCost = result.leftovers + 4 * result.shortages;
  result.averageLeftovers = result.leftovers / rows.length;
  result.averageShortages = result.shortages / rows.length;
  result.serviceCoverage = result.served / result.attendance;
  return result;
}

/** Evaluate supplied days to make chronological invariance directly testable. */
export function evaluateDays(days, { seed = DEFAULT_SEED, margin = 0, shock = 0 } = {}) {
  if (!Number.isInteger(margin) || margin < 0 || margin > 40) throw new RangeError('margin doit être un entier entre 0 et 40');
  if (days.length !== SPLIT.train + SPLIT.calibration + SPLIT.test) throw new RangeError('220 services sont nécessaires');
  const train = days.slice(0, SPLIT.train);
  const calibration = days.slice(SPLIT.train, SPLIT.train + SPLIT.calibration);
  const test = days.slice(SPLIT.train + SPLIT.calibration);
  const regression = trainModel(train);
  const averageRate = train.reduce((sum, d) => sum + d.attendance, 0) / train.reduce((sum, d) => sum + d.reservations, 0);
  const contextRates = WEEKDAYS.map((_, weekday) => {
    const matching = train.filter(day => day.weekday === weekday);
    return matching.reduce((sum, d) => sum + d.attendance, 0) / matching.reduce((sum, d) => sum + d.reservations - d.announcedOuting, 0);
  });
  const residuals = calibration.map(day => day.attendance - predict(regression, day));
  const calibratedReserve = Math.max(0, Math.ceil(quantile(residuals, .8)));
  const models = { regression, averageRate, contextRates, calibratedReserve, calibrationQuantile: .8, calibrationResiduals: residuals };
  const strategies = STRATEGIES.map(strategy => {
    const rows = test.map((day, testIndex) => {
      let prediction;
      if (strategy.id === 'reservations') prediction = day.reservations;
      else if (strategy.id === 'moyenne') prediction = averageRate * day.reservations;
      else if (strategy.id === 'contexte') prediction = clamp(contextRates[day.weekday] * (day.reservations - day.announcedOuting), 0, day.reservations);
      else prediction = predict(regression, day);
      const reserve = strategy.id === 'prudente' ? calibratedReserve + margin : 0;
      const outcome = settleMeal(Math.max(0, Math.ceil(prediction + reserve)), day.attendance);
      return { ...day, testIndex, prediction, reserve, ...outcome };
    });
    return { ...strategy, days: rows, totals: totals(rows) };
  });
  return {
    config: { seed, margin, shock, ...SPLIT, quantile: .8, shortageWeight: 4, version: '1.0.0' },
    provenance: {
      kind: 'synthetic', source: 'Générateur déterministe du pilote cantines, version 1.0.0',
      statement: 'Simulation pédagogique exécutée. Aucun résultat de terrain ni donnée individuelle.',
      knownBeforeService: ['reservations', 'announcedOuting', 'weekday'],
      outcomeAfterService: ['attendance'],
      limitations: ['Le générateur est favorable à une relation linéaire.', 'Les surplus ne sont pas assimilés à des déchets pesés.', 'Les manques portent sur le stock initial ; aucun secours ni réassort n’est simulé.'],
    },
    days, splits: { train, calibration, test }, models, strategies,
    diagnostics: { meanAttendanceTraining: mean(train.map(d => d.attendance)), featureCount: FEATURE_NAMES.length },
  };
}

export function runExperiment(options = {}) {
  return evaluateDays(generateDays(options), options);
}

/** Integer exact service replay: progress 0..1, no randomness or wall clock. */
export function serviceState(dayResult, progress) {
  const arrived = Math.floor(clamp(progress, 0, 1) * dayResult.attendance);
  const served = Math.min(dayResult.prepared, arrived);
  return { arrived, served, waitingForBackup: arrived - served, remaining: dayResult.prepared - served, progress: clamp(progress, 0, 1) };
}
