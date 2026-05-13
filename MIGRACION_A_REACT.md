# Migración de StickyBoard: De Electron a PWA Local-First

Este documento detalla el estado del proyecto en la transición de la arquitectura original (Electron + Node.js) a una aplicación Web Progresiva (PWA) moderna, enfocada en la velocidad extrema, persistencia local (offline-first) y experiencia de usuario fluida.

## ✅ Lo que hemos logrado (Completado)

1. **Configuración del Nuevo Entorno (`stickyboard-web`)**:
   - Inicialización de proyecto con React 18, Vite y TypeScript.
   - Configuración de Tailwind CSS v4 para mantener la estética original.
   - Configuración de alias y cabeceras de seguridad (`COOP`/`COEP`) necesarias para usar `SharedArrayBuffer` y SQLite WASM.

2. **Arquitectura de Base de Datos Web (SQLite + OPFS)**:
   - Se reemplazó el backend de Node/Electron por un **Web Worker** (`sqlite.worker.ts`) que ejecuta `sqlite3` compilado a WebAssembly.
   - Se implementó persistencia real usando **OPFS** (Origin Private File System), lo que garantiza que los datos no se borren a menos que el usuario limpie explícitamente los datos del sitio.
   - Creación de una capa de acceso a datos (DAL en `dal.ts`) estructurada con promesas, replicando la interfaz asíncrona que antes proveía el IPC (`window.api`).

3. **Migración de Stores (Zustand)**:
   - Refactorización completa de `boardStore`, `noteStore`, `uiStore` y `undoStore`.
   - Se implementó soporte dinámico para evitar ciclos de dependencia circulares.

4. **Migración de Componentes de Interfaz de Usuario (UI)**:
   - Los componentes core (`BoardView`, `Sidebar`, `App`, `DetailPanel`, `SearchBar`, etc.) fueron trasladados y adaptados.
   - Se eliminaron las referencias específicas a Electron (ej. `-webkit-app-region: drag`).
   - La aplicación compila, renderiza el UI de manera idéntica al original y es funcional.

5. **Nueva Funcionalidad: Inbox Universal 📥**:
   - Se añadió un store (`inboxStore.ts`) dedicado para la bandeja de entrada.
   - Se construyó el `InboxPanel.tsx`: un panel lateral deslizable que permite la captura hiper-rápida de notas (menos de 3 segundos) y su posterior clasificación hacia tableros y columnas específicas.
   - Integración visual del botón "Bandeja de Entrada" en el `Sidebar`.

---

## 🚀 Lo que nos queda pendiente (Próximos Pasos)

1. **Captura Automática (Protocol Handler / Share Target)**:
   - *Objetivo*: Que el usuario pueda enviar texto a la PWA usando el menú "Compartir" del SO o mediante un enlace rápido (ej. `web+sticky://capture?text=Hola`).
   - *Acción*: Implementar la lógica en `App.tsx` para que, si detecta el parámetro `?capture=`, abra automáticamente el `InboxPanel` y guarde el texto.

2. **Copias de Seguridad (BYOC - Bring Your Own Cloud)**:
   - *Problema*: OPFS es seguro pero está aislado en el navegador. Si el usuario pierde la PC o el perfil del navegador, pierde sus datos.
   - *Solución*: Implementar un botón "Respaldar Base de Datos". Usar la `File System Access API` (`window.showSaveFilePicker()`) para permitir al usuario guardar/sobrescribir físicamente el archivo `database.sqlite` en una carpeta local de su elección (ej. una carpeta sincronizada con Google Drive, Dropbox o iCloud).

3. **Configuración Final de PWA y Offline**:
   - Configurar completamente `vite-plugin-pwa` para registrar el *Service Worker*.
   - Definir la estrategia de caché para que los assets (HTML, CSS, JS, fuentes) se guarden en caché y la app cargue instantáneamente sin conexión a internet.
   - Configurar los iconos (manifest) para la correcta instalación en el escritorio/móvil.

4. **Pruebas de Componentes Específicos**:
   - Verificar que el renderizado de *Markdown* en el `DetailPanel` y la funcionalidad drag-and-drop de `@dnd-kit/core` operen sin retrasos con la nueva base de datos.
   - Realizar una prueba de resistencia (stress test) de creación/borrado masivo.
