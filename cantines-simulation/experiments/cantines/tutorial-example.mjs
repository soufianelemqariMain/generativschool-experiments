import { runExperiment, settleMeal } from '../../lab/public/simulations/cantines-engine.mjs';
const experience = runExperiment();
const premier = experience.strategies[0].days[0];
console.log('Réservations / présences :', premier.reservations, premier.attendance);

const bilan = settleMeal(150, premier.attendance);
console.log('Servis / restants / manquants :', bilan.served, bilan.leftovers, bilan.shortages);

for (const strategie of experience.strategies) {
  const { leftovers, shortages } = strategie.totals;
  console.log(strategie.label, ':', leftovers, 'restants,', shortages, 'manquants');
}
