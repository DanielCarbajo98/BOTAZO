import { ALLERGENS } from './allergens.js';
import { verdictBand, ingredientsNode, icon, el } from './verdict.js';
import { cardFor } from './card.js';
import { renderCard } from './card-view.js';

const SAMPLE = {
  lang: 'es',
  ingredients_text_es: 'Copos de avena 42 %, harina de trigo, azúcar, aceite de girasol, cacao en polvo 6 %, suero de leche en polvo, sal, gasificante. Puede contener trazas de nueces y soja.',
};
const person = { name: '', allergens: ['walnut'], custom: [], strict: false };

function render() {
  document.getElementById('demo-verdict').replaceChildren(person.allergens.length
    ? verdictBand(SAMPLE, person, 'h3') : Object.assign(el('p', 'Elige al menos una alergia.'), { style: 'padding:1.1rem 1.1rem 0' }));
  document.getElementById('demo-text').replaceChildren(ingredientsNode(SAMPLE.ingredients_text_es, [person]));
}

for (const id of ['walnut', 'milk', 'gluten', 'soybeans', 'fish']) {
  const label = el('label', '', 'pick');
  const box = el('input');
  box.type = 'checkbox';
  box.checked = person.allergens.includes(id);
  box.addEventListener('change', () => {
    person.allergens = box.checked ? [...person.allergens, id] : person.allergens.filter((x) => x !== id);
    render();
  });
  label.append(box, el('span', ALLERGENS.find((a) => a.id === id).name));
  document.getElementById('demo-pick').append(label);
}
render();

for (const [status, title, text] of [
  ['danger', 'No es apto', 'Lleva un alérgeno de tu lista.'],
  ['warning', 'Puede contener trazas', 'El fabricante avisa de posibles trazas.'],
  ['unknown', 'No se puede saber', 'Faltan datos o no entendemos la etiqueta.'],
  ['clear', 'No se ha detectado', 'No aparece en la ficha. Confírmalo en el envase.'],
]) {
  const band = el('div', '', `verdict ${status}`);
  const body = el('div');
  body.append(el('h3', title), el('p', text));
  band.append(icon(status), body);
  document.getElementById('answers').append(band);
}

renderCard(document.getElementById('sample-card'), cardFor({ allergens: ['walnut', 'milk'], custom: [] }, 'fr'));
