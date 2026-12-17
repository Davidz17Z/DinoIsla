using DinoIsla.Controls;
using DinoIsla.Interaction;
using DinoIsla.Player;
using DinoIsla.Survival;
using UnityEngine;
using UnityEngine.UI;

namespace DinoIsla.UI
{
    /// <summary>
    /// HUD de supervivencia: conecta SurvivalStats con las barras, muestra el texto de
    /// interacción del punto de mira, los avisos temporales y la pantalla de muerte.
    /// Va en el Canvas. Todas las referencias se pueden autodetectar.
    /// </summary>
    public class SurvivalHUD : MonoBehaviour
    {
        [Header("Jugador (opcional: se autodetecta)")]
        [SerializeField] private SurvivalStats stats;
        [SerializeField] private PlayerInteractor interactor;
        [SerializeField] private PlayerController playerController;
        [SerializeField] private MobileInputProvider input;

        [Header("Textos")]
        [SerializeField] private Text interactionPromptText;
        [SerializeField] private Text notificationText;
        [SerializeField] private float notificationDuration = 2.5f;

        [Header("Muerte")]
        [SerializeField] private GameObject deathPanel;
        [SerializeField] private Button respawnButton;

        [Header("Temperatura: rango visual de la barra (°C)")]
        [SerializeField] private Vector2 temperatureBarRange = new Vector2(31f, 43f);

        private StatBarUI healthBar, staminaBar, foodBar, waterBar, temperatureBar;
        private float notificationHideTime;
        private float nextPromptRefresh;
        private string lastPrompt;

        /// <summary>Configuración desde código (usado por el constructor de escena del Editor).</summary>
        public void Configure(Text promptText, Text notification, GameObject deathPanelObject, Button respawn)
        {
            interactionPromptText = promptText;
            notificationText = notification;
            deathPanel = deathPanelObject;
            respawnButton = respawn;
        }

        private void Awake()
        {
            if (stats == null) stats = FindFirstObjectByType<SurvivalStats>();
            if (interactor == null) interactor = FindFirstObjectByType<PlayerInteractor>();
            if (playerController == null) playerController = FindFirstObjectByType<PlayerController>();
            if (input == null) input = FindFirstObjectByType<MobileInputProvider>();

            // Las barras se identifican por su "Kind", no hace falta arrastrarlas una a una.
            foreach (StatBarUI bar in GetComponentsInChildren<StatBarUI>(true))
            {
                switch (bar.Kind)
                {
                    case StatKind.Salud: healthBar = bar; break;
                    case StatKind.Estamina: staminaBar = bar; break;
                    case StatKind.Hambre: foodBar = bar; break;
                    case StatKind.Sed: waterBar = bar; break;
                    case StatKind.Temperatura: temperatureBar = bar; break;
                }
            }

            if (respawnButton != null)
            {
                respawnButton.onClick.AddListener(OnRespawnClicked);
            }
            if (deathPanel != null)
            {
                deathPanel.SetActive(false);
            }
            if (notificationText != null)
            {
                notificationText.text = string.Empty;
            }
            if (interactionPromptText != null)
            {
                interactionPromptText.text = string.Empty;
            }
        }

        private void OnEnable()
        {
            GameEvents.OnNotification += ShowNotification;

            if (stats != null)
            {
                stats.Health.OnChanged += OnHealthChanged;
                stats.Stamina.OnChanged += OnStaminaChanged;
                stats.Food.OnChanged += OnFoodChanged;
                stats.Water.OnChanged += OnWaterChanged;
                stats.OnTemperatureChanged += OnTemperatureChanged;
                stats.OnDeath += OnDeath;
                stats.OnRevived += OnRevived;
                RefreshAll();
            }
            if (interactor != null)
            {
                interactor.OnTargetChanged += OnTargetChanged;
            }
        }

        private void OnDisable()
        {
            GameEvents.OnNotification -= ShowNotification;

            if (stats != null)
            {
                stats.Health.OnChanged -= OnHealthChanged;
                stats.Stamina.OnChanged -= OnStaminaChanged;
                stats.Food.OnChanged -= OnFoodChanged;
                stats.Water.OnChanged -= OnWaterChanged;
                stats.OnTemperatureChanged -= OnTemperatureChanged;
                stats.OnDeath -= OnDeath;
                stats.OnRevived -= OnRevived;
            }
            if (interactor != null)
            {
                interactor.OnTargetChanged -= OnTargetChanged;
            }
        }

        private void Update()
        {
            // Ocultar avisos caducados.
            if (notificationText != null && notificationText.text.Length > 0 && Time.unscaledTime >= notificationHideTime)
            {
                notificationText.text = string.Empty;
            }

            // El texto del objetivo puede cambiar sin cambiar de objetivo (p. ej. usos restantes).
            if (Time.unscaledTime >= nextPromptRefresh)
            {
                nextPromptRefresh = Time.unscaledTime + 0.2f;
                RefreshPrompt();
            }
        }

        /// <summary>Fuerza el repintado de todas las barras con los valores actuales.</summary>
        private void RefreshAll()
        {
            OnHealthChanged(stats.Health.Current, stats.Health.Max);
            OnStaminaChanged(stats.Stamina.Current, stats.Stamina.Max);
            OnFoodChanged(stats.Food.Current, stats.Food.Max);
            OnWaterChanged(stats.Water.Current, stats.Water.Max);
            OnTemperatureChanged(stats.BodyTemperature, stats.AmbientTemperature);
        }

        // ───────────── Barras ─────────────

        private static void SetBar(StatBarUI bar, float current, float max, string label)
        {
            if (bar == null)
            {
                return;
            }
            bar.SetValue(max > 0f ? current / max : 0f, $"{label} {Mathf.CeilToInt(current)}/{Mathf.RoundToInt(max)}");
        }

        private void OnHealthChanged(float current, float max) => SetBar(healthBar, current, max, "Salud");
        private void OnStaminaChanged(float current, float max) => SetBar(staminaBar, current, max, "Estamina");
        private void OnFoodChanged(float current, float max) => SetBar(foodBar, current, max, "Comida");
        private void OnWaterChanged(float current, float max) => SetBar(waterBar, current, max, "Agua");

        private void OnTemperatureChanged(float body, float ambient)
        {
            if (temperatureBar == null)
            {
                return;
            }
            float normalized = Mathf.InverseLerp(temperatureBarRange.x, temperatureBarRange.y, body);

            // Azul (frío) → verde (normal) → rojo (calor).
            float deviation = body - SurvivalStats.NormalBodyTemperature;
            Color color = deviation < 0f
                ? Color.Lerp(new Color(0.35f, 0.85f, 0.4f), new Color(0.3f, 0.55f, 1f), Mathf.InverseLerp(0f, -3f, deviation))
                : Color.Lerp(new Color(0.35f, 0.85f, 0.4f), new Color(1f, 0.45f, 0.1f), Mathf.InverseLerp(0f, 3f, deviation));

            bool critical = stats != null &&
                (stats.CurrentTemperatureState == TemperatureState.Hipotermia ||
                 stats.CurrentTemperatureState == TemperatureState.Hipertermia);

            temperatureBar.SetValue(normalized, $"Temp {body:0.0}°C  (amb {ambient:0}°C)", color, critical);
        }

        // ───────────── Interacción ─────────────

        private void OnTargetChanged(IInteractable target)
        {
            RefreshPrompt();
        }

        private void RefreshPrompt()
        {
            IInteractable target = interactor != null ? interactor.CurrentTarget : null;
            string prompt = target != null ? target.GetPrompt(interactor) : string.Empty;

            if (interactionPromptText != null && prompt != lastPrompt)
            {
                interactionPromptText.text = prompt;
            }
            lastPrompt = prompt;

            if (input != null && input.InteractButton != null)
            {
                input.InteractButton.SetHighlighted(target != null && target.CanInteract(interactor));
            }
        }

        // ───────────── Avisos ─────────────

        private void ShowNotification(string message)
        {
            if (notificationText == null)
            {
                return;
            }
            notificationText.text = message;
            notificationHideTime = Time.unscaledTime + notificationDuration;
        }

        // ───────────── Muerte ─────────────

        private void OnDeath()
        {
            if (deathPanel != null)
            {
                deathPanel.SetActive(true);
            }
        }

        private void OnRevived()
        {
            if (deathPanel != null)
            {
                deathPanel.SetActive(false);
            }
            RefreshAll();
        }

        private void OnRespawnClicked()
        {
            if (playerController != null)
            {
                playerController.Respawn();
            }
            else if (stats != null)
            {
                stats.Revive();
            }
        }
    }
}
