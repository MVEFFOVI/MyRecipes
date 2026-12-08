import { readBackup, writeBackup } from './backup.js';
import { newId } from './model.js';

/** Logika nad úložištěm. Úložiště se předává, aby šla testovat bez prohlížeče. */
export function createStore(storage) {
    let recipes = [];
    let loading;
    let queue = Promise.resolve();

    const sort = list => list.sort((a, b) => b.created - a.created);
    const find = id => recipes.find(recipe => recipe.id === id);

    function load() {
        loading ??= storage.loadRecipes().then(
            list => { recipes = sort(list); },
            error => { loading = undefined; throw error; });
        return loading;
    }

    // Zápisy běží jeden po druhém.
    function enqueue(action) {
        const result = queue.then(action);
        queue = result.catch(() => { });
        return result;
    }

    async function apply(changes) {
        await storage.commit(changes);
        const { saveRecipes = [], deleteRecipes = [] } = changes;
        const changed = new Set([...saveRecipes.map(r => r.id), ...deleteRecipes]);
        recipes = sort([...recipes.filter(r => !changed.has(r.id)), ...saveRecipes]);
    }

    return {
        load,
        find,
        get recipes() { return recipes; },
        photo: id => storage.loadPhoto(id),

        /** photos: [{ id }] pro uložené fotky, [{ data }] pro nové. */
        save: (recipe, photos, coverIndex) => enqueue(async () => {
            const savePhotos = {};
            const photoIds = photos.map(photo => {
                const id = photo.id ?? newId();
                if (photo.data) savePhotos[id] = photo.data;
                return id;
            });
            const previous = find(recipe.id);
            await apply({
                saveRecipes: [{
                    ...recipe,
                    photoIds,
                    coverPhotoId: photoIds[coverIndex] ?? photoIds[0] ?? null,
                    created: previous?.created ?? Date.now(),
                }],
                savePhotos,
                deletePhotos: previous?.photoIds.filter(id => !photoIds.includes(id)) ?? [],
            });
        }),

        rename: (id, name) => enqueue(async () => {
            const recipe = find(id);
            if (recipe) await apply({ saveRecipes: [{ ...recipe, name }] });
        }),

        remove: id => enqueue(async () => {
            const recipe = find(id);
            if (recipe) await apply({ deleteRecipes: [id], deletePhotos: recipe.photoIds });
        }),

        async exportBackup() {
            await load();
            const photos = {};
            for (const id of recipes.flatMap(r => r.photoIds)) {
                const data = await storage.loadPhoto(id);
                if (data) photos[id] = data;
            }
            return writeBackup(recipes, photos);
        },

        /** Přidá recepty ze zálohy; recept se stejným id přepíše, ostatní nechá. */
        async importBackup(text) {
            const backup = readBackup(text);
            await load();
            await enqueue(() => apply({
                saveRecipes: backup.recipes,
                savePhotos: backup.photos,
                deletePhotos: backup.recipes.flatMap(r => find(r.id)?.photoIds ?? []),
            }));
            return backup.recipes.length;
        },
    };
}
