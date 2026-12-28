/// <reference path="./game.d.ts" />
// @ts-check
/** @import { BattleEvent, Fighter } from './game' */

const { text, row, column, gauge, divider, toggle, scroll } = game.view;

/** Les dégâts de chacun pendant le combat en cours, par identifiant. */
let damage = new Map();
/**
 * Les combattants, tels que le jeu les montre en ce moment.
 * @type {readonly Fighter[]}
 */
let fighters = [];
let countsFoes = game.storage.get('countsFoes') ?? true;
/** @type {{ title: string, hasWon: boolean, total: number }[]} */
let history = game.storage.get('history') ?? [];

function describe() {
  const ranking = fighters
    .filter((fighter) => damage.has(fighter.id) && (countsFoes || fighter.team === 1))
    .toSorted((first, second) => damage.get(second.id) - damage.get(first.id));

  if (ranking.length === 0) {
    return text('Personne n’a encore frappé.', { tone: 'muted', size: 'small' });
  }

  const highest = damage.get(ranking[0].id);

  return column(
    ranking.map((fighter) =>
      gauge(damage.get(fighter.id), highest, {
        label: `${fighter.name} : ${damage.get(fighter.id)}`,
        tone: fighter.team === 1 ? 'cyan' : 'red',
      }),
    ),
  );
}

const panel = game.ui.panel('live', {
  title: 'Compteur de dégâts',
  place: 'top-right',
  width: 260,
  during: ['battle'],
  view: describe(),
});

function describeHistory() {
  const lines = history.map((fight) =>
    row([text(fight.title, { tone: fight.hasWon ? 'green' : 'red' }), text(`${fight.total} dégâts`)], { spread: true }),
  );

  return column([
    toggle('Compter aussi les adversaires', countsFoes, (isOn) => {
      countsFoes = isOn;
      game.storage.set('countsFoes', isOn);
      refresh();
    }),
    divider(),
    lines.length > 0 ? scroll(300, lines) : text('Vos combats s’écriront ici.', { tone: 'muted' }),
  ]);
}

const report = game.ui.window('history', { title: 'Vos derniers combats', view: describeHistory() });

game.ui.button('open', {
  title: 'Compteur de dégâts',
  icon: 'power',
  onClick: () => report.toggle(),
});

function refresh() {
  panel.update({ view: describe() });
  report.update({ view: describeHistory() });
}

game.watch('battle', (battle) => {
  fighters = battle?.fighters ?? [];
  refresh();
});

/**
 * Un coup reçu de son propre camp ne compte pas.
 * @param {BattleEvent} event
 */
function isFriendly(event) {
  const [author, target] = [event.by, event.entity].map((id) => fighters.find((fighter) => fighter.id === id));

  return author !== undefined && author.team === target?.team;
}

game.on('battleEvent', (event) => {
  if (event.type === 'damage' && event.amount !== null && !isFriendly(event)) {
    damage.set(event.by, (damage.get(event.by) ?? 0) + event.amount);
    refresh();
  }
});

game.on('battleEnd', ({ hasWon }) => {
  const total = fighters
    .filter((fighter) => fighter.team === 1)
    .reduce((sum, fighter) => sum + (damage.get(fighter.id) ?? 0), 0);

  history = [{ title: hasWon ? 'Victoire' : 'Défaite', hasWon, total }, ...history].slice(0, 20);
  game.storage.set('history', history);
  damage = new Map();
  refresh();
});
