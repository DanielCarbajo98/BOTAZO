// Textos de la tarjeta para restaurantes.
export const LANGUAGES = {
  es: { label: 'Español', title: 'Tengo alergia alimentaria', avoid: 'No puedo comer nada que contenga:', ask: 'Por favor, confirme con cocina que el plato no lo lleva y que no ha estado en contacto con ello. Gracias.' },
  en: { label: 'English', title: 'I have a food allergy', avoid: 'I cannot eat anything containing:', ask: 'Please check with the kitchen that the dish does not contain it and has not been in contact with it. Thank you.' },
  fr: { label: 'Français', title: 'J’ai une allergie alimentaire', avoid: 'Je ne peux rien manger qui contienne :', ask: 'Merci de vérifier en cuisine que le plat n’en contient pas et n’a pas été en contact avec cet allergène.' },
  it: { label: 'Italiano', title: 'Ho un’allergia alimentare', avoid: 'Non posso mangiare nulla che contenga:', ask: 'Per favore, verifichi in cucina che il piatto non lo contenga e non ne sia venuto a contatto. Grazie.' },
  de: { label: 'Deutsch', title: 'Ich habe eine Lebensmittelallergie', avoid: 'Ich darf nichts essen, was Folgendes enthält:', ask: 'Bitte klären Sie mit der Küche, dass das Gericht nichts davon enthält und nicht damit in Berührung gekommen ist. Danke.' },
  pt: { label: 'Português', title: 'Tenho uma alergia alimentar', avoid: 'Não posso comer nada que contenha:', ask: 'Por favor, confirme com a cozinha que o prato não contém isto nem esteve em contacto com isto. Obrigado.' },
};

const ORDER = ['es', 'en', 'fr', 'it', 'de', 'pt'];
const NAMES = {
  gluten: ['Gluten (trigo, cebada, centeno, avena)', 'Gluten (wheat, barley, rye, oats)', 'Gluten (blé, orge, seigle, avoine)', 'Glutine (grano, orzo, segale, avena)', 'Gluten (Weizen, Gerste, Roggen, Hafer)', 'Glúten (trigo, cevada, centeio, aveia)'],
  crustaceans: ['Crustáceos', 'Crustaceans (prawns, crab, lobster)', 'Crustacés', 'Crostacei', 'Krebstiere', 'Crustáceos'],
  eggs: ['Huevo', 'Eggs', 'Œufs', 'Uova', 'Eier', 'Ovos'],
  fish: ['Pescado', 'Fish', 'Poisson', 'Pesce', 'Fisch', 'Peixe'],
  peanuts: ['Cacahuete', 'Peanuts', 'Arachides (cacahuètes)', 'Arachidi', 'Erdnüsse', 'Amendoim'],
  soybeans: ['Soja', 'Soya', 'Soja', 'Soia', 'Soja', 'Soja'],
  milk: ['Leche y lácteos', 'Milk and dairy', 'Lait et produits laitiers', 'Latte e latticini', 'Milch und Milchprodukte', 'Leite e laticínios'],
  nuts: ['Frutos de cáscara (almendra, avellana, nuez, anacardo, pistacho)', 'Tree nuts (almonds, hazelnuts, walnuts, cashews, pistachios)', 'Fruits à coque (amandes, noisettes, noix, noix de cajou, pistaches)', 'Frutta a guscio (mandorle, nocciole, noci, anacardi, pistacchi)', 'Schalenfrüchte (Mandeln, Haselnüsse, Walnüsse, Cashewnüsse, Pistazien)', 'Frutos de casca rija (amêndoas, avelãs, nozes, cajus, pistácios)'],
  walnut: ['Nuez y nuez pecana', 'Walnuts and pecans', 'Noix et noix de pécan', 'Noci e noci pecan', 'Walnüsse und Pekannüsse', 'Nozes e nozes-pecã'],
  celery: ['Apio', 'Celery', 'Céleri', 'Sedano', 'Sellerie', 'Aipo'],
  mustard: ['Mostaza', 'Mustard', 'Moutarde', 'Senape', 'Senf', 'Mostarda'],
  sesame: ['Sésamo', 'Sesame', 'Sésame', 'Sesamo', 'Sesam', 'Sésamo'],
  sulphites: ['Sulfitos', 'Sulphites', 'Sulfites', 'Solfiti', 'Sulfite', 'Sulfitos'],
  lupin: ['Altramuces', 'Lupin', 'Lupin', 'Lupini', 'Lupinen', 'Tremoços'],
  molluscs: ['Moluscos', 'Molluscs (mussels, clams, squid)', 'Mollusques', 'Molluschi', 'Weichtiere (Muscheln, Tintenfisch)', 'Moluscos'],
};

export function cardFor(person, lang) {
  const text = LANGUAGES[lang];
  return { ...text, lang, items: [...person.allergens.filter((id) => NAMES[id]).map((id) => NAMES[id][ORDER.indexOf(lang)]), ...person.custom] };
}
