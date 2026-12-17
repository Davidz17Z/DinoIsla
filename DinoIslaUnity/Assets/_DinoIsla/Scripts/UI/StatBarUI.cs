using UnityEngine;
using UnityEngine.UI;

namespace DinoIsla.UI
{
    /// <summary>Qué estadística representa una barra del HUD.</summary>
    public enum StatKind { Salud, Estamina, Hambre, Sed, Temperatura }

    /// <summary>
    /// Barra de estadística: un Image en modo "Filled" + texto opcional.
    /// Cambia de color y parpadea cuando el valor es crítico.
    /// </summary>
    public class StatBarUI : MonoBehaviour
    {
        [SerializeField] private StatKind kind = StatKind.Salud;
        [Tooltip("Image con Image Type = Filled, Fill Method = Horizontal.")]
        [SerializeField] private Image fillImage;
        [SerializeField] private Text valueText;
        [SerializeField] private Color normalColor = new Color(0.3f, 0.85f, 0.35f);
        [SerializeField] private Color criticalColor = new Color(0.95f, 0.2f, 0.2f);
        [Tooltip("Por debajo de este porcentaje (0..1) la barra parpadea.")]
        [SerializeField, Range(0f, 1f)] private float criticalThreshold = 0.2f;

        private float targetFill = 1f;
        private bool critical;
        private bool useCustomColor;
        private Color customColor;

        public StatKind Kind => kind;

        /// <summary>Configuración desde código (usado por el constructor de escena del Editor).</summary>
        public void Configure(StatKind statKind, Image fill, Text text, Color color)
        {
            kind = statKind;
            fillImage = fill;
            valueText = text;
            normalColor = color;
        }

        /// <summary>Actualiza la barra con un valor normalizado (0..1) y un texto.</summary>
        public void SetValue(float normalized, string text)
        {
            targetFill = Mathf.Clamp01(normalized);
            critical = targetFill <= criticalThreshold;
            useCustomColor = false;
            if (valueText != null)
            {
                valueText.text = text;
            }
        }

        /// <summary>Igual que SetValue pero forzando un color (lo usa la barra de temperatura).</summary>
        public void SetValue(float normalized, string text, Color color, bool isCritical)
        {
            targetFill = Mathf.Clamp01(normalized);
            critical = isCritical;
            useCustomColor = true;
            customColor = color;
            if (valueText != null)
            {
                valueText.text = text;
            }
        }

        private void Update()
        {
            if (fillImage == null)
            {
                return;
            }

            // Animación suave del relleno.
            fillImage.fillAmount = Mathf.MoveTowards(fillImage.fillAmount, targetFill, Time.unscaledDeltaTime * 1.5f);

            Color baseColor = useCustomColor ? customColor : normalColor;
            if (critical)
            {
                float pulse = (Mathf.Sin(Time.unscaledTime * 8f) + 1f) * 0.5f;
                fillImage.color = Color.Lerp(baseColor, criticalColor, 0.5f + pulse * 0.5f);
            }
            else
            {
                fillImage.color = baseColor;
            }
        }
    }
}
