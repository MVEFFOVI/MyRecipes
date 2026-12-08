// Stránka se skládá jen z DOM prvků a textových uzlů, nikdy z HTML řetězců.
// Text od uživatele se tak nemůže spustit jako kód.

/** el('button', { class: 'chip', onclick }, 'Text', dalšíPrvek) */
export function el(tag, props = {}, ...children) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (value === undefined || value === null || value === false) continue;
        if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
        else if (key === 'class') element.className = value;
        else if (key === 'value') element.value = value;
        else element.setAttribute(key, value === true ? '' : value);
    }
    element.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
    return element;
}

const ICONS = {
    plus: ['M12 5v14M5 12h14'],
    gear: [
        'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
        'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
    ],
    back: ['M15 5l-7 7 7 7'],
    pencil: ['M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z'],
    trash: ['M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'],
    camera: [
        'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z',
        'M12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
    ],
    save: ['M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 3v5h8V3M7 21v-7h10v7'],
    close: ['M6 6l12 12M18 6L6 18'],
    minus: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h8'],
    book: ['M12 6c-2-2-6-2-9-1v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v14'],
    photo: ['M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM5 18l5-5 4 4 2-2 4 3M9 9v.01'],
};

export function icon(name) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    const attributes = {
        class: 'icon', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
    };
    for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value);
    for (const d of ICONS[name]) {
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('d', d);
        svg.append(path);
    }
    return svg;
}

/** Fotka podle id; dokud není načtená (nebo chybí), ukazuje zástupný symbol. */
export function photo(store, id, alt = '') {
    const placeholder = el('div', { class: 'photo placeholder' }, icon('photo'));
    if (id) {
        store.photo(id).then(data => {
            if (data) placeholder.replaceWith(el('img', { class: 'photo', src: data, alt }));
        }).catch(console.error);
    }
    return placeholder;
}

export function header({ title = '', back, end }) {
    return el('header', { class: 'topbar' },
        el('button', { type: 'button', class: 'icon-button', 'aria-label': 'Zpět', onclick: back }, icon('back')),
        el('h1', {}, title),
        el('div', {}, end));
}

/**
 * Dialog. Vrací true po potvrzení (u dialogu s polem zadaný text), jinak null.
 */
export function showDialog({ title, message, confirmText = 'OK', cancel = false, destructive = false, input }) {
    return new Promise(resolve => {
        const field = input === undefined ? null
            : el('input', { class: 'rename', value: input, maxlength: 200, 'aria-label': 'Nový název' });
        let result = null;

        const confirm = () => {
            if (field && !field.value.trim()) return;
            result = field ? field.value.trim() : true;
            dialog.close();
        };

        const dialog = el('dialog', { class: 'dialog', 'aria-label': title ?? message },
            el('div', { class: 'dialog-body' },
                title && el('h2', {}, title),
                message && el('p', {}, message),
                field),
            el('div', { class: 'dialog-actions' },
                cancel && el('button', { type: 'button', class: 'cancel', onclick: () => dialog.close() }, 'Zrušit'),
                el('button', {
                    type: 'button',
                    class: `confirm ${destructive ? 'danger' : 'strong'}`,
                    onclick: confirm,
                }, confirmText)));

        field?.addEventListener('keydown', event => {
            if (event.key !== 'Enter') return;
            // Jinak by Enter po zavření "klikl" na tlačítko, které dialog otevřelo.
            event.preventDefault();
            confirm();
        });
        dialog.addEventListener('close', () => {
            dialog.remove();
            resolve(result);
        });
        document.body.append(dialog);
        dialog.showModal();
    });
}
