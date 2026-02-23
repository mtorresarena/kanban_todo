# 📌 StickyBoard

Un completo gestor de tareas estilo Kanban diseñado para Windows. Construido priorizando el rendimiento nativo del escritorio, el soporte completamente offline y una estética pulida y moderna inspirada en las proporciones áureas y el _glassmorphism_.

![StickyBoard Screenshot](./stickyboard/resources/icon.png)

## 🌟 Características Principales

*   **100% Offline y Privado:** Tus datos se guardan estrictamente de manera local utilizando SQLite con modo WAL habilitado, garantizando operaciones instantáneas y persistencia robusta.
*   **Gestión Visual Kanban:** Tableros ilimitados con diseño arrastrar-y-soltar (Drag & Drop fluído usando `dnd-kit`).
*   **Editor Enriquecido Lateral:** Un panel de detalles completo (Detail Panel) que permite escritura en **Markdown**, asignación de fechas límite (Due Dates) y responsables.
*   **Color Inteligente y Semántico:** Las notas reaccionan a su contexto de estado:
    *   🟡 **Yellow** para notas _To Do_
    *   🔵 **Blue** al arrastrarlas a _Doing_
    *   🔴 **Pink** cuando alcanzas la columna de _Done_
*   **Gestor CRUD de Etiquetas:** Reutiliza, renombra y colorea categorías que aglutinan tus tarjetas más críticas y son persistentes en todo el tablero.
*   **Líneas de Tiempo Dinámicas ("Plan"):** La pestaña plan organiza automáticamente tus tarjetas con fechas límite segmentadas por el estado futuro de su vencimiento (*Atrasasdas*, *Hoy*, *Próximas*).
*   **Subtareas Rápidas:** Añade y previsualiza Checklists dentro de la tarjeta Kanban.

## 🛠 Arquitectura y Stack Tecnológico

StickyBoard es una aplicación de escritorio multiplataforma (distribuida como Portable de Windows) basada en **Electron y React**.

### Frontend
- **Framework:** React 18 con Vite como empaquetador ultrarrápido (`electron-vite`).
- **Estado Global:** `Zustand` maneja todo el _State Management_ síncrono, separado lógicamente entre _BoardStore_, _NoteStore_, _UIStore_ y un robusto _UndoStore_ que implementa LIFO stack para recuperación de desastres (borrado accidental).
- **Gestión Drag & Drop:** `@dnd-kit/core` implementa el sistema de arrastre y sus modificadores.
- **UI/UX:** Componentes puramente CSS, sin pesados toolkits. Uso extensivo de variables tipográficas estables (`--font-sans`), grids sutiles mediante repeticiones radiales y componentes modulares React puros en `/src/components`.

### Backend (Node.js/Electron Main)
- **Base de Datos:** `better-sqlite3` corriendo de forma 100% síncrona en el hilo principal (`main` process) bajo estrictas WAL modes (`PRAGMA journal_mode = WAL`). Localizada en tu User AppData de manera estándar en SO.
- **Repositorios y Modelos:** Patrón repositorio por entidad (`boards.repo.ts`, `notes.repo.ts`, `labels.repo.ts`), separando la lógica de SQL puramente parametrizada (evitando inyecciones SQL) del motor RPC.
- **IPC Bridge:** Comunicación ContextBridge bidireccional estricta pero sin costosas serializaciones JSON excesivas que fluye desde `preload.ts` hasta la Store de Zustand.

## 🚀 Empezando y Compilación

1. **Instalación de dependencias:** 
   Estando dentro de la carpeta `/stickyboard` ejecuta:
   ```bash
   npm install
   ```

2. **Ejecución en Desarrollo (HMR):**
   ```bash
   npm run dev
   ```

3. **Compilación y Empaquetado Windows (NSIS & Portable):**
   ```bash
   npm run build:win
   ```
   *El ejecutable resultante estará en `/dist_final/StickyBoard 1.0.0.exe` garantizando encapsulamiento del modulo sqlite sin bloqueos de SO.*
