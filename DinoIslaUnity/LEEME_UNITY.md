# Dino Isla 3D (Unity 6 + URP), Fase 1

Prototipo jugable con jugador móvil, cámara 1ª/3ª persona, interacción y supervivencia.
Probado a nivel de compilación: Unity 6 LTS (6000.x), URP 17, Input System nuevo o Input Manager clásico.

---

## 1. Arquitectura

### Estructura de carpetas

```
Assets/
└── _DinoIsla/                  ← todo lo nuestro aquí (el "_" lo deja arriba en el Project)
    ├── Art/
    │   ├── Materials/          ← materiales URP Lit (los genera el menú)
    │   ├── Models/             ← FBX (dinos, jugador, rocas) con LOD0/LOD1/LOD2
    │   ├── Textures/           ← PBR: BaseMap, MaskMap (Metal/AO/Smooth), Normal → ASTC
    │   ├── Shaders/            ← Shader Graph (agua, vegetación con viento)
    │   ├── Animations/
    │   ├── VFX/
    │   └── UI/                 ← sprites del HUD
    ├── Audio/
    ├── Prefabs/                ← Player, Dinos, Recursos, Estructuras, UI
    ├── Scenes/                 ← Prototipo.unity
    ├── ScriptableObjects/      ← (Fase 2) Ítems, Recetas, Especies de dino
    ├── Settings/               ← Assets URP, Volume Profiles
    ├── Terrain/                ← TerrainData, capas, detalles
    └── Scripts/
        ├── Core/               ← GameEvents, MobilePerformanceManager
        ├── Input/              ← VirtualJoystick, TouchLookArea, MobileButton, MobileInputProvider
        ├── Player/             ← PlayerController, PlayerCameraController
        ├── Survival/           ← SurvivalStat, SurvivalStats, TemperatureZone
        ├── Interaction/        ← IInteractable, PlayerInteractor, ConsumableSource, DinoInfoTarget
        ├── UI/                 ← StatBarUI, SurvivalHUD
        └── Editor/             ← DinoIslaSetup (menú "DinoIsla")
```

### Flujo de datos

```
Toques ─► VirtualJoystick / TouchLookArea / MobileButton
              │
              ▼
       MobileInputProvider  (+ teclado en Editor)
         │            │             │
         ▼            ▼             ▼
 PlayerController  PlayerCamera  PlayerInteractor ──► IInteractable (agua, bayas, dinos…)
         │                              │
         ▼                              ▼
   SurvivalStats ◄──────────── ConsumableSource (Eat/Drink)
         │  ▲
         │  └── TemperatureZone (hogueras, nieve)
         ▼
    SurvivalHUD ◄── GameEvents.Notify (avisos)
```

---

## 2. Configuración de rendimiento móvil

> El menú **DinoIsla → 1** y **DinoIsla → 2** aplican estas tablas automáticamente.
> Las tablas sirven para revisar o para hacerlo a mano.

### Player Settings (Edit → Project Settings → Player → pestaña Android)

| Ajuste | Valor | Motivo |
|---|---|---|
| Other → Color Space | **Linear** | PBR correcto |
| Other → Auto Graphics API | **Desactivado** | |
| Other → Graphics APIs | **Vulkan**, luego **OpenGLES3** | Vulkan: menos CPU por draw call; GLES3 de respaldo |
| Other → Scripting Backend | **IL2CPP** | Código nativo, 2–3× más rápido que Mono |
| Other → IL2CPP Code Generation | Faster runtime | |
| Other → C++ Compiler Configuration | **Release** | |
| Other → Target Architectures | **ARM64** (desmarca ARMv7) | Obligatorio en Google Play |
| Other → Minimum API Level | **26 (Android 8.0)** | Drivers Vulkan maduros |
| Other → Target API Level | Automatic (highest) | |
| Other → Managed Stripping Level | Low | Seguro con reflexión |
| Other → Optimize Mesh Data | ✔ | |
| Other → Prebake Collision Meshes | ✔ | |
| Resolution → Optimized Frame Pacing | ✔ | Frames estables (Swappy) |
| Resolution → Orientación | Landscape Left + Right | |
| Build Profiles → Android → Texture Compression | **ASTC** | |

**Texturas (importador):** ASTC 6×6 para albedo, ASTC 5×5 para normales, ASTC 8×8 para terreno/lejanos.
Max Size: 2048 los héroes (dinos/jugador), 1024 los props, 512 la vegetación. Generate Mip Maps ✔.

**Android Resolution Scaling:** déjalo desactivado (lo gestiona `MobilePerformanceManager` vía Render Scale).

### URP Asset (Assets/Settings/Mobile_RPAsset, o el que use tu nivel de calidad)

| Sección | Ajuste | Valor |
|---|---|---|
| Rendering | Depth Texture / Opaque Texture | ✔ / ✔ (Downsampling 2× Bilinear), para el agua realista |
| Rendering | SRP Batcher | ✔ |
| Rendering | Dynamic Batching | ✘ |
| Quality | HDR | ✔ (Precision 32 bits) |
| Quality | Anti Aliasing (MSAA) | **2×** (casi gratis en GPUs tile-based) |
| Quality | Render Scale | **0.85** (ajuste dinámico 0.65–1.0 en runtime) |
| Quality | LOD Cross Fade | ✔ |
| Lighting | Main Light | Per Pixel, Cast Shadows ✔, Shadow Resolution **2048** |
| Lighting | Additional Lights | Per Pixel, **Per Object Limit 2**, Cast Shadows ✘ |
| Shadows | Max Distance | **60 m** |
| Shadows | Cascade Count | **2** (split 25 %) |
| Shadows | Soft Shadows | ✔ (Quality Low) |
| Post-processing | Grading Mode | Low Dynamic Range, LUT 16 |
| Renderer (Mobile_Renderer) | Rendering Path | **Forward** |
| Renderer | Depth Priming | Disabled |

**Quality (Project Settings → Quality):** en la columna de Android marca como predeterminado el nivel
"Mobile" (o el que use el asset optimizado). VSync Count: **Don't Sync** (el script fija los FPS).

**Iluminación:** sol en tiempo real con sombras; todo lo estático marcado como *Static*; sin Realtime GI.
Más adelante usaremos Lightmaps + Light Probes para cuevas y bases.

**Vegetación densa (fase de entorno):** Terrain Details con GPU Instancing, árboles con LODGroup
(LOD0 0–15 %, LOD1, Billboard), materiales con *Enable GPU Instancing*, Occlusion Culling horneado.

### Objetivo de FPS

`MobilePerformanceManager`: 60 FPS en gama alta, 30 FPS automáticamente con menos de 6 GB de RAM.
Si el móvil se calienta y bajan los FPS, reduce el Render Scale antes que la calidad visual.

---

## 3. Montaje de la escena

### Opción A: automática (recomendada, unos 2 min)

1. **Unity Hub → New project → plantilla "Universal 3D" (URP)**, Unity 6 LTS.
   Necesitas el módulo **Android Build Support** (con OpenJDK y Android SDK & NDK) instalado en Unity Hub.
2. Copia la carpeta `DinoIslaUnity/Assets/_DinoIsla` de este repositorio dentro de la carpeta `Assets/` de tu proyecto.
3. Espera a que compile. Aparece el menú **DinoIsla** en la barra superior.
4. **DinoIsla → 1. Configurar Player Settings (Android)** → acepta "Cambiar a Android".
5. **DinoIsla → 2. Optimizar URP para movil** (si avisa de algún ajuste no encontrado, ponlo a mano con la tabla de arriba).
6. **DinoIsla → 3. Crear escena prototipo**.
7. Pulsa **Play**.

Si Unity pregunta por el *Active Input Handling*, cualquiera de las opciones funciona (los scripts soportan ambas).

### Opción B: manual (para entender o integrar en tu propia escena)

1. **Jugador:** GameObject vacío `Jugador` en (0, 0.1, 0), en la capa **Ignore Raycast**.
   - `CharacterController`: Center (0, 0.9, 0), Radius 0.35, Height 1.8, Step Offset 0.4, Min Move Distance 0.
   - Añade `SurvivalStats`, `PlayerController`, `PlayerInteractor`.
   - Hijo visual (cápsula o tu modelo) **sin collider**, con los pies en y = 0.
2. **Cámara:** Main Camera (tag MainCamera, **no** hija del jugador), Far 400, *Post Processing* ✔ → añade `PlayerCameraController`.
3. **UI:** *GameObject → UI → Canvas* (Scale With Screen Size 1920×1080, Match = 1). Dentro, en este orden:
   - `Zona_Camara`: Image (alfa 0, Raycast Target ✔) anclada a la mitad derecha (Anchor Min 0.5,0 · Max 1,1) → `TouchLookArea`.
   - `Zona_Joystick`: Image (alfa 0) anclada abajo a la izquierda (0,0 → 0.45,0.65) → `VirtualJoystick`.
     - Hijo `Fondo` (Image círculo 280×280) → hijo `Mando` (Image círculo 120×120, anclado al centro).
     - Arrastra `Fondo` y `Mando` a los campos del joystick.
   - 5 Images circulares con `MobileButton` → en *Action* elige Saltar, Correr (marca *Toggle Mode*), Agacharse, Interactuar, CambiarCamara.
   - `Panel_Stats` con 5 barras: Image fondo + hijo Image (**Image Type = Filled, Horizontal**) + Text → `StatBarUI` (elige *Kind* y asigna Fill Image / Value Text).
   - Texts para interacción y avisos; panel de muerte con Button.
   - En el Canvas: `MobileInputProvider` y `SurvivalHUD` (asigna los textos, el panel de muerte y el botón).
4. **Mundo:** suelo con collider; objetos con collider + `ConsumableSource` (agua/comida) o `DinoInfoTarget`;
   hogueras/nieve con `TemperatureZone`.
5. Vacío `_Rendimiento` → `MobilePerformanceManager`.

Todas las referencias marcadas como "opcionales" en el Inspector se autodetectan.

---

## 4. Controles

| Acción | Móvil | Editor/PC |
|---|---|---|
| Moverse | Joystick flotante (izquierda) | WASD |
| Cámara | Arrastrar en la mitad derecha | Arrastrar con el ratón en la mitad derecha / flechas |
| Saltar | SALTAR | Espacio |
| Correr | CORRER (interruptor) | Shift |
| Agacharse | AGACHAR | C |
| Interactuar | USAR (se ilumina si hay objetivo) | E |
| 1ª / 3ª persona | 1ª/3ª | V |

## 5. Qué probar en la escena prototipo

- **Charca azul**: beber (+25 de agua). **Arbustos morados**: comer bayas (3 usos, reaparecen a los 60 s).
- **Dinos** (Parasaurio al norte, Raptor al suroeste): apuntar muestra especie/nivel; USAR los examina.
- **Hoguera** (luz naranja): sube la temperatura. **Zona nevada** (40 m al este): hipotermia y daño.
- **Túnel bajo** (sureste): solo se cruza agachado; no te deja levantarte dentro.
- **Rampa**: pendiente caminable. Rocas: colisión de la cámara.
- Corre hasta agotar la estamina; espera a quedarte sin comida o agua para ver el daño y la pantalla de muerte.

## 6. Generar el APK

### Opción A: sin PC, en la nube (GitHub Actions)

El workflow `.github/workflows/build-unity-apk.yml` instala Unity 6.3 LTS en los servidores de GitHub,
configura Android/URP, genera la escena y compila `DinoIsla3D.apk`.

1. Crea una cuenta gratuita en **id.unity.com**, sin verificación en dos pasos (2FA): con ella el login automático falla.
2. En GitHub, ve a tu repositorio → **Settings → Secrets and variables → Actions → New repository secret** y crea:
   - `UNITY_USERNAME` = el correo de tu cuenta de Unity
   - `UNITY_PASSWORD` = la contraseña de tu cuenta de Unity
3. Pestaña **Actions → "Compilar APK Unity 3D" → Run workflow** (también se lanza solo al cambiar `DinoIslaUnity/`).
4. Al terminar (20–60 min la primera vez; menos después, por la caché), abre la ejecución y descarga **DinoIsla3D-apk**.
5. Descomprime el .zip en el móvil e instala el .apk (permite "instalar apps de origen desconocido").

Si falla, la ejecución incluye el artefacto `unity-build-log` con el registro completo de Unity.

### Opción B: con PC

1. **File → Build Profiles → Android** (en Unity 2022: *Build Settings*) → la escena `Prototipo` ya está en la lista.
2. Conecta el móvil con *Depuración USB* activada → **Build And Run**, o **Build** para obtener el `.apk`.
3. Para medir el rendimiento: activa *Development Build* + *Autoconnect Profiler* y marca `Show Fps Counter` en `_Rendimiento`.
