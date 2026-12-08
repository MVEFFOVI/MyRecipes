// Směrování přes #, takže funguje na GitHub Pages v jakékoli podsložce.
// Hlídá i odchod z rozepsaného formuláře (tlačítko zpět, odkaz, gesto).

let render;
let guard = null;
let index = 0;
let currentHash = '';
let returning = null;

export function startRouter(onRender) {
    render = onRender;
    index = history.state?.index ?? 0;
    history.replaceState({ index }, '');
    addEventListener('hashchange', onHashChange);
    addEventListener('beforeunload', event => {
        if (guard?.isDirty()) event.preventDefault();
    });
    show();
}

/** guard: { isDirty(), confirm() } – platí jen do odchodu z obrazovky. */
export function setGuard(value) {
    guard = value;
}

/** Přejde na adresu a nahradí současný záznam v historii. */
export async function navigate(hash) {
    if (guard?.isDirty() && !await guard.confirm()) return;
    history.replaceState({ index }, '', hash || '#/');
    show();
}

function show() {
    guard = null;
    currentHash = location.hash;
    // Otevřené dialogy patří k předchozí obrazovce.
    document.querySelectorAll('dialog').forEach(dialog => dialog.close());
    render(location.hash.replace(/^#\/?/, '').split('/').filter(Boolean));
    scrollTo(0, 0);
}

async function onHashChange() {
    let target = history.state?.index;
    if (target === undefined) {
        target = index + 1;
        history.replaceState({ index: target }, '');
    }

    if (returning) {
        // Vrátili jsme se na formulář; teprve teď se zeptáme.
        const delta = returning;
        returning = null;
        if (await guard?.confirm()) {
            guard = null;
            history.go(delta);
        }
        return;
    }

    if (guard?.isDirty() && target !== index) {
        returning = target - index;
        history.go(index - target);
        return;
    }

    index = target;
    if (location.hash !== currentHash) show();
}
