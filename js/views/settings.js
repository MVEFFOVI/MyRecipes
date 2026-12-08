import { BackupError } from '../backup.js';
import { el, header, icon, photo, showDialog } from '../dom.js';
import { navigate } from '../router.js';

const MAX_BACKUP_BYTES = 200 * 1024 * 1024;

export function settingsView(store) {
    const list = el('ul', { class: 'manage' });
    const empty = el('p', { class: 'muted' }, 'Zatím nemáte žádné recepty.');
    const exportButton = el('button', { type: 'button', class: 'button export', onclick: exportBackup }, 'Stáhnout zálohu');
    const picker = el('input', { type: 'file', accept: '.json,application/json', onchange: importBackup });

    async function guarded(action, failure) {
        try {
            await action();
        } catch (error) {
            if (!(error instanceof BackupError)) console.error(error);
            await showDialog({ message: error instanceof BackupError ? error.message : failure });
        }
        draw();
    }

    async function rename(recipe) {
        const name = await showDialog({
            title: 'Přejmenovat recept', confirmText: 'Uložit', cancel: true, input: recipe.name,
        });
        if (name) await guarded(() => store.rename(recipe.id, name), 'Změnu se nepodařilo uložit.');
    }

    async function remove(recipe) {
        const confirmed = await showDialog({
            title: 'Odstranit recept?', message: `„${recipe.name}“ bude nenávratně smazán včetně fotografií.`,
            confirmText: 'Odstranit', cancel: true, destructive: true,
        });
        if (confirmed) await guarded(() => store.remove(recipe.id), 'Recept se nepodařilo odstranit.');
    }

    async function exportBackup() {
        exportButton.disabled = true;
        await guarded(async () => {
            const blob = new Blob([await store.exportBackup()], { type: 'application/json' });
            const date = new Date().toLocaleDateString('sv-SE'); // RRRR-MM-DD
            const link = el('a', { href: URL.createObjectURL(blob), download: `moje-recepty-${date}.json` });
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 10000);
        }, 'Zálohu se nepodařilo vytvořit.');
    }

    async function importBackup() {
        const file = picker.files[0];
        picker.value = '';
        if (!file) return;
        await guarded(async () => {
            if (file.size > MAX_BACKUP_BYTES) throw new BackupError('Soubor zálohy je příliš velký.');
            const count = await store.importBackup(await file.text());
            draw();
            await showDialog({ message: `Obnoveno receptů: ${count}.` });
        }, 'Zálohu se nepodařilo obnovit.');
    }

    function draw() {
        empty.hidden = store.recipes.length > 0;
        exportButton.disabled = store.recipes.length === 0;
        list.replaceChildren(...store.recipes.map(recipe => el('li', { class: 'card' },
            el('div', { class: 'mini' }, photo(store, recipe.coverPhotoId)),
            el('span', {}, recipe.name),
            el('button', {
                type: 'button', class: 'icon-button accent', 'aria-label': 'Přejmenovat', onclick: () => rename(recipe),
            }, icon('pencil')),
            el('button', {
                type: 'button', class: 'icon-button danger', 'aria-label': 'Odstranit', onclick: () => remove(recipe),
            }, icon('trash')))));
    }

    draw();

    return [
        header({ title: 'Nastavení', back: () => navigate('#/') }),
        el('main', { class: 'page' },
            el('h3', {}, 'Recepty'), empty, list,
            el('h3', {}, 'Záloha'),
            el('p', { class: 'muted' }, 'Recepty jsou uložené jen v tomto zařízení. Zálohu si občas stáhněte.'),
            el('div', { class: 'backup' },
                exportButton,
                el('label', { class: 'button' }, 'Obnovit ze zálohy', picker))),
    ];
}
