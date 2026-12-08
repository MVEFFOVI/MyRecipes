// Offline režim. Přednost má síť, mezipaměť slouží, když není dostupná.
const PREFIX = 'moje-recepty-js-';
const CACHE = PREFIX + 'v1';

const FILES = [
    './',
    'index.html',
    'manifest.webmanifest',
    'css/app.css',
    'js/app.js',
    'js/backup.js',
    'js/dom.js',
    'js/model.js',
    'js/photos.js',
    'js/router.js',
    'js/storage.js',
    'js/store.js',
    'js/views/detail.js',
    'js/views/edit.js',
    'js/views/home.js',
    'js/views/settings.js',
    'icons/apple-touch-icon.png',
    'icons/favicon.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
];

self.addEventListener('install', event => event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' }))))
));

self.addEventListener('activate', event => event.waitUntil(
    caches.keys().then(keys => Promise.all(
        keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))
    ))
));

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
    event.respondWith(caches.open(CACHE).then(async cache => {
        try {
            // 'no-cache' ověří na serveru, zda se soubor nezměnil.
            const response = await fetch(request, { cache: 'no-cache', signal: AbortSignal.timeout(4000) });
            if (response.ok) event.waitUntil(cache.put(request, response.clone()));
            return response;
        } catch (error) {
            const cached = await cache.match(request, { ignoreSearch: true });
            if (cached) return cached;
            throw error;
        }
    }));
});
