import { el, header, icon, showDialog } from '../dom.js';
import { CATEGORIES, newId } from '../model.js';
import { preparePhoto } from '../photos.js';
import { navigate, setGuard } from '../router.js';

const MAX_PHOTOS_AT_ONCE = 20;

/** Nový recept (bez id) nebo úprava existujícího. */
export async function editView(store, id) {
    const existing = id ? store.find(id) : null;
    const parent = id ? `#/recept/${id}` : '#/';
    const title = id ? 'Upravit recept' : 'Nový recept';
    const top = header({ title, back: () => navigate(parent) });

    if (id && !existing) {
        return [top, el('main', { class: 'page' }, el('p', { class: 'empty' }, 'Recept nenalezen.'))];
    }

    const draft = {
        name: existing?.name ?? '',
        category: existing?.category ?? 'Other',
        tips: existing?.tips ?? '',
        photos: [],
        cover: 0,
        ingredients: (existing?.ingredients ?? []).map(i => ({ ...i })),
        steps: (existing?.steps ?? []).map(text => ({ text })),
    };
    for (const photoId of existing?.photoIds ?? []) {
        const preview = await store.photo(photoId);
        if (preview) draft.photos.push({ id: photoId, preview });
    }
    draft.cover = Math.max(0, draft.photos.findIndex(p => p.id === existing?.coverPhotoId));
    if (!draft.ingredients.length) draft.ingredients.push({ amount: '', name: '' });
    if (!draft.steps.length) draft.steps.push({ text: '' });

    const filledIngredients = () => draft.ingredients
        .map(i => ({ amount: i.amount.trim(), name: i.name.trim() }))
        .filter(i => i.amount || i.name);
    const filledSteps = () => draft.steps.map(s => s.text.trim()).filter(Boolean);

    const snapshot = () => JSON.stringify([
        draft.name, draft.tips, draft.category, draft.cover,
        draft.photos.map(p => p.id ?? p.key), filledIngredients(), filledSteps(),
    ]);
    const initial = snapshot();

    const guard = {
        isDirty: () => snapshot() !== initial,
        confirm: async () => await showDialog({
            title: 'Zahodit změny?', message: 'Neuložené úpravy receptu se ztratí.',
            confirmText: 'Zahodit', cancel: true, destructive: true,
        }) === true,
    };

    // --- fotky ---
    const photoStrip = el('div', { class: 'photos' });
    const hint = el('p', { class: 'hint' }, 'Klepnutím na fotku ji nastavíte jako výchozí.');
    const picker = el('input', {
        type: 'file', accept: 'image/*', multiple: true, onchange: addPhotos,
    });
    const addTile = el('label', { class: 'thumb add-photo', 'aria-label': 'Přidat fotografii' }, icon('camera'), picker);

    function drawPhotos() {
        photoStrip.replaceChildren(...draft.photos.map((item, index) => {
            const cover = index === draft.cover;
            return el('div', { class: cover ? 'thumb cover' : 'thumb' },
                el('button', {
                    type: 'button', class: 'thumb-image', 'aria-label': 'Nastavit jako výchozí',
                    'aria-pressed': String(cover), onclick: () => { draft.cover = index; drawPhotos(); },
                }, el('img', { class: 'photo', src: item.preview, alt: '' })),
                cover && el('span', { class: 'badge' }, 'Výchozí'),
                el('button', {
                    type: 'button', class: 'remove-photo', 'aria-label': 'Odebrat fotografii',
                    onclick: () => removePhoto(index),
                }, icon('close')));
        }), addTile);
        hint.hidden = draft.photos.length < 2;
    }

    function removePhoto(index) {
        draft.photos.splice(index, 1);
        if (index < draft.cover) draft.cover--;
        else if (index === draft.cover) draft.cover = 0;
        drawPhotos();
    }

    async function addPhotos() {
        const files = [...picker.files];
        picker.value = '';
        picker.disabled = saveButton.disabled = true;
        addTile.classList.add('busy');
        try {
            if (files.length > MAX_PHOTOS_AT_ONCE) throw new Error('Příliš mnoho fotek');
            for (const file of files) {
                const data = await preparePhoto(file);
                draft.photos.push({ key: newId(), data, preview: data });
                drawPhotos();
            }
        } catch (error) {
            console.error(error);
            await showDialog({ message: 'Fotku se nepodařilo načíst. Zkuste jiný obrázek, najednou nejvýše 20.' });
        } finally {
            picker.disabled = saveButton.disabled = false;
            addTile.classList.remove('busy');
        }
    }

    // --- kategorie ---
    const chips = el('div', { class: 'chips' });
    function drawChips() {
        chips.replaceChildren(...Object.entries(CATEGORIES).map(([key, label]) => el('button', {
            type: 'button', class: key === draft.category ? 'chip selected' : 'chip',
            'aria-pressed': String(key === draft.category),
            onclick: () => { draft.category = key; drawChips(); },
        }, label)));
    }

    // --- suroviny a postup ---
    function removeButton(label, list, item, row) {
        return el('button', {
            type: 'button', class: 'icon-button muted', 'aria-label': label,
            onclick: () => { list.splice(list.indexOf(item), 1); row.remove(); numberSteps(); },
        }, icon('minus'));
    }

    const ingredientList = el('div');
    function ingredientRow(item) {
        const row = el('div', { class: 'row' },
            el('input', {
                class: 'amount', placeholder: 'Kolik', 'aria-label': 'Množství', value: item.amount,
                oninput: event => { item.amount = event.target.value; },
            }),
            el('input', {
                class: 'ingredient', placeholder: 'Surovina', 'aria-label': 'Surovina', value: item.name,
                oninput: event => { item.name = event.target.value; },
            }));
        row.append(removeButton('Odebrat surovinu', draft.ingredients, item, row));
        return row;
    }

    const stepList = el('div');
    function stepRow(item) {
        const row = el('div', { class: 'row' },
            el('textarea', {
                class: 'step', rows: 2, value: item.text,
                oninput: event => { item.text = event.target.value; },
            }));
        row.append(removeButton('Odebrat krok', draft.steps, item, row));
        return row;
    }

    function numberSteps() {
        stepList.querySelectorAll('textarea').forEach((area, index) => {
            area.placeholder = `Krok ${index + 1}`;
            area.setAttribute('aria-label', `Krok ${index + 1}`);
        });
    }

    function addIngredient() {
        const item = { amount: '', name: '' };
        draft.ingredients.push(item);
        const row = ingredientRow(item);
        ingredientList.append(row);
        row.querySelector('input').focus();
    }

    function addStep() {
        const item = { text: '' };
        draft.steps.push(item);
        stepList.append(stepRow(item));
        numberSteps();
    }

    // --- uložení ---
    const saveButton = el('button', { type: 'button', class: 'fab', 'aria-label': 'Uložit recept', onclick: save },
        icon('save'));

    async function save() {
        if (!draft.name.trim()) {
            await showDialog({ message: 'Zadejte název receptu.' });
            return;
        }
        saveButton.disabled = true;
        try {
            await store.save({
                id: id ?? newId(),
                name: draft.name.trim(),
                category: draft.category,
                ingredients: filledIngredients(),
                steps: filledSteps(),
                tips: draft.tips.trim(),
            }, draft.photos.map(p => p.id ? { id: p.id } : { data: p.data }), draft.cover);
            setGuard(null);
            await navigate(parent);
        } catch (error) {
            console.error(error);
            saveButton.disabled = false;
            await showDialog({ message: 'Recept se nepodařilo uložit. Zkontrolujte volné místo v zařízení.' });
        }
    }

    drawPhotos();
    drawChips();
    ingredientList.append(...draft.ingredients.map(ingredientRow));
    stepList.append(...draft.steps.map(stepRow));
    numberSteps();

    const view = [
        top,
        el('main', { class: 'page' },
            el('h3', {}, 'Fotografie'), photoStrip, hint,
            el('h3', {}, el('label', { for: 'name' }, 'Název')),
            el('input', {
                id: 'name', maxlength: 200, placeholder: 'Např. Svíčková na smetaně', value: draft.name,
                oninput: event => { draft.name = event.target.value; },
            }),
            el('h3', {}, 'Kategorie'), chips,
            el('h3', {}, 'Suroviny'), ingredientList,
            el('button', { type: 'button', class: 'link add-ingredient', onclick: addIngredient }, '+ Přidat surovinu'),
            el('h3', {}, 'Postup přípravy'), stepList,
            el('button', { type: 'button', class: 'link add-step', onclick: addStep }, '+ Přidat krok'),
            el('h3', {}, el('label', { for: 'tips' }, 'Moje tipy')),
            el('textarea', {
                id: 'tips', rows: 4, placeholder: 'Vylepšení, jiné množství, na co si dát pozor…', value: draft.tips,
                oninput: event => { draft.tips = event.target.value; },
            })),
        el('nav', { class: 'fabs' }, saveButton),
    ];
    // Hlídání nastaví až ten, kdo obrazovku skutečně zobrazí.
    view.guard = guard;
    return view;
}
