// Kategorie: klíč se ukládá (stejný jako v Blazor verzi), popisek se zobrazuje.
export const CATEGORIES = {
    Breakfast: 'Snídaně',
    Soup: 'Polévky',
    Main: 'Hlavní jídla',
    Side: 'Přílohy',
    Salad: 'Saláty',
    Dessert: 'Dezerty',
    Baking: 'Pečení',
    Drink: 'Nápoje',
    Other: 'Ostatní',
};

export const categoryLabel = key => Object.hasOwn(CATEGORIES, key) ? CATEGORIES[key] : CATEGORIES.Other;

/** Malá písmena bez diakritiky ("Guláš" -> "gulas"). */
export const fold = text => text.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase();

export const newId = () => Array.from(
    crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')
).join('');
