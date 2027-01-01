import { el } from './verdict.js';

export function renderCard(node, card) {
  const items = el('ul');
  items.append(...card.items.map((t) => el('li', t)));
  node.lang = card.lang;
  node.replaceChildren(el('h2', card.title), el('p', card.avoid), items, el('p', card.ask));
}
