// Úložiště receptů v IndexedDB. Data neopouštějí zařízení.
let database;

function open() {
    database ??= new Promise((resolve, reject) => {
        const request = indexedDB.open('moje-recepty', 1);
        request.onupgradeneeded = () => {
            request.result.createObjectStore('recipes', { keyPath: 'id' });
            request.result.createObjectStore('photos');
        };
        request.onsuccess = () => {
            // Požádáme prohlížeč, aby data sám nemazal.
            navigator.storage?.persist?.().catch(() => { });
            resolve(request.result);
        };
        request.onerror = () => {
            database = undefined;
            reject(request.error);
        };
    });
    return database;
}

async function read(storeName, action) {
    const db = await open();
    return new Promise((resolve, reject) => {
        const request = action(db.transaction(storeName).objectStore(storeName));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export const indexedDbStorage = {
    loadRecipes: () => read('recipes', store => store.getAll()),

    loadPhoto: async id => (await read('photos', store => store.get(id))) ?? null,

    // Všechny změny v jedné transakci: buď projdou celé, nebo vůbec.
    async commit({ saveRecipes = [], savePhotos = {}, deleteRecipes = [], deletePhotos = [] }) {
        const db = await open();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(['recipes', 'photos'], 'readwrite');
            const recipes = transaction.objectStore('recipes');
            const photos = transaction.objectStore('photos');
            transaction.oncomplete = () => resolve();
            transaction.onabort = () => reject(transaction.error);

            deleteRecipes.forEach(id => recipes.delete(id));
            deletePhotos.forEach(id => photos.delete(id));
            saveRecipes.forEach(recipe => recipes.put(recipe));
            Object.entries(savePhotos).forEach(([id, data]) => photos.put(data, id));
        });
    },
};
