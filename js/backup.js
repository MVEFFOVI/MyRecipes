// Formát zálohy. Importovaný soubor je nedůvěryhodný: vše se kontroluje,
// přebírají se jen známá pole a fotky smí být jen obrázky uložené v souboru.
import { CATEGORIES, newId } from './model.js';

const FORMAT = 'moje-recepty';
const VERSION = 1;
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const IMAGE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export class BackupError extends Error { }

const text = value => typeof value === 'string' ? value : '';
const list = value => Array.isArray(value) ? value : [];

export const writeBackup = (recipes, photos) =>
    JSON.stringify({ format: FORMAT, version: VERSION, recipes, photos });

export function readBackup(content) {
    let document;
    try {
        document = JSON.parse(content);
    } catch {
        throw new BackupError('Soubor není platná záloha receptů.');
    }
    if (document?.format !== FORMAT || !Array.isArray(document.recipes)) {
        throw new BackupError('Soubor není platná záloha receptů.');
    }
    if (document.version !== VERSION) {
        throw new BackupError('Záloha pochází z jiné verze aplikace.');
    }

    const photos = {};
    const seen = new Set();
    const stored = document.photos ?? {};

    const recipes = document.recipes.map(recipe => {
        const id = recipe?.id;
        if (typeof id !== 'string' || !SAFE_ID.test(id) || seen.has(id) || !text(recipe.name).trim()) {
            throw new BackupError('Záloha obsahuje poškozený recept.');
        }
        seen.add(id);

        // Fotky dostanou nová id, aby nemohly přepsat fotky jiných receptů.
        const photoIds = [];
        let coverPhotoId = null;
        for (const oldId of list(recipe.photoIds)) {
            if (typeof oldId !== 'string' || !Object.hasOwn(stored, oldId)) continue;
            const data = stored[oldId];
            if (typeof data !== 'string' || !IMAGE.test(data)) {
                throw new BackupError('Záloha obsahuje neplatnou fotografii.');
            }
            const photoId = newId();
            photos[photoId] = data;
            photoIds.push(photoId);
            if (oldId === recipe.coverPhotoId) coverPhotoId = photoId;
        }

        return {
            id,
            name: recipe.name,
            category: Object.hasOwn(CATEGORIES, recipe.category) ? recipe.category : 'Other',
            photoIds,
            coverPhotoId: coverPhotoId ?? photoIds[0] ?? null,
            ingredients: list(recipe.ingredients)
                .filter(i => i && typeof i === 'object')
                .map(i => ({ amount: text(i.amount), name: text(i.name) })),
            steps: list(recipe.steps).filter(s => typeof s === 'string'),
            tips: text(recipe.tips),
            created: Number.isFinite(recipe.created) ? recipe.created : Date.now(),
        };
    });

    return { recipes, photos };
}
