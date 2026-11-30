import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SEED, SPLIT, runExperiment, generateDays, evaluateDays, trainModel, predict, settleMeal, serviceState, quantile } from '../../lab/public/simulations/cantines-engine.mjs';

test('same seed and options produce identical complete runs', () => {
  assert.deepEqual(runExperiment(), runExperiment({ seed: DEFAULT_SEED, margin: 0, shock: 0 }));
  assert.notDeepEqual(generateDays({ seed: 42 }), generateDays({ seed: 43 }));
});

test('all strategies compare the same 60 future days and conserve portions', () => {
  const result = runExperiment();
  assert.equal(result.days.length, 220);
  assert.deepEqual(Object.fromEntries(Object.entries(result.splits).map(([key, days]) => [key, days.length])), SPLIT);
  for (const strategy of result.strategies) {
    assert.equal(strategy.days.length, 60);
    assert.deepEqual(strategy.days.map(d => [d.day, d.attendance]), result.splits.test.map(d => [d.day, d.attendance]));
    for (const d of strategy.days) {
      assert.equal(d.prepared, d.served + d.leftovers);
      assert.equal(d.attendance, d.served + d.shortages);
      assert.ok([d.prepared, d.served, d.leftovers, d.shortages].every(x => Number.isInteger(x) && x >= 0));
    }
    const t = strategy.totals;
    assert.equal(t.prepared, t.served + t.leftovers);
    assert.equal(t.attendance, t.served + t.shortages);
    assert.equal(t.conventionalCost, t.leftovers + 4 * t.shortages);
  }
});

test('changing every test outcome does not change any fitted model, margin or preparation', () => {
  const days = generateDays();
  const original = evaluateDays(days);
  const altered = evaluateDays(days.map(d => d.split === 'test' ? { ...d, attendance: d.attendance + 37 } : d));
  assert.deepEqual(original.models, altered.models);
  for (let i = 0; i < original.strategies.length; i++) {
    assert.deepEqual(original.strategies[i].days.map(d => [d.prediction, d.prepared]), altered.strategies[i].days.map(d => [d.prediction, d.prepared]));
  }
});

test('calibration never refits regression or baselines; it only supplies reserve', () => {
  const days = generateDays();
  const original = evaluateDays(days);
  const altered = evaluateDays(days.map(d => d.split === 'calibration' ? { ...d, attendance: d.attendance + 10 } : d));
  for (const key of ['regression', 'averageRate', 'contextRates']) assert.deepEqual(original.models[key], altered.models[key]);
  assert.equal(altered.models.calibratedReserve, original.models.calibratedReserve + 10);
});

test('prediction explicitly ignores unavailable outcomes and surprise metadata', () => {
  const days = generateDays();
  const model = trainModel(days.slice(0, SPLIT.train));
  const day = days[172];
  assert.equal(predict(model, day), predict(model, { ...day, attendance: 999, fluctuation: 200, unannouncedChange: 100, shockApplied: 90 }));
});

test('larger reserve never increases shortages or reduces surplus on the same days', () => {
  let previous;
  for (const margin of [0, 5, 10, 20, 40]) {
    const strategy = runExperiment({ margin }).strategies.find(s => s.id === 'prudente');
    if (previous) {
      strategy.days.forEach((day, index) => {
        assert.ok(day.shortages <= previous.days[index].shortages);
        assert.ok(day.leftovers >= previous.days[index].leftovers);
      });
    }
    previous = strategy;
  }
});

test('unannounced extra arrivals change one shared test outcome but no forecast', () => {
  const before = runExperiment();
  const after = runExperiment({ shock: 20 });
  assert.deepEqual(before.models, after.models);
  assert.equal(after.days.filter((d, i) => d.attendance !== before.days[i].attendance).length, 1);
  assert.equal(after.days[172].attendance, before.days[172].attendance + 20);
  before.strategies.forEach((strategy, i) => {
    assert.deepEqual(strategy.days.map(d => d.prepared), after.strategies[i].days.map(d => d.prepared));
    assert.equal(after.strategies[i].totals.attendance, strategy.totals.attendance + 20);
  });
});

test('replay is deterministic, exact at endpoints, and respects stocks at every frame', () => {
  for (const [prepared, attendance] of [[0, 0], [0, 50], [100, 0], [180, 200], [220, 190]]) {
    const day = settleMeal(prepared, attendance);
    for (let frame = 0; frame <= 300; frame++) {
      const state = serviceState(day, frame / 300);
      assert.equal(state.served + state.remaining, prepared);
      assert.equal(state.served + state.waitingForBackup, state.arrived);
      assert.ok(state.arrived <= attendance);
    }
    assert.deepEqual(serviceState(day, 1), { arrived: attendance, served: day.served, waitingForBackup: day.shortages, remaining: day.leftovers, progress: 1 });
    assert.equal(serviceState(day, 0).arrived, 0);
  }
});

test('invalid counts and options are rejected; nearest-rank quantile is explicit', () => {
  assert.throws(() => settleMeal(-1, 3), RangeError);
  assert.throws(() => settleMeal(1.2, 3), RangeError);
  assert.throws(() => runExperiment({ margin: -1 }), RangeError);
  assert.throws(() => runExperiment({ shock: NaN }), RangeError);
  assert.throws(() => runExperiment({ seed: -3 }), RangeError);
  assert.equal(quantile([4, 1, 3, 2, 5], .8), 4);
});
