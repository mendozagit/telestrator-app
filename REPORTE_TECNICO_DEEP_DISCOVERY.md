# Reporte Técnico: Deep Discovery - Telestrator

**Fecha de Análisis:** 2024  
**Versión Analizada:** 0.3.7  
**Analista:** Arquitecto de Software Senior - Especialista en Electron y React

---

## 1. Discovery General y Stack Tecnológico

### 1.1 Resumen de la Aplicación

**Telestrator** es una herramienta de dibujo en pantalla (on-screen drawing tool) que funciona como una ventana transparente siempre visible sobre el escritorio. La aplicación permite dibujar sobre cualquier contenido visible en la pantalla, con la capacidad de hacer que los trazos desaparezcan automáticamente después de un tiempo (fading). 

**Funcionalidad Principal:**
- Ventana transparente y siempre visible (`always-on-top`)
- Click-through cuando está inactiva (el cursor pasa a través de la ventana)
- Activación mediante atajo global de teclado o interacción con controles
- Herramientas de dibujo: lápiz, rectángulo, elipse, flecha, borrador
- Sistema de desvanecimiento automático de trazos
- Soporte para presión de lápiz (Apple Pencil, Wacom, etc.)

**Archivos Clave:**
- `main/background.js` - Proceso principal de Electron
- `renderer/pages/home.jsx` - Componente principal de la UI
- `renderer/lib/state.ts` - Máquina de estados y lógica de negocio

### 1.2 Stack Tecnológico

#### Tecnologías Core:
- **Electron:** `^11.2.3` - Framework para aplicaciones de escritorio
- **React:** `^17.0.1` - Biblioteca UI
- **Next.js:** `^10.0.5` - Framework React (usado con Nextron)
- **TypeScript:** `^4.1.5` - Tipado estático
- **Nextron:** `^6.0.3` - Boilerplate que integra Next.js con Electron

#### Librerías de Dibujo y Gráficos:
- **perfect-freehand:** `^0.3.5` - Generación de trazos suaves con presión
- **Canvas HTML5** - Renderizado de gráficos (nativo del navegador)

#### Gestión de Estado:
- **state-designer:** `^1.5.6` - Máquina de estados finita (FSM)
- **@state-designer/react:** `^1.6.1` - Integración React para state-designer

#### UI y Estilos:
- **styled-components:** `^5.2.1` - CSS-in-JS
- **framer-motion:** `^3.3.0` - Animaciones y valores de movimiento
- **react-feather:** `^2.0.9` - Iconos SVG

#### Utilidades:
- **lodash-es:** `^4.17.20` - Utilidades JavaScript
- **electron-serve:** `^1.0.0` - Servir archivos estáticos en producción
- **electron-store:** `^6.0.1` - Persistencia de datos local
- **electron-updater:** `^4.3.8` - Actualizaciones automáticas

#### Build y Distribución:
- **electron-builder:** `^22.9.1` - Empaquetado y distribución
- **electron-notarize:** `^1.0.0` - Notarización para macOS

### 1.3 Entorno de Desarrollo

#### Versión de Node.js:
- **No especificada explícitamente** en `package.json`
- **Asumida:** Node.js v12.22.12 (según nota del usuario)
- **Recomendada:** Node.js 12.x o superior (compatible con Electron 11)

#### Manejador de Paquetes:
- **Yarn** - Evidenciado por la presencia de `yarn.lock` y scripts que usan `yarn install` y `yarn dev` en el README

#### Scripts Disponibles:
```json
{
  "dev": "nextron",           // Desarrollo con hot-reload
  "postinstall": "electron-builder install-app-deps",
  "build": "nextron build --mac --x64 --arm64",  // Build para macOS
  "release": "gh release create v0.3.7 ./dist/*.dmg"
}
```

### 1.4 Compatibilidad de Sistemas Operativos

**Configuración Actual:**
- **macOS:** ✅ Configurado (x64 y ARM64)
  - Archivo: `electron-builder.yml`
  - Configuración de notarización: `resources/notarize.js`
  - Entitlements: `resources/entitlements.mac.plist`
  - Iconos: `resources/icon.icns`

- **Windows:** ⚠️ Parcialmente soportado
  - Icono presente: `resources/icon.ico`
  - No hay configuración específica en `electron-builder.yml`
  - El código usa APIs de Electron compatibles con Windows

- **Linux:** ❌ No configurado
  - No hay configuración específica en `electron-builder.yml`

**Nota:** El script de build solo genera binarios para macOS. Sin embargo, el código base es compatible con Windows y Linux, solo requiere configuración adicional en `electron-builder.yml`.

### 1.5 Accesibilidad y Atajos de Teclado Globales

#### Atajos Globales (Funcionan sin foco):
- **`Command + Option + Z`** (o `Ctrl + Alt + Z` en Windows/Linux)
  - **Función:** Activa la aplicación y le da foco
  - **Implementación:** `globalShortcut.register()` en `main/background.js:76`
  - **Flujo:** Main Process → IPC → Renderer Process → State Machine

#### Atajos Locales (Requieren foco en la app):
Todos los atajos locales están implementados en `renderer/hooks/useKeyboardEvents.tsx`:

**Herramientas:**
- `D` o `P` - Activa herramienta lápiz
- `E` - Activa herramienta elipse
- `R` - Activa herramienta rectángulo
- `A` - Activa herramienta flecha
- `Shift + D` - Alterna presión sensible (pressure-sensitive drawing)

**Colores:**
- `1` - `6` - Selecciona colores (índices 0-5)

**Tamaños:**
- `Command + 1` - `Command + 3` - Selecciona tamaños (índices 0-2)

**Acciones:**
- `Escape` - Desactiva la aplicación (click-through)
- `Command + Z` - Deshacer
- `Command + Shift + Z` - Rehacer
- `Command + E` - Limpia pantalla (soft clear)
- `Command + Shift + E` - Limpia pantalla y desactiva (hard clear)
- `Command + F` - Alterna fading (desvanecimiento automático)

**Características de Accesibilidad:**
- No se detectan características específicas de accesibilidad (ARIA, lectores de pantalla, etc.)
- La aplicación está diseñada para uso con mouse/trackpad y lápices digitales

---

## 2. Requerimientos Funcionales y No Funcionales

### 2.A Funcionamiento General

#### Flujo de Usuario Paso a Paso:

1. **Inicio de la Aplicación:**
   - La app se inicia y crea una ventana maximizada, transparente y siempre visible
   - Estado inicial: `inactive` (click-through activado)
   - Archivo: `main/background.js:41-56`

2. **Activación:**
   - **Opción A:** Usuario presiona `Command + Option + Z` (atajo global)
   - **Opción B:** Usuario mueve cursor a esquina inferior izquierda (muestra controles)
   - **Opción C:** Usuario selecciona color o herramienta en los controles
   - Estado cambia a: `active` → `notDrawing`
   - Click-through se desactiva: `setIgnoreMouseEvents(false)`
   - Archivo: `renderer/lib/state.ts:439-444`

3. **Selección de Herramienta:**
   - Usuario selecciona herramienta (lápiz, rectángulo, elipse, flecha) desde controles o atajos
   - Estado cambia a: `active.tool.pencil` (o rect/ellipse/arrow)
   - Archivo: `renderer/lib/state.ts:196-243`

4. **Dibujo:**
   - Usuario presiona y arrastra en el canvas
   - Evento: `STARTED_DRAWING` → Estado: `active.canvas.drawing`
   - Se capturan puntos de presión en tiempo real
   - Se renderiza trazo actual en `currentCanvas`
   - Archivo: `renderer/components/canvas.tsx:37-57`

5. **Finalización de Trazo:**
   - Usuario suelta el mouse/lápiz
   - Evento: `STOPPED_DRAWING` → Se completa el mark
   - El trazo se mueve de `currentMark` a `marks[]`
   - Se renderiza en `marksCanvas` (canvas permanente)
   - Estado vuelve a: `active.canvas.notDrawing`
   - Archivo: `renderer/lib/state.ts:263-281`

6. **Desvanecimiento (si está activado):**
   - Después de 0.8 segundos sin dibujar, los trazos comienzan a desvanecerse
   - Los marks se mueven de `marks[]` a `fading[]`
   - Se reduce `strength` gradualmente hasta 0
   - Archivo: `renderer/lib/state.ts:258-262, 428-436`

7. **Desactivación:**
   - Usuario presiona `Escape` o hace clic en botón X
   - Estado vuelve a: `inactive`
   - Click-through se reactiva: `setIgnoreMouseEvents(true, { forward: true })`
   - Archivo: `renderer/lib/state.ts:446-451`

#### Requerimientos Funcionales (RF):

**RF-001: Ventana Transparente Always-On-Top**
- La aplicación DEBE crear una ventana transparente que cubra toda la pantalla
- La ventana DEBE permanecer siempre visible sobre otras aplicaciones
- **Implementación:** `main/background.js:45-55`

**RF-002: Click-Through Inactivo**
- Cuando la app está inactiva, el cursor DEBE pasar a través de la ventana hacia aplicaciones subyacentes
- **Implementación:** `main/background.js:54`, `renderer/lib/state.ts:449`

**RF-003: Activación por Atajo Global**
- La app DEBE poder activarse mediante `Command + Option + Z` incluso sin foco
- **Implementación:** `main/background.js:76-82`

**RF-004: Herramientas de Dibujo**
- La app DEBE soportar: lápiz, rectángulo, elipse, flecha, borrador
- **Implementación:** `renderer/lib/state.ts:196-243`

**RF-005: Presión Sensible**
- La app DEBE soportar presión de lápiz para variar grosor del trazo
- **Implementación:** `renderer/lib/state.ts:768-782`, usa `perfect-freehand`

**RF-006: Sistema de Desvanecimiento**
- Los trazos DEBEN desvanecerse automáticamente después de un tiempo sin dibujar (si está activado)
- **Implementación:** `renderer/lib/state.ts:258-262, 428-436`

**RF-007: Deshacer/Rehacer**
- La app DEBE permitir deshacer y rehacer trazos
- **Implementación:** `renderer/lib/state.ts:735-747`

**RF-008: Múltiples Colores y Tamaños**
- La app DEBE permitir seleccionar entre 6 colores y 3 tamaños
- **Implementación:** `renderer/lib/defaults.ts:21-35`

**RF-009: Controles Ocultos**
- Los controles DEBEN estar ocultos por defecto y aparecer al acercar el cursor a la esquina inferior izquierda
- **Implementación:** `renderer/components/controls.tsx:106-135`

#### Requerimientos No Funcionales (RNF):

**RNF-001: Rendimiento**
- La app DEBE renderizar trazos en tiempo real sin lag perceptible
- **Implementación:** Doble canvas (currentCanvas para trazo actual, marksCanvas para trazos completados)
- **Archivo:** `renderer/components/canvas.tsx:60-61`

**RNF-002: Transparencia**
- La ventana DEBE ser completamente transparente excepto por los trazos y controles
- **Implementación:** `main/background.js:45`, `renderer/components/canvas.tsx:97`

**RNF-003: Comportamiento de Ventana**
- La ventana NO DEBE poder ser redimensionada o movida por el usuario
- La ventana DEBE maximizarse automáticamente al iniciar
- **Implementación:** `main/background.js:53, 56`

**RNF-004: Persistencia de Estado**
- La posición y tamaño de la ventana DEBEN persistirse entre sesiones
- **Implementación:** `main/helpers/create-window.js:10, 60-64` (usa electron-store)

**RNF-005: Actualizaciones Automáticas**
- La app DEBE verificar actualizaciones automáticamente al iniciar
- **Implementación:** `main/background.js:17-37, 73`

### 2.B Gestión de Inputs (Atajos y Mouse)

#### Atajos de Teclado Detectados:

**Archivo:** `renderer/hooks/useKeyboardEvents.tsx`

| Atajo | Función | Evento State Designer |
|-------|---------|----------------------|
| `Command + Option + Z` | Activa app globalmente | `ACTIVATE_SHORTCUT` |
| `Escape` | Desactiva app | `DEACTIVATED` |
| `D` o `P` (minúscula) | Selecciona lápiz | `SELECTED_PENCIL` |
| `D` o `P` (mayúscula) | Alterna presión | `TOGGLED_PRESSURE` |
| `E` | Selecciona elipse | `SELECTED_ELLIPSE` |
| `R` | Selecciona rectángulo | `SELECTED_RECT` |
| `A` | Selecciona flecha | `SELECTED_ARROW` |
| `1-6` | Selecciona color (índice 0-5) | `CHANGED_COLOR_KEY` |
| `Command + 1-3` | Selecciona tamaño (índice 0-2) | `CHANGED_SIZE_KEY` |
| `Command + Z` | Deshacer | `UNDO` |
| `Command + Shift + Z` | Rehacer | `REDO` |
| `Command + E` | Limpia pantalla (soft) | `SOFT_CLEARED` |
| `Command + Shift + E` | Limpia y desactiva (hard) | `HARD_CLEARED` |
| `Command + F` | Alterna fading | `TOGGLED_FADING` |

#### Comportamiento del Mouse:

**Estado Inactivo (`inactive`):**
- **Click-through activado:** `setIgnoreMouseEvents(true, { forward: true })`
- El cursor pasa completamente a través de la ventana
- Los eventos de mouse no se capturan
- El cursor del sistema se muestra normalmente
- **Archivo:** `renderer/lib/state.ts:446-451`

**Estado Activo (`active`):**
- **Click-through desactivado:** `setIgnoreMouseEvents(false, { forward: false })`
- La ventana captura todos los eventos de mouse
- El cursor del sistema se oculta: `document.body.style.cursor = "none"`
- Se muestra cursor personalizado (ícono de lápiz) cuando no se está dibujando
- **Archivo:** `renderer/lib/state.ts:439-444`

**Estado Dibujando (`active.canvas.drawing`):**
- Se capturan eventos `pointerdown`, `pointermove`, `pointerup`
- Se detecta presión del lápiz (`e.pressure`)
- Se detecta tipo de puntero (`e.pointerType`: "mouse", "pen", "touch")
- Si es lápiz (`pointerType === "pen"`), el cursor se oculta automáticamente
- **Archivo:** `renderer/components/canvas.tsx:37-57`, `renderer/lib/state.ts:411-414`

**Transición Inactivo → Activo:**
- Se activa cuando:
  - Usuario presiona atajo global `Command + Option + Z`
  - Usuario entra al área de controles (`ENTERED_CONTROLS`)
  - Usuario selecciona color o herramienta (`SELECTED`)
- **Archivo:** `renderer/lib/state.ts:93-111`

**Transición Activo → Inactivo:**
- Se desactiva cuando:
  - Usuario presiona `Escape` (`DEACTIVATED`)
  - La ventana pierde foco (`BLURRED_WINDOW`)
  - Usuario sale del área de controles sin seleccionar nada (`LEFT_CONTROLS`)
- **Archivo:** `renderer/lib/state.ts:94-101, 115-116`

---

## 3. Ingeniería Inversa y Arquitectura Técnica (Deep Dive)

### 3.A Estrategia del "Transparent Board"

#### Configuración de BrowserWindow para Transparencia:

**Archivo:** `main/background.js:41-51`

```javascript
const mainWindow = createWindow("main", {
  fullscreenable: false,
  width: 100,
  height: 100,
  transparent: true,        // ← Clave para transparencia
  frame: false,             // ← Sin barra de título
  titleBarStyle: "customButtonsOnHover",
  webPreferences: { 
    enableRemoteModule: true, 
    nodeIntegration: true 
  },
  hasShadow: false,         // ← Sin sombra para mejor transparencia
  title: "Telestrator",
})
```

**Explicación Técnica:**
- `transparent: true` - Habilita el modo de ventana transparente en Electron. Esto permite que el contenido HTML/CSS con `background-color: transparent` sea realmente transparente, mostrando el escritorio debajo.
- `frame: false` - Elimina la barra de título y bordes de la ventana, esencial para una experiencia de dibujo inmersiva.
- `hasShadow: false` - Elimina la sombra de la ventana que podría interferir con la transparencia.

**Always-On-Top:**

**Archivo:** `main/background.js:55`

```javascript
mainWindow.setAlwaysOnTop(true, "floating")
```

- `setAlwaysOnTop(true, "floating")` - Mantiene la ventana siempre visible sobre otras aplicaciones. El nivel "floating" es específico de macOS y coloca la ventana en un nivel superior al de las ventanas normales.

**Maximización Automática:**

**Archivo:** `main/background.js:53`

```javascript
mainWindow.maximize()
```

- Maximiza la ventana para cubrir toda la pantalla disponible.

#### Click-Through: API `setIgnoreMouseEvents`

**Implementación:**

**Estado Inactivo (Click-Through ON):**
**Archivo:** `renderer/lib/state.ts:446-451`

```typescript
deactivate() {
  const mainWindow = remote.getCurrentWindow()
  mainWindow.setIgnoreMouseEvents(true, { forward: true })
  document.body.style.setProperty("cursor", "auto")
}
```

- `setIgnoreMouseEvents(true, { forward: true })` - Hace que la ventana ignore todos los eventos de mouse. El parámetro `forward: true` reenvía los eventos a las ventanas subyacentes, permitiendo que el usuario interactúe con aplicaciones debajo.

**Estado Activo (Click-Through OFF):**
**Archivo:** `renderer/lib/state.ts:439-444`

```typescript
activate() {
  const mainWindow = remote.getCurrentWindow()
  mainWindow.maximize()
  mainWindow.setIgnoreMouseEvents(false, { forward: false })
  document.body.style.setProperty("cursor", "none")
}
```

- `setIgnoreMouseEvents(false, { forward: false })` - La ventana comienza a capturar eventos de mouse normalmente. El cursor del sistema se oculta para mostrar el cursor personalizado de la app.

**Detección de Cuándo Capturar el Mouse:**

La transición entre estados se maneja mediante la máquina de estados (`state-designer`):

1. **Entrada a controles:** Cuando el cursor entra al área de controles (esquina inferior izquierda), se dispara `ENTERED_CONTROLS` → Estado `selecting` → `activate()` se ejecuta.
   - **Archivo:** `renderer/components/controls.tsx:29`
   - **Archivo:** `renderer/lib/state.ts:100, 104`

2. **Selección de herramienta/color:** Al seleccionar cualquier opción, se dispara `SELECTED` → Estado `active` → `activate()` se ejecuta.
   - **Archivo:** `renderer/components/controls.tsx:31, 38, 46, etc.`

3. **Atajo global:** Cuando se presiona `Command + Option + Z`, el Main Process envía `ACTIVATE_SHORTCUT` vía IPC → Estado `active` → `activate()` se ejecuta.
   - **Archivo:** `main/background.js:79-81`
   - **Archivo:** `renderer/lib/state.ts:96-98`

4. **Desactivación:** Al presionar `Escape` o perder foco, se dispara `DEACTIVATED` o `BLURRED_WINDOW` → Estado `inactive` → `deactivate()` se ejecuta.
   - **Archivo:** `renderer/lib/state.ts:115-116, 94-101`

### 3.B Manejo de Eventos de Teclado

#### Global vs Local: Implementación de Atajos Globales

**Atajo Global (`Command + Option + Z`):**

**Archivo:** `main/background.js:76-86`

```javascript
const ret = globalShortcut.register("CommandOrControl+Option+Z", () => {
  app.focus({ steal: true })
  mainWindow.webContents.focus()
  mainWindow.webContents.send("projectMsg", {
    eventName: "ACTIVATE_SHORTCUT",
  })
})

if (!ret) {
  console.warn("Shortcut registration failed.")
}
```

**Explicación Técnica:**
- **`globalShortcut.register()`** - API nativa de Electron que registra un atajo de teclado a nivel del sistema operativo. Funciona incluso cuando la aplicación no tiene foco.
- **`CommandOrControl`** - Se adapta automáticamente: `Command` en macOS, `Ctrl` en Windows/Linux.
- **`app.focus({ steal: true })`** - Roba el foco de otras aplicaciones y lo da a Electron.
- **`mainWindow.webContents.send("projectMsg", ...)`** - Envía un mensaje IPC al Renderer Process.

**Flujo de Datos (Atajo Global):**

```
1. Usuario presiona Command + Option + Z
   ↓
2. Sistema Operativo → Electron Main Process
   ↓
3. globalShortcut callback ejecutado (main/background.js:77)
   ↓
4. app.focus() + mainWindow.webContents.focus()
   ↓
5. mainWindow.webContents.send("projectMsg", { eventName: "ACTIVATE_SHORTCUT" })
   ↓
6. Renderer Process recibe mensaje (renderer/hooks/useWindowEvents.tsx:8)
   ↓
7. state.send("ACTIVATE_SHORTCUT") → State Machine
   ↓
8. State Machine: inactive → active (renderer/lib/state.ts:96-98)
   ↓
9. activate() ejecutado → setIgnoreMouseEvents(false)
   ↓
10. UI reacciona: controles visibles, cursor personalizado
```

**Atajos Locales (Requieren Foco):**

**Archivo:** `renderer/hooks/useKeyboardEvents.tsx:4-86`

```typescript
useEffect(() => {
  function releaseControl(e: KeyboardEvent) {
    switch (e.key) {
      case "1": case "2": ... case "6": {
        if (e.metaKey) {
          state.send("CHANGED_SIZE_KEY", { index: Number(e.key) - 1 })
        } else {
          state.send("CHANGED_COLOR_KEY", { index: Number(e.key) - 1 })
        }
        break
      }
      // ... más casos
    }
  }
  document.addEventListener("keydown", releaseControl)
  return () => document.removeEventListener("keydown", releaseControl)
}, [])
```

**Explicación Técnica:**
- **Event Listener DOM nativo** - `document.addEventListener("keydown", ...)` solo captura eventos cuando la ventana tiene foco.
- **No usa librerías de terceros** - No se detecta uso de `iohook` u otras librerías nativas para captura global de teclado.
- **Integración directa con State Machine** - Los eventos se convierten directamente en eventos de la máquina de estados.

**Flujo de Datos (Atajo Local):**

```
1. Usuario presiona tecla (ej. "D")
   ↓
2. Browser captura evento keydown (solo si ventana tiene foco)
   ↓
3. useKeyboardEvents callback ejecutado (renderer/hooks/useKeyboardEvents.tsx:6)
   ↓
4. state.send("SELECTED_PENCIL") → State Machine
   ↓
5. State Machine: tool → pencil (renderer/lib/state.ts:185)
   ↓
6. setToolPencil() ejecutado → data.selectedTool = "pencil"
   ↓
7. UI reacciona: botón de lápiz se marca como seleccionado
```

**Limpieza de Atajos:**

**Archivo:** `main/background.js:88-91`

```javascript
app.on("will-quit", () => {
  globalShortcut.unregisterAll()
})
```

- Al cerrar la aplicación, se desregistran todos los atajos globales para evitar conflictos.

### 3.C Gestión de Estado

#### Sistema de Gestión de Estado: State Designer (FSM)

**Librería:** `state-designer` v1.5.6 + `@state-designer/react` v1.6.1

**Archivo Principal:** `renderer/lib/state.ts`

**Arquitectura:**
- **Máquina de Estados Finita (FSM)** - El estado de la aplicación se modela como una FSM jerárquica.
- **Estado centralizado** - Todo el estado vive en un solo objeto `state` creado con `createState()`.
- **React Hooks** - `useSelector` permite a los componentes React suscribirse a partes específicas del estado.

**Estructura del Estado:**

```typescript
data: {
  isFading: boolean,           // Fading activado/desactivado
  isDragging: boolean,        // (no usado actualmente)
  fadeDelay: number,          // Tiempo antes de empezar a desvanecer (1 segundo)
  fadeDuration: number,       // Duración del desvanecimiento (0.5 segundos)
  hideCursor: boolean,        // Ocultar cursor cuando se dibuja con lápiz
  refs: Refs | undefined,    // Referencias a elementos DOM (canvas, frame)
  color: string,              // Color actual (formato "R, G, B")
  size: number,               // Tamaño actual del trazo
  pressure: boolean,          // Presión sensible activada
  fading: CompleteMark[],     // Trazos que se están desvaneciendo
  marks: CompleteMark[],      // Trazos completados y visibles
  currentMark: Mark | undefined, // Trazo en progreso
  redos: CompleteMark[],      // Pila de rehacer
  canvasSize: { width, height },
  selectedTool: string,       // "pencil" | "rect" | "ellipse" | "arrow" | "eraser"
}
```

**Jerarquía de Estados:**

```
app
├── loading (inicial)
└── ready
    └── inactive (click-through ON)
    └── selecting (cursor en controles)
    └── active (click-through OFF)
        ├── tool
        │   ├── pencil
        │   ├── rect
        │   ├── ellipse
        │   ├── arrow
        │   └── eraser
        └── canvas
            ├── notDrawing
            └── drawing
cursor
├── cursorVisible
└── cursorHidden
marks
├── noMarks
├── hasMarks (con fading)
└── notFading (sin fading)
```

**Sincronización Main ↔ Renderer:**

**Comunicación IPC (Inter-Process Communication):**

**Main Process → Renderer:**
**Archivo:** `main/background.js:60-70, 79-81`

```javascript
// Envío de eventos desde Main
mainWindow.webContents.send("projectMsg", { 
  eventName: "FOCUSED_WINDOW" 
})
mainWindow.webContents.send("projectMsg", { 
  eventName: "ACTIVATE_SHORTCUT" 
})
```

**Renderer Process → State Machine:**
**Archivo:** `renderer/hooks/useWindowEvents.tsx:6-15`

```typescript
useEffect(() => {
  function handleEvent(_: IpcRendererEvent, ...args: any[]) {
    state.send(args[0].eventName, args[0].payload || {})
    document.body.focus()
  }
  ipcRenderer.on("projectMsg", handleEvent)
  return () => {
    ipcRenderer.off("projectMsg", handleEvent)
  }
})
```

**Flujo de Sincronización:**

```
Main Process Event (ej. window focus)
  ↓
mainWindow.webContents.send("projectMsg", { eventName: "FOCUSED_WINDOW" })
  ↓
Renderer Process: ipcRenderer.on("projectMsg", ...)
  ↓
state.send("FOCUSED_WINDOW") → State Machine
  ↓
State Machine procesa evento y actualiza estado
  ↓
Componentes React suscritos (useSelector) se re-renderizan
```

**No hay comunicación Renderer → Main:**
- El Renderer Process no envía mensajes al Main Process en el código analizado.
- Toda la comunicación es unidireccional: Main → Renderer.

**Persistencia de Estado:**
- **No hay persistencia de trazos** - Los trazos se pierden al cerrar la aplicación.
- **Persistencia de ventana:** La posición y tamaño de la ventana se guardan usando `electron-store` en `main/helpers/create-window.js:10, 60-64`.

**React Hooks Integration:**

**Archivo:** `renderer/lib/state.ts:853`

```typescript
export const useSelector = createSelectorHook(state)
```

**Uso en Componentes:**
**Archivo:** `renderer/components/canvas.tsx:10-12`

```typescript
const showCursor = useSelector((state) => {
  return state.isIn("active", "cursorVisible") && !state.isIn("drawing")
})
```

- `useSelector` permite a los componentes suscribirse selectivamente a partes del estado.
- Solo se re-renderizan cuando el estado seleccionado cambia.

### 3.D Arquitectura de Dibujo

#### Tecnología de Canvas: HTML5 Canvas API

**Implementación:** Doble Canvas Strategy

**Archivo:** `renderer/components/canvas.tsx:60-61`

```tsx
<canvas ref={rMarksCanvas} width={400} height={400} />
<canvas ref={rCurrentCanvas} width={400} height={400} />
```

**Estrategia de Doble Canvas:**

1. **`marksCanvas` (Canvas de Trazos Completados):**
   - Contiene todos los trazos finalizados (`marks[]` y `fading[]`)
   - Se redibuja completamente cuando se agregan/eliminan trazos
   - **Archivo:** `renderer/lib/state.ts:655-682` (`drawPreviousMarks`)

2. **`currentCanvas` (Canvas de Trazo Actual):**
   - Contiene solo el trazo en progreso (`currentMark`)
   - Se limpia y redibuja en cada movimiento del cursor
   - **Archivo:** `renderer/lib/state.ts:683-733` (`drawCurrentMark`)

**Ventajas de esta Estrategia:**
- **Rendimiento:** Solo se redibuja el trazo actual en cada frame, no todos los trazos.
- **Separación de responsabilidades:** Trazos completos vs. trazo en progreso.
- **Fácil limpieza:** Para limpiar solo el trazo actual, basta con limpiar `currentCanvas`.

#### Renderizado de Trazos sobre Fondo Transparente

**Configuración de Transparencia:**

**CSS:**
**Archivo:** `renderer/components/canvas.tsx:95-100`

```tsx
const CanvasContainer = styled.div`
  overflow: hidden;
  background-color: transparent;  // ← Fondo transparente
  position: relative;
  opacity: 0.82;  // ← Ligeramente transparente para mejor visibilidad
`
```

**Canvas Context:**
**Archivo:** `renderer/lib/state.ts:459-471`

```typescript
setupCanvases(data, payload, elements: Elements) {
  {
    const cvs = elements.currentCanvas
    const ctx = cvs.getContext("2d")
    ctx.globalCompositeOperation = "source-over"  // ← Modo de composición normal
    ctx.save()
  }
  // ...
}
```

**Renderizado de Trazos:**

**Trazos Freehand (Lápiz):**
**Archivo:** `renderer/lib/state.ts:768-782`

```typescript
function getFreehandPath(mark: Mark, isPressure: boolean) {
  const { points } = mark
  const path = new Path2D(
    getSvgPathFromStroke(
      getStroke(points, {
        size: mark.size * 2,
        thinning: isPressure ? 0.618 : 0,  // ← Variación de grosor con presión
        simulatePressure: mark.pointerType !== "pen",
      })
    )
  )
  return path
}
```

**Proceso:**
1. **Captura de puntos:** Se capturan puntos `[x, y, pressure]` durante el arrastre.
2. **Generación de trazo:** `perfect-freehand.getStroke()` genera un trazo suave a partir de los puntos.
3. **Conversión a Path2D:** `getSvgPathFromStroke()` convierte el trazo a un path SVG, luego a `Path2D`.
4. **Renderizado:** `ctx.fill(path)` rellena el path con el color seleccionado.

**Trazos Geométricos (Rect, Ellipse, Arrow):**
**Archivo:** `renderer/lib/state.ts:784-834`

```typescript
function getRectPath(mark: Mark) {
  const { points } = mark
  const path = new Path2D()
  if (points.length < 2) return path
  const x0 = Math.min(points[0][0], points[1][0])
  const y0 = Math.min(points[0][1], points[1][1])
  const x1 = Math.max(points[0][0], points[1][0])
  const y1 = Math.max(points[0][1], points[1][1])
  path.rect(x0, y0, x1 - x0, y1 - y0)
  return path
}
```

- Se usan solo 2 puntos: inicio y fin del arrastre.
- Se calculan las coordenadas mínimas/máximas para crear el rectángulo/elipse.
- Para flechas, se calculan puntos adicionales para la punta.

**Renderizado con Opacidad (Fading):**
**Archivo:** `renderer/lib/state.ts:673`

```typescript
ctx.globalAlpha = easeOutQuad(Math.min(1, mark.strength))
```

- `mark.strength` comienza en 1.0 y se reduce gradualmente durante el desvanecimiento.
- `easeOutQuad` aplica una curva de animación suave.
- `globalAlpha` controla la opacidad del trazo.

**Modo de Composición (Eraser):**
**Archivo:** `renderer/lib/state.ts:670-672, 722-724`

```typescript
ctx.globalCompositeOperation = mark.eraser
  ? "destination-out"  // ← Borra el contenido existente
  : "source-over"      // ← Dibuja sobre el contenido existente
```

- `destination-out` elimina píxeles donde se dibuja, creando el efecto de borrador.
- `source-over` es el modo normal de dibujo.

**Soporte de Presión:**

**Detección:**
**Archivo:** `renderer/components/canvas.tsx:37-42`

```tsx
onPointerDown={(e) =>
  state.send("STARTED_DRAWING", {
    pressure: e.pressure,  // ← Presión del lápiz (0.0 - 1.0)
    tiltX: e.tiltX,
    tiltY: e.tiltY,
  })
}
```

**Uso en Trazos:**
**Archivo:** `renderer/lib/state.ts:773-777`

```typescript
getStroke(points, {
  size: mark.size * 2,
  thinning: isPressure ? 0.618 : 0,  // ← Aplica variación de grosor
  simulatePressure: mark.pointerType !== "pen",  // ← Simula presión para mouse
})
```

- `perfect-freehand` usa la presión para variar el grosor del trazo.
- Si `pressure: false` en la configuración, se desactiva la variación.
- Para mouse (sin presión real), se simula presión basada en velocidad.

---

## 4. Referencias de Archivos por Funcionalidad

### Configuración de Ventana y Transparencia:
- `main/background.js:41-56` - Creación de ventana transparente
- `main/background.js:53-56` - Configuración always-on-top y click-through
- `main/helpers/create-window.js` - Helper para crear ventana con persistencia

### Gestión de Estado:
- `renderer/lib/state.ts` - Máquina de estados completa (FSM)
- `renderer/lib/defaults.ts` - Valores por defecto (colores, tamaños)

### Dibujo y Canvas:
- `renderer/components/canvas.tsx` - Componente principal del canvas
- `renderer/lib/state.ts:459-733` - Funciones de renderizado
- `renderer/lib/state.ts:768-834` - Generación de paths (freehand, rect, ellipse, arrow)
- `renderer/lib/utils.ts` - Utilidades (conversión SVG path)

### Eventos y Inputs:
- `renderer/hooks/useKeyboardEvents.tsx` - Manejo de atajos de teclado locales
- `renderer/hooks/usePointer.tsx` - Tracking de posición del cursor
- `renderer/hooks/useWindowEvents.tsx` - Eventos IPC desde Main Process
- `main/background.js:76-86` - Registro de atajo global

### UI y Controles:
- `renderer/components/controls.tsx` - Panel de controles (herramientas, colores, tamaños)
- `renderer/components/cursor.tsx` - Cursor personalizado

### Build y Distribución:
- `electron-builder.yml` - Configuración de build
- `package.json` - Dependencias y scripts

---

## 5. Conclusiones y Observaciones Técnicas

### Fortalezas Arquitectónicas:
1. **Separación clara Main/Renderer** - Uso correcto de IPC para comunicación.
2. **FSM bien estructurada** - State Designer proporciona un modelo de estado predecible y mantenible.
3. **Doble Canvas Strategy** - Optimización inteligente para rendimiento.
4. **Click-through bien implementado** - Transición fluida entre estados activo/inactivo.

### Áreas de Mejora Potencial:
1. **Solo macOS en build** - Falta configuración para Windows/Linux.
2. **Sin persistencia de trazos** - Los dibujos se pierden al cerrar.
3. **Electron 11** - Versión antigua, podría actualizarse a versión más reciente.
4. **Node.js v12** - Versión EOL, debería actualizarse.

### Dependencias Clave:
- `perfect-freehand` - Crítica para trazos suaves con presión.
- `state-designer` - Core de la arquitectura de estado.
- `framer-motion` - Usado para animación del cursor.

---

**Fin del Reporte**

