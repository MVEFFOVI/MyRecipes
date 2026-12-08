// Offline režim. Verzi při nasazení nahradí GitHub Actions, tím se obnoví mezipaměť.
const VERSION = '__VERSION__';
const PREFIX = 'moje-recepty-js-';
const CACHE = PREFIX + VERSION;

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
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.open(CACHE)
            .then(cache => cache.match(event.request, { ignoreSearch: true }))
            .then(cached => cached ?? fetch(event.request))
    );
});
