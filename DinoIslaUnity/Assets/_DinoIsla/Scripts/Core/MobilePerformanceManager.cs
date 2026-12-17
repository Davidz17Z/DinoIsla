using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace DinoIsla
{
    /// <summary>
    /// Ajustes de rendimiento en tiempo de ejecución para Android:
    /// - Fija los FPS objetivo (60 = alto, 30 = ahorro de batería).
    /// - Evita que la pantalla se apague mientras se juega.
    /// - Resolución adaptativa: baja/sube el Render Scale de URP según el tiempo de frame,
    ///   para mantener los FPS estables cuando el móvil se calienta (thermal throttling).
    /// Colócalo en un único GameObject de la escena ("_Rendimiento").
    /// </summary>
    [DefaultExecutionOrder(-200)]
    public class MobilePerformanceManager : MonoBehaviour
    {
        public enum FrameRateMode { Rendimiento60 = 60, AhorroBateria30 = 30 }

        [Header("FPS objetivo")]
        [SerializeField] private FrameRateMode frameRateMode = FrameRateMode.Rendimiento60;
        [Tooltip("Si está activo, el juego arranca a 30 FPS cuando el dispositivo tiene poca memoria (gama media).")]
        [SerializeField] private bool use30FpsOnLowMemoryDevices = true;
        [Tooltip("Memoria del sistema (MB) por debajo de la cual se considera gama media.")]
        [SerializeField] private int lowMemoryThresholdMB = 6000;

        [Header("Resolución adaptativa (URP Render Scale)")]
        [SerializeField] private bool adaptiveResolution = true;
        [SerializeField, Range(0.5f, 1f)] private float minRenderScale = 0.65f;
        [SerializeField, Range(0.5f, 1f)] private float maxRenderScale = 1.0f;
        [SerializeField, Range(0.5f, 1f)] private float startRenderScale = 0.85f;
        [Tooltip("Paso de cambio del Render Scale en cada ajuste.")]
        [SerializeField] private float renderScaleStep = 0.05f;
        [Tooltip("Segundos de muestreo entre cada evaluación del rendimiento.")]
        [SerializeField] private float sampleWindowSeconds = 2f;

        [Header("Depuración")]
        [SerializeField] private bool showFpsCounter = false;

        private UniversalRenderPipelineAsset urpAsset;
        private float originalRenderScale = 1f;
        private float currentRenderScale;
        private float accumulatedTime;
        private int accumulatedFrames;
        private int consecutiveGoodWindows;
        private float displayedFps;
        private GUIStyle fpsStyle;

        /// <summary>FPS objetivo efectivo tras aplicar la detección de gama.</summary>
        public int TargetFps { get; private set; }

        private void Awake()
        {
            // El VSync en móvil lo gestiona Application.targetFrameRate; QualitySettings.vSyncCount debe ser 0.
            QualitySettings.vSyncCount = 0;

            TargetFps = (int)frameRateMode;
            if (use30FpsOnLowMemoryDevices && SystemInfo.systemMemorySize > 0 &&
                SystemInfo.systemMemorySize < lowMemoryThresholdMB && Application.isMobilePlatform)
            {
                TargetFps = 30;
            }
            Application.targetFrameRate = TargetFps;

            // No apagar la pantalla durante la partida.
            Screen.sleepTimeout = SleepTimeout.NeverSleep;

            // Obtenemos el asset de URP activo (el de la calidad actual tiene prioridad).
            urpAsset = QualitySettings.renderPipeline as UniversalRenderPipelineAsset;
            if (urpAsset == null)
            {
                urpAsset = GraphicsSettings.defaultRenderPipeline as UniversalRenderPipelineAsset;
            }

            if (urpAsset != null)
            {
                // Guardamos el valor original para restaurarlo al salir (en el Editor el asset se modificaría en disco).
                originalRenderScale = urpAsset.renderScale;
                currentRenderScale = Mathf.Clamp(startRenderScale, minRenderScale, maxRenderScale);
                urpAsset.renderScale = currentRenderScale;
            }
            else
            {
                adaptiveResolution = false;
                Debug.LogWarning("[DinoIsla] No se encontró un UniversalRenderPipelineAsset activo. Resolución adaptativa desactivada.");
            }
        }

        /// <summary>Permite cambiar los FPS objetivo desde un menú de opciones.</summary>
        public void SetFrameRateMode(FrameRateMode mode)
        {
            frameRateMode = mode;
            TargetFps = (int)mode;
            Application.targetFrameRate = TargetFps;
            consecutiveGoodWindows = 0;
        }

        private void Update()
        {
            // unscaledDeltaTime: no le afecta la pausa ni la cámara lenta.
            accumulatedTime += Time.unscaledDeltaTime;
            accumulatedFrames++;

            if (accumulatedTime < sampleWindowSeconds)
            {
                return;
            }

            float averageFps = accumulatedFrames / accumulatedTime;
            displayedFps = averageFps;
            accumulatedTime = 0f;
            accumulatedFrames = 0;

            if (adaptiveResolution)
            {
                EvaluateRenderScale(averageFps);
            }
        }

        /// <summary>
        /// Baja la resolución rápido si no llegamos al objetivo y la sube despacio
        /// (tras varias ventanas buenas seguidas) para evitar oscilaciones.
        /// </summary>
        private void EvaluateRenderScale(float averageFps)
        {
            float target = TargetFps;

            if (averageFps < target * 0.9f)
            {
                consecutiveGoodWindows = 0;
                SetRenderScale(currentRenderScale - renderScaleStep);
            }
            else if (averageFps >= target * 0.98f)
            {
                consecutiveGoodWindows++;
                if (consecutiveGoodWindows >= 3)
                {
                    consecutiveGoodWindows = 0;
                    SetRenderScale(currentRenderScale + renderScaleStep);
                }
            }
            else
            {
                consecutiveGoodWindows = 0;
            }
        }

        private void SetRenderScale(float value)
        {
            float clamped = Mathf.Clamp(value, minRenderScale, maxRenderScale);
            if (Mathf.Approximately(clamped, currentRenderScale) || urpAsset == null)
            {
                return;
            }
            currentRenderScale = clamped;
            urpAsset.renderScale = currentRenderScale;
        }

        private void OnDestroy()
        {
            RestoreRenderScale();
        }

        private void OnApplicationQuit()
        {
            RestoreRenderScale();
        }

        private void RestoreRenderScale()
        {
            if (urpAsset != null)
            {
                urpAsset.renderScale = originalRenderScale;
            }
        }

        private void OnGUI()
        {
            if (!showFpsCounter)
            {
                return;
            }
            if (fpsStyle == null)
            {
                fpsStyle = new GUIStyle(GUI.skin.label) { fontSize = Mathf.Max(18, Screen.height / 40) };
                fpsStyle.normal.textColor = Color.yellow;
            }
            GUI.Label(new Rect(Screen.width - 330, 10, 320, 40),
                $"FPS {displayedFps:0}  |  Escala {currentRenderScale:0.00}", fpsStyle);
        }
    }
}
