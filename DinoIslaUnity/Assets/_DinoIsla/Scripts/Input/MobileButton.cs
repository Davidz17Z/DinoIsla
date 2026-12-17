using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace DinoIsla.Controls
{
    /// <summary>Acciones que puede disparar un botón táctil.</summary>
    public enum MobileAction
    {
        Saltar,
        Correr,
        Agacharse,
        Interactuar,
        CambiarCamara
    }

    /// <summary>
    /// Botón táctil multitáctil. A diferencia del Button de uGUI, permite saber
    /// si se mantiene pulsado y guarda la pulsación hasta que alguien la consume,
    /// así no se pierde aunque el orden de ejecución de scripts varíe.
    /// Requiere un Image con "Raycast Target" activo en el mismo GameObject.
    /// </summary>
    [RequireComponent(typeof(Image))]
    public class MobileButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler
    {
        private const int NoPointer = int.MinValue;

        [SerializeField] private MobileAction action = MobileAction.Saltar;
        [Tooltip("Modo interruptor: cada toque alterna encendido/apagado (útil para Correr o Agacharse).")]
        [SerializeField] private bool toggleMode = false;

        [Header("Feedback visual")]
        [SerializeField] private Color normalColor = new Color(1f, 1f, 1f, 0.35f);
        [SerializeField] private Color pressedColor = new Color(1f, 0.85f, 0.3f, 0.75f);
        [SerializeField] private Color highlightColor = new Color(0.4f, 1f, 0.5f, 0.6f);

        private Image image;
        private int activePointerId = NoPointer;
        private bool pressQueued;
        private bool highlighted;

        public MobileAction Action => action;

        /// <summary>True mientras el dedo está sobre el botón.</summary>
        public bool IsHeld { get; private set; }

        /// <summary>Estado del interruptor (solo en modo toggle).</summary>
        public bool IsOn { get; private set; }

        public bool IsToggle => toggleMode;

        /// <summary>Configuración desde código (usado por el constructor de escena del Editor).</summary>
        public void Configure(MobileAction buttonAction, bool isToggle)
        {
            action = buttonAction;
            toggleMode = isToggle;
        }

        private void Awake()
        {
            image = GetComponent<Image>();
            RefreshColor();
        }

        /// <summary>Devuelve true UNA sola vez por cada pulsación.</summary>
        public bool ConsumePress()
        {
            if (!pressQueued)
            {
                return false;
            }
            pressQueued = false;
            return true;
        }

        /// <summary>Fuerza el estado del interruptor (p. ej. apagar "Correr" al quedarse sin estamina).</summary>
        public void SetToggleState(bool on)
        {
            IsOn = on;
            RefreshColor();
        }

        /// <summary>Resalta el botón (p. ej. "Interactuar" cuando hay un objetivo delante).</summary>
        public void SetHighlighted(bool value)
        {
            if (highlighted == value)
            {
                return;
            }
            highlighted = value;
            RefreshColor();
        }

        public void OnPointerDown(PointerEventData eventData)
        {
            if (activePointerId != NoPointer)
            {
                return;
            }
            activePointerId = eventData.pointerId;
            IsHeld = true;
            pressQueued = true;
            if (toggleMode)
            {
                IsOn = !IsOn;
            }
            RefreshColor();
        }

        public void OnPointerUp(PointerEventData eventData)
        {
            if (eventData.pointerId != activePointerId)
            {
                return;
            }
            activePointerId = NoPointer;
            IsHeld = false;
            RefreshColor();
        }

        private void OnDisable()
        {
            activePointerId = NoPointer;
            IsHeld = false;
            pressQueued = false;
            RefreshColor();
        }

        private void RefreshColor()
        {
            if (image == null)
            {
                return;
            }
            bool active = IsHeld || (toggleMode && IsOn);
            image.color = active ? pressedColor : (highlighted ? highlightColor : normalColor);
        }
    }
}
