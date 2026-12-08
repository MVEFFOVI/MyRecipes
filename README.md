# Moje Recepty

Zápisník vlastních receptů jako PWA v čistém HTML, CSS a JavaScriptu, bez knihoven a bez sestavování.
Recepty a fotky zůstávají v zařízení (IndexedDB).

## Vyzkoušení na počítači

Je potřeba [Node.js](https://nodejs.org). Otevřít `index.html` přímo ze souboru nestačí.

```
npm start   # http://localhost:8080
```

## Nasazení na GitHub Pages

1. Vytvořte na GitHubu repozitář a nahrajte do něj tuto složku (větev `main`).
2. V repozitáři otevřete **Settings → Pages → Source** a zvolte **GitHub Actions**.
3. Každé další nahrání do `main` se nasadí samo podle `.github/workflows/pages.yml`. Na web jdou jen
   soubory aplikace; novou složku nebo soubor v kořeni je nutné doplnit i do workflow.

Na telefonu pak stránku otevřete a zvolte **Přidat na plochu**. Nová verze se načte při dalším
otevření aplikace s připojením k internetu.

## Bezpečnost

- Na GitHubu zapněte dvoufázové ověření nebo passkey. Kdo ovládne účet, může nasadit jinou aplikaci.
- Všechny stránky na `uzivatel.github.io` sdílejí úložiště prohlížeče. Vlastní doména aplikaci oddělí.
- Content Security Policy v `index.html` povoluje jen vlastní kód a Trusted Types zakazují vkládání HTML.
- Text od uživatele se do stránky vkládá jen jako text.
- Importovaná záloha se kontroluje. Záloha není šifrovaná.

## Struktura

| Soubor | Obsah |
| --- | --- |
| `js/views/` | úvodní dlaždice, detail, úprava, nastavení |
| `js/store.js`, `storage.js` | logika a ukládání |
| `js/backup.js` | export a kontrola importu |
| `css/app.css` | vzhled (světlý i tmavý) |
| `sw.js` | offline režim; nový soubor aplikace je nutné přidat do seznamu |
