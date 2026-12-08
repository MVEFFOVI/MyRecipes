import { el, header, icon, photo } from '../dom.js';
import { categoryLabel } from '../model.js';
import { navigate } from '../router.js';

export function detailView(store, id) {
    const recipe = store.find(id);
    const back = () => navigate('#/');
    if (!recipe) {
        return [header({ back }), el('main', { class: 'page' }, el('p', { class: 'empty' }, 'Recept nenalezen.'))];
    }

    // Výchozí fotka je první.
    const photos = [...recipe.photoIds].sort((a, b) => (b === recipe.coverPhotoId) - (a === recipe.coverPhotoId));
    const section = (title, content) => [el('h3', {}, title), content];

    return [
        header({
            back,
            end: el('a', { class: 'icon-button', href: `#/recept/${recipe.id}/upravit`, 'aria-label': 'Upravit recept' },
                icon('pencil')),
        }),
        el('main', { class: 'page' },
            photos.length > 0 && el('div', { class: 'gallery' },
                photos.map(photoId => el('div', { class: 'slide' }, photo(store, photoId, recipe.name)))),
            el('h2', { class: 'recipe-name' }, recipe.name),
            el('p', { class: 'muted' }, categoryLabel(recipe.category)),
            recipe.ingredients.length > 0 && section('Suroviny',
                el('ul', { class: 'card ingredients' }, recipe.ingredients.map(i =>
                    el('li', {}, el('span', {}, i.name), el('span', { class: 'muted' }, i.amount))))),
            recipe.steps.length > 0 && section('Postup',
                el('ol', { class: 'card steps' }, recipe.steps.map(step => el('li', {}, step)))),
            recipe.tips && section('Moje tipy', el('p', { class: 'card tips' }, recipe.tips))),
    ];
}
