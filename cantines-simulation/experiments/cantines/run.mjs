import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { runExperiment, DEFAULT_SEED } from '../../lab/public/simulations/cantines-engine.mjs';

const output = fileURLToPath(new URL('./', import.meta.url));
const result = runExperiment();
const byStrategy = run => run.strategies.map(({ id, label, totals }) => ({ id, label, ...totals }));
const summary = {
  config: result.config,
  provenance: result.provenance,
  models: result.models,
  strategies: byStrategy(result),
  robustness: [7, 42, 2026, 20261129, 20261201].map(seed => ({ seed, strategies: byStrategy(runExperiment({ seed })) })),
  margins: [0, 5, 10, 20].map(margin => ({ margin, strategy: byStrategy(runExperiment({ margin })).find(s => s.id === 'prudente') })),
  shock: { addedGuests: 20, testDay: 13, strategies: byStrategy(runExperiment({ shock: 20 })) },
};
const csvCell = value => /[",\n]/.test(String(value)) ? '"' + String(value).replaceAll('"', '""') + '"' : String(value);
const csv = (headers, rows) => headers.join(',') + '\n' + rows.map(row => headers.map(h => csvCell(row[h])).join(',')).join('\n') + '\n';
const calendarHeaders = ['day', 'split', 'weekdayLabel', 'reservations', 'announcedOuting', 'attendance', 'fluctuation', 'unannouncedChange', 'shockApplied'];
const predictionHeaders = ['strategy', 'day', 'testIndex', 'weekdayLabel', 'reservations', 'announcedOuting', 'attendance', 'prediction', 'reserve', 'prepared', 'served', 'leftovers', 'shortages'];
const rows = result.strategies.flatMap(s => s.days.map(day => ({ strategy: s.id, ...day })));
const table = summary.strategies.map(s => `| ${s.label} | ${s.prepared} | ${s.leftovers} | ${s.shortages} | ${s.daysWithShortage} | ${s.mae.toFixed(3)} | ${s.conventionalCost} |`).join('\n');
const robustness = summary.robustness.map(({ seed, strategies }) => {
  const context = strategies.find(s => s.id === 'contexte');
  const regression = strategies.find(s => s.id === 'regression');
  const prudent = strategies.find(s => s.id === 'prudente');
  return `| ${seed} | ${context.leftovers} / ${context.shortages} | ${regression.leftovers} / ${regression.shortages} | ${prudent.leftovers} / ${prudent.shortages} |`;
}).join('\n');
const report = `# Résultats exécutés — cantine synthétique\n\nGraine principale ${DEFAULT_SEED}, 120 jours d'apprentissage, 40 de calibration, 60 jours de test. ${result.strategies[0].totals.attendance} présences simulées dans le test. Aucune donnée de terrain.\n\n| Politique | Portions préparées | Surplus non servis | Demandes non couvertes par le stock initial | Jours avec manque | Erreur moyenne (convives) | Coût conventionnel surplus + 4 × manque |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |\n${table}\n\nMarge calibrée : **${result.models.calibratedReserve} portions**. Le modèle et sa marge sont figés avant le test. L'erreur de la politique prudente est celle de sa prévision de fréquentation, avant ajout de la marge de décision.\n\n## Ce que l'expérience montre\n\n- Préparer toutes les réservations évite les manques dans ce monde ordinaire, au prix de surplus. Le générateur plafonne alors les présences aux réservations : ce zéro n'est pas une performance généralisable. Le scénario de choc peut ajouter des non-inscrits.\n- Le taux moyen ignore les sorties annoncées et les différences entre jours. La règle contextuelle récupère déjà l'essentiel du gain.\n- La régression est seulement légèrement différente de cette règle sur la graine principale ; cela ne prouve aucune supériorité générale de l'IA. Le générateur est de surcroît favorable à un modèle linéaire.\n- La marge réduit les manques et augmente les surplus. Elle ne minimise pas nécessairement le coût conventionnel sur le test : le choix à 80 % a été fait sur la calibration, pas après lecture du test.\n- Un événement invisible pour le modèle peut dégrader le service, même avec une bonne prévision habituelle.\n\n## Autres graines prévues\n\nChaque cellule indique surplus / manques. Aucun réglage n'a été modifié pour ces exécutions.\n\n| Graine | Règle contextuelle | Régression | Régression + marge |\n| --- | ---: | ---: | ---: |\n${robustness}\n\n## Marges supplémentaires\n\n| Portions ajoutées à la marge calibrée | Surplus | Manques | Jours avec manque |\n| --- | ---: | ---: | ---: |\n${summary.margins.map(({ margin, strategy: s }) => `| ${margin} | ${s.leftovers} | ${s.shortages} | ${s.daysWithShortage} |`).join('\n')}\n\nLes surplus ne sont pas des kilos jetés ; les manques ne signifient pas que des enfants restent sans déjeuner. Le modèle décrit seulement la première préparation et ne simule ni secours ni réassort.\n`;
const source = await readFile(new URL('../../lab/public/simulations/cantines-engine.mjs', import.meta.url));
const protocol = await readFile(new URL('./protocol.md', import.meta.url));
const manifest = {
  experiment: 'cantines', version: result.config.version,
  dataOrigin: 'synthetic', frozenSeed: DEFAULT_SEED,
  sourceSha256: createHash('sha256').update(source).digest('hex'),
  protocolSha256: createHash('sha256').update(protocol).digest('hex'),
  commands: ['node experiments/cantines/run.mjs', 'node --test experiments/cantines/engine.test.mjs'],
};
const files = {
  'results.json': JSON.stringify(result, null, 2) + '\n',
  'summary.json': JSON.stringify(summary, null, 2) + '\n',
  'calendar.csv': csv(calendarHeaders, result.days),
  'predictions.csv': csv(predictionHeaders, rows),
  'results-summary.md': report,
  'manifest.json': JSON.stringify(manifest, null, 2) + '\n',
};
await mkdir(output, { recursive: true });
for (const [name, contents] of Object.entries(files)) {
  if (process.argv.includes('--check')) {
    if (await readFile(output + name, 'utf8') !== contents) throw new Error(`${name} n'est plus reproductible : relancer sans --check et examiner les changements.`);
  } else await writeFile(output + name, contents);
}
console.log(process.argv.includes('--check') ? 'Tous les résultats sont identiques aux fichiers conservés.' : `Résultats et fichiers de reproduction écrits dans ${output}`);
console.table(summary.strategies.map(({ label, leftovers, shortages, daysWithShortage }) => ({ politique: label, surplus: leftovers, manque: shortages, joursAvecManque: daysWithShortage })));
