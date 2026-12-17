using UnityEngine;
using UnityEngine.EventSystems;

namespace DinoIsla.Controls
{
    /// <summary>
    /// Joystick virtual táctil (flotante o fijo) basado en el EventSystem de uGUI.
    /// Funciona igual con el Input System nuevo o con el Input Manager clásico,
    /// y soporta multitáctil (cada dedo tiene su pointerId).
    ///
    /// Jerarquía esperada:
    ///   JoystickZone (Image transparente + este script)  ← zona donde se puede tocar
    ///     └─ Background (Image círculo)
    ///          └─ Handle (Image círculo pequeño, anclado al centro)
    /// </summary>
    public class VirtualJoystick : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        private const int NoPointer = int.MinValue;

        [SerializeField] private RectTransform background;
        [SerializeField] private RectTransform handle;

        [Tooltip("Si está activo, el joystick aparece donde el jugador pone el dedo dentro de la zona.")]
        [SerializeField] private bool floating = true;
        [Tooltip("Cuánto puede alejarse el mando del centro (1 = borde del fondo).")]
        [SerializeField, Range(0.3f, 1.5f)] private float handleRange = 0.8f;
        [Tooltip("Zona muerta para evitar movimientos involuntarios.")]
        [SerializeField, Range(0f, 0.5f)] private float deadZone = 0.12f;
        [Tooltip("Opacidad del joystick cuando no se está usando.")]
        [SerializeField, Range(0f, 1f)] private float idleAlpha = 0.45f;

        private Canvas canvas;
        private CanvasGroup backgroundGroup;
        private Vector2 defaultBackgroundAnchoredPosition;
        private int activePointerId = NoPointer;
        private Camera eventCamera;

        /// <summary>Dirección actual (-1..1 en cada eje, magnitud máx. 1).</summary>
        public Vector2 Direction { get; private set; }

        /// <summary>True mientras un dedo controla el joystick.</summary>
        public bool IsActive => activePointerId != NoPointer;

        /// <summary>Configuración desde código (usado por el constructor de escena del Editor).</summary>
        public void Configure(RectTransform backgroundRect, RectTransform handleRect, bool isFloating)
        {
            background = backgroundRect;
            handle = handleRect;
            floating = isFloating;
        }

        private void Awake()
        {
            canvas = GetComponentInParent<Canvas>();
            if (background == null || handle == null)
            {
                Debug.LogError("[VirtualJoystick] Asigna 'background' y 'handle' en el Inspector.", this);
                enabled = false;
                return;
            }

            backgroundGroup = background.GetComponent<CanvasGroup>();
            if (backgroundGroup == null)
            {
                backgroundGroup = background.gameObject.AddComponent<CanvasGroup>();
            }
            // El fondo y el mando no deben bloquear los toques: los recibe la zona.
            backgroundGroup.blocksRaycasts = false;
            backgroundGroup.alpha = idleAlpha;

            // Posición de reposo (en coordenadas locales del Canvas, independiente de la resolución).
            defaultBackgroundAnchoredPosition = background.anchoredPosition;
        }

        public void OnPointerDown(PointerEventData eventData)
        {
            if (activePointerId != NoPointer)
            {
                return; // Ya hay otro dedo usando el joystick.
            }

            activePointerId = eventData.pointerId;
            eventCamera = eventData.pressEventCamera;

            if (floating)
            {
                // Coloca el joystick bajo el dedo (funciona en Canvas Overlay y Camera).
                RectTransform zone = (RectTransform)transform;
                if (RectTransformUtility.ScreenPointToWorldPointInRectangle(zone, eventData.position, eventCamera, out Vector3 worldPoint))
                {
                    background.position = worldPoint;
                }
            }

            backgroundGroup.alpha = 1f;
            OnDrag(eventData);
        }

        public void OnDrag(PointerEventData eventData)
        {
            if (eventData.pointerId != activePointerId)
            {
                return;
            }

            float scale = canvas != null ? canvas.scaleFactor : 1f;
            float radiusCanvasUnits = background.rect.width * 0.5f;
            float radiusPixels = Mathf.Max(1f, radiusCanvasUnits * scale);

            Vector2 centerScreen = RectTransformUtility.WorldToScreenPoint(eventCamera, background.position);
            Vector2 offset = (eventData.position - centerScreen) / radiusPixels;
            Vector2 clamped = Vector2.ClampMagnitude(offset, 1f);

            // Zona muerta reescalada: la entrada útil sigue yendo de 0 a 1.
            float magnitude = clamped.magnitude;
            if (magnitude < deadZone)
            {
                Direction = Vector2.zero;
            }
            else
            {
                float remapped = Mathf.InverseLerp(deadZone, 1f, magnitude);
                Direction = clamped.normalized * remapped;
            }

            handle.anchoredPosition = clamped * radiusCanvasUnits * handleRange;
        }

        public void OnPointerUp(PointerEventData eventData)
        {
            if (eventData.pointerId != activePointerId)
            {
                return;
            }
            ResetJoystick();
        }

        private void OnDisable()
        {
            if (background != null && handle != null)
            {
                ResetJoystick();
            }
        }

        private void ResetJoystick()
        {
            activePointerId = NoPointer;
            Direction = Vector2.zero;
            handle.anchoredPosition = Vector2.zero;
            if (floating)
            {
                background.anchoredPosition = defaultBackgroundAnchoredPosition;
            }
            if (backgroundGroup != null)
            {
                backgroundGroup.alpha = idleAlpha;
            }
        }
    }
}
