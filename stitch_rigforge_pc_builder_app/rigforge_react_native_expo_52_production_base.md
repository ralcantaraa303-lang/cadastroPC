# RigForge — Base de Produção React Native (Expo SDK 52+)

Arquitetura nativa offline-first / online-hybrid implementada em **TypeScript**, **Expo Router**, **NativeWind v4**, **MMKV**, **Zustand**, **TanStack Query** e **Shopify FlashList**.

---

## 1. Stack Nativa & Design System

- **Tokens RigForge (`mobile/tailwind.config.js`)**:
  - Superfícies: `obsidian` (`#0B0D11`), `dark-slate` (`#151922`), `surface-container-high` (`#1E2431`).
  - Acentos: `neon-cyan` (`#00F0FF`), `electric-purple` (`#8A2BE2`), semânticos `success` (`#10B981`), `warning` (`#F59E0B`), `error` (`#FF3366`).
- **Sombras iOS + Android**: Uso de `Platform.select({ ios: { shadowColor, shadowOffset, shadowOpacity, shadowRadius }, android: { elevation } })`.
- **Carregamento Seguro de Fontes (`mobile/app/_layout.tsx`)**:
  - `SplashScreen.preventAutoHideAsync()` no módulo raiz.
  - Carregamento via `useFonts` de **Space Grotesk** (600/700), **Ubuntu** (400/500) e **Space Mono** (400/700) antes de liberar `SplashScreen.hideAsync()`.
  - Envolvimento global com `SafeAreaProvider` (`react-native-safe-area-context`) e `QueryClientProvider`.

---

## 2. Internacionalização Funcional (`i18next` + `MMKV`)

- **Dicionários**: `mobile/src/i18n/locales/pt.json` e `en.json`.
- **Persistência Instantânea (`mobile/src/i18n/index.ts`)**:
  - `appStorage = new MMKV({ id: "rigforge-app-prefs" })` armazena `rigforge.language`.
  - O seletor **PT | EN** no header (`min-w-[44px] min-h-[44px]`) chama `setPersistedLanguage(lang)`, atualizando MMKV e `i18n.changeLanguage(lang)` imediatamente sem reiniciar o app.

---

## 3. Busca Online de Alta Performance

- **Hook `useHardwareCatalog` (`mobile/src/hooks/useHardwareCatalog.ts`)**:
  - Debounce de **350ms** (`useDebouncedValue`) antes de disparar novas queries.
  - `useInfiniteQuery` (`@tanstack/react-query`) com repasse do `signal` (`AbortSignal`) para o `fetch`, cancelando automaticamente requisições obsoletas e evitando *race conditions* e erros `HTTP 429` (com `retry: false` para 429).
- **Renderização (`mobile/app/(tabs)/index.tsx`)**:
  - `@shopify/flash-list` com `estimatedItemSize={132}` e paginação infinita (`onEndReached`).

---

## 4. Sanitização Defensiva & Motor de Compatibilidade

- **`sanitizeHardwareItem` (`mobile/src/utils/sanitizeHardwareItem.ts`)**:
  - Normaliza capacidades (`TB` → `GB`, `MB` → `GB`) e velocidades de memória (`GHz` → `MT/s`).
  - Converte campos `null`/`undefined`/inválidos em `0` (números) ou `'N/A'` (strings), eliminando `NaN` no cálculo de TDP e dimensões.
- **`evaluateRigCompatibility` (`mobile/src/engine/compatibilityEngine.ts`)**:
  - Suporta 8 slots, incluindo **múltiplos pentes de RAM** (`ramModules[]`) e **múltiplos SSDs** (`storageDrives[]`).
  - Retorna 3 níveis de severidade:
    - **`OK`**: Sem conflitos.
    - **`WARNING`**: Atualização de BIOS necessária, folga apertada de GPU no gabinete (`<= 20mm`), excesso de M.2 exigindo SATA, ou fonte acima de 85% de carga.
    - **`ERROR`**: Incompatibilidade de socket CPU/Placa-Mãe, tipo/quantidade de DIMMs excedida, GPU maior que o gabinete ou fonte subdimensionada.

---

## 5. Persistência Local Versionada (`Zustand` + `MMKV`)

- **Store `useRigStore` (`mobile/src/store/useRigStore.ts`)**:
  - Armazenamento síncrono de alta velocidade via `react-native-mmkv` (`rigforge-saved-rigs`).
  - Inclui `schemaVersion: 1` e função de migração automática **`migrateSavedRigs`** para evitar *crashes* ao evoluir o formato das builds salvas.
  - Salva junto à build um `partMetadataSnapshot` (nome, marca, TDP, thumbnail e spec resumida) garantindo visualização offline imediata na aba **Builds Salvas**.
