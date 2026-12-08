import { el, icon, photo } from '../dom.js';
import { CATEGORIES, categoryLabel, fold } from '../model.js';

// Filtr zůstává zachovaný při návratu z detailu.
let query = '';
let category = null;

export function homeView(store) {
    const recipes = store.recipes;
    const used = Object.keys(CATEGORIES).filter(key => recipes.some(r => r.category === key));
    if (!used.includes(category)) category = null;

    const chips = el('div', { class: 'chips scroll' });
    const results = el('div');

    function update() {
        chips.replaceChildren(...[null, ...used].map(key => el('button', {
            type: 'button',
            class: key === category ? 'chip selected' : 'chip',
            onclick: () => { category = key; update(); },
        }, key ? categoryLabel(key) : 'Vše')));

        const needle = fold(query.trim());
        const visible = recipes.filter(r =>
            (!category || r.category === category) && fold(r.name).includes(needle));

        results.replaceChildren(visible.length
            ? el('div', { class: 'grid' }, visible.map(recipe =>
                el('a', { class: 'tile', href: `#/recept/${recipe.id}` },
                    photo(store, recipe.coverPhotoId),
                    el('span', {}, recipe.name))))
            : el('div', { class: 'empty' },
                icon('book'),
                el('h2', {}, recipes.length ? 'Nic nenalezeno' : 'Zatím žádné recepty'),
                el('p', {}, recipes.length ? 'Zkuste jiný název nebo kategorii.' : 'Přidejte první recept tlačítkem +.')));
    }

    update();

    return [
        el('main', { class: 'page home' },
            el('h1', { class: 'large-title' }, 'Moje Recepty'),
            recipes.length > 0 && [
                el('input', {
                    class: 'search', type: 'search', placeholder: 'Hledat recept', 'aria-label': 'Hledat recept',
                    value: query, oninput: event => { query = event.target.value; update(); },
                }),
                chips,
            ],
            results),
        el('nav', { class: 'fabs' },
            el('a', { class: 'fab secondary', href: '#/nastaveni', 'aria-label': 'Nastavení' }, icon('gear')),
            el('a', { class: 'fab', href: '#/novy', 'aria-label': 'Nový recept' }, icon('plus'))),
    ];
}
