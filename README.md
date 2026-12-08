# Moje Recepty

Zápisník vlastních receptů jako PWA v čistém HTML, CSS a JavaScriptu, bez knihoven a bez sestavování.
Recepty a fotky zůstávají v zařízení (IndexedDB).

## Vyzkoušení na počítači

Je potřeba [Node.js](https://nodejs.org). Otevřít `index.html` přímo ze souboru nestačí.

```
npm start      # http://localhost:8080
npm test
```

Při úpravách: dokud je aplikace otevřená, obsluhuje ji offline mezipaměť. Ve vývojářských nástrojích
prohlížeče zapněte **Application → Service workers → Bypass for network**.

## Nasazení na GitHub Pages

1. Vytvořte na GitHubu repozitář a nahrajte do něj tuto složku (větev `main`).
2. V repozitáři otevřete **Settings → Pages → Source** a zvolte **GitHub Actions**.
3. Každé nahrání do `main` spustí testy a nasadí složku `app`.

Na telefonu pak stránku otevřete a zvolte **Přidat na plochu**. Nová verze se projeví
po zavření a opětovném otevření aplikace.

## Bezpečnost

- Na GitHubu zapněte dvoufázové ověření nebo passkey. Kdo ovládne účet, může nasadit jinou aplikaci.
- Všechny stránky na `uzivatel.github.io` sdílejí úložiště prohlížeče. Vlastní doména aplikaci oddělí.
- Content Security Policy v `index.html` povoluje jen vlastní kód a Trusted Types zakazují vkládání HTML.
- Text od uživatele se do stránky vkládá jen jako text.
- Importovaná záloha se kontroluje. Záloha není šifrovaná.

## Struktura

| Soubor | Obsah |
| --- | --- |
| `app/js/views/` | úvodní dlaždice, detail, úprava, nastavení |
| `app/js/store.js`, `storage.js` | logika a ukládání |
| `app/js/backup.js` | export a kontrola importu |
| `app/css/app.css` | vzhled (světlý i tmavý) |
| `app/sw.js` | offline režim; nový soubor v `app` je nutné přidat do seznamu |
