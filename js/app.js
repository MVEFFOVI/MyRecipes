import { el, header, showDialog } from './dom.js';
import { navigate, setGuard, startRouter } from './router.js';
import { indexedDbStorage } from './storage.js';
import { createStore } from './store.js';
import { detailView } from './views/detail.js';
import { editView } from './views/edit.js';
import { homeView } from './views/home.js';
import { settingsView } from './views/settings.js';

const root = document.getElementById('app');
const store = createStore(indexedDbStorage);

function route([first, id, action]) {
    if (!first) return () => homeView(store);
    if (first === 'novy') return () => editView(store);
    if (first === 'nastaveni') return () => settingsView(store);
    if (first === 'recept' && id) {
        return action === 'upravit' ? () => editView(store, id) : () => detailView(store, id);
    }
    return () => [header({ title: 'Nenalezeno', back: () => navigate('#/') }),
        el('main', { class: 'page' }, el('p', { class: 'empty' }, 'Tahle stránka neexistuje.'))];
}

let renderCount = 0;

async function render(parts) {
    const current = ++renderCount;
    try {
        await store.load();
        // Mezitím mohl uživatel přejít jinam.
        if (current !== renderCount) return;
        const view = await route(parts)();
        if (current !== renderCount) return;
        root.replaceChildren(...[view].flat());
        if (view.guard) setGuard(view.guard);
    } catch (error) {
        console.error(error);
        root.replaceChildren(el('p', { class: 'empty' },
            'Recepty se nepodařilo načíst. Prohlížeč možná blokuje ukládání dat (anonymní režim).'));
    }
}

addEventListener('unhandledrejection', () => showDialog({ message: 'Něco se pokazilo. Zkuste stránku načíst znovu.' }));

if (window.top !== window.self) {
    // Ochrana proti vložení do cizí stránky; GitHub Pages neumí poslat hlavičku frame-ancestors.
    root.textContent = 'Aplikaci otevřete přímo, ne uvnitř jiné stránky.';
} else {
    startRouter(render);
    registerServiceWorker();
}

function registerServiceWorker() {
    if (!navigator.serviceWorker) return;
    const url = 'sw.js';
    const policy = window.trustedTypes?.createPolicy('service-worker', { createScriptURL: () => url });
    navigator.serviceWorker
        .register(policy ? policy.createScriptURL(url) : url, { updateViaCache: 'none' })
        .catch(console.error);
}
