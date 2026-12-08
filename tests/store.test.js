import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BackupError } from '../app/js/backup.js';
import { fold } from '../app/js/model.js';
import { createStore } from '../app/js/store.js';

const PHOTO_A = 'data:image/jpeg;base64,QUFB';
const PHOTO_B = 'data:image/jpeg;base64,QkJC';

function memoryStorage() {
    const recipes = new Map();
    const photos = new Map();
    return {
        recipes,
        photos,
        loadRecipes: async () => [...recipes.values()],
        loadPhoto: async id => photos.get(id) ?? null,
        async commit({ saveRecipes = [], savePhotos = {}, deleteRecipes = [], deletePhotos = [] }) {
            deleteRecipes.forEach(id => recipes.delete(id));
            deletePhotos.forEach(id => photos.delete(id));
            saveRecipes.forEach(recipe => recipes.set(recipe.id, recipe));
            Object.entries(savePhotos).forEach(([id, data]) => photos.set(id, data));
        },
    };
}

const goulash = {
    id: '1', name: 'Guláš', category: 'Main',
    ingredients: [{ amount: '500 g', name: 'hovězí' }], steps: ['Orestovat', 'Dusit'], tips: 'Druhý den je lepší.',
};

async function withGoulash() {
    const storage = memoryStorage();
    const store = createStore(storage);
    await store.load();
    await store.save(goulash, [{ data: PHOTO_A }, { data: PHOTO_B }], 1);
    return { storage, store };
}

test('uloží zvolenou výchozí fotku', async () => {
    const { storage, store } = await withGoulash();
    const [recipe] = store.recipes;
    assert.equal(recipe.photoIds.length, 2);
    assert.equal(storage.photos.get(recipe.coverPhotoId), PHOTO_B);
});

test('úprava a smazání odstraní nepoužité fotky', async () => {
    const { storage, store } = await withGoulash();
    const second = store.recipes[0].photoIds[1];

    await store.save(goulash, [{ id: second }], 0);
    assert.deepEqual([...storage.photos.keys()], [second]);

    await store.remove('1');
    assert.equal(storage.photos.size, 0);
    assert.equal(storage.recipes.size, 0);
});

test('přejmenování zachová ostatní údaje', async () => {
    const { storage, store } = await withGoulash();
    await store.rename('1', 'Kotlíkový guláš');
    assert.equal(storage.recipes.get('1').name, 'Kotlíkový guláš');
    assert.equal(storage.recipes.get('1').tips, goulash.tips);
});

test('záloha obnoví vše na jiném zařízení a opakovaný import nic nezdvojí', async () => {
    const backup = await (await withGoulash()).store.exportBackup();
    const storage = memoryStorage();
    const store = createStore(storage);

    assert.equal(await store.importBackup(backup), 1);
    await store.importBackup(backup);

    const [recipe] = store.recipes;
    assert.equal(store.recipes.length, 1);
    assert.deepEqual(recipe.ingredients, goulash.ingredients);
    assert.deepEqual(recipe.steps, goulash.steps);
    assert.equal(storage.photos.size, 2);
    assert.equal(storage.photos.get(recipe.coverPhotoId), PHOTO_B);
});

const wrap = (recipes, photos) => JSON.stringify({ format: 'moje-recepty', version: 1, recipes, photos });
const withPhoto = data => wrap([{ id: 'x', name: 'a', photoIds: ['p'] }], { p: data });

const bad = {
    'nesmysl': 'nesmysl',
    'prázdný objekt': '{}',
    'null': 'null',
    'jiná verze': JSON.stringify({ format: 'moje-recepty', version: 2, recipes: [] }),
    'prázdný recept': wrap([null]),
    'nebezpečné id': wrap([{ id: '"><script>', name: 'a' }]),
    'cizí adresa místo fotky': withPhoto('https://example.com/sledovac.png'),
    'SVG místo fotky': withPhoto('data:image/svg+xml;base64,QUFB'),
};

for (const [name, content] of Object.entries(bad)) {
    test(`vadnou zálohu odmítne a nic nezmění: ${name}`, async () => {
        const { storage, store } = await withGoulash();
        await assert.rejects(store.importBackup(content), BackupError);
        assert.equal(storage.recipes.size, 1);
        assert.equal(storage.photos.size, 2);
    });
}

test('z importu přebírá jen známá pole se správnými typy', async () => {
    const store = createStore(memoryStorage());
    await store.importBackup(wrap([{ id: 'x', name: 'a', category: '__proto__', navic: 1, steps: [1, 'ano'], tips: {} }]));
    const [recipe] = store.recipes;
    assert.equal(recipe.category, 'Other');
    assert.deepEqual(recipe.steps, ['ano']);
    assert.equal(recipe.tips, '');
    assert.equal('navic' in recipe, false);
});

test('hledání ignoruje diakritiku a velikost písmen', () => {
    assert.equal(fold('Žluťoučký Guláš'), 'zlutoucky gulas');
});
