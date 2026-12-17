using UnityEngine;
using UnityEngine.EventSystems;

namespace DinoIsla.Controls
{
    /// <summary>
    /// Zona táctil invisible (normalmente la mitad derecha de la pantalla) que
    /// acumula el arrastre del dedo para girar la cámara.
    /// Requiere un componente Image (puede tener alfa 0) con "Raycast Target" activo.
    /// Los botones colocados ENCIMA (después en la jerarquía) siguen recibiendo sus toques.
    /// </summary>
    public class TouchLookArea : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        private const int NoPointer = int.MinValue;

        [Tooltip("Resolución vertical de referencia: el arrastre se normaliza a esta altura para que la sensibilidad sea igual en todos los móviles.")]
        [SerializeField] private float referenceScreenHeight = 1080f;

        private int activePointerId = NoPointer;
        private Vector2 accumulatedDelta;

        /// <summary>True mientras un dedo está arrastrando sobre la zona.</summary>
        public bool IsTouching => activePointerId != NoPointer;

        /// <summary>
        /// Devuelve el arrastre acumulado desde la última llamada (en píxeles normalizados a 1080p)
        /// y lo reinicia. Se debe llamar una vez por frame (lo hace MobileInputProvider).
        /// </summary>
        public Vector2 ConsumeDelta()
        {
            Vector2 delta = accumulatedDelta;
            accumulatedDelta = Vector2.zero;
            return delta;
        }

        public void OnPointerDown(PointerEventData eventData)
        {
            if (activePointerId != NoPointer)
            {
                return; // Solo un dedo controla la cámara.
            }
            activePointerId = eventData.pointerId;
        }

        public void OnDrag(PointerEventData eventData)
        {
            if (eventData.pointerId != activePointerId)
            {
                return;
            }
            float normalization = referenceScreenHeight / Mathf.Max(1, Screen.height);
            accumulatedDelta += eventData.delta * normalization;
        }

        public void OnPointerUp(PointerEventData eventData)
        {
            if (eventData.pointerId != activePointerId)
            {
                return;
            }
            activePointerId = NoPointer;
        }

        private void OnDisable()
        {
            activePointerId = NoPointer;
            accumulatedDelta = Vector2.zero;
        }
    }
}
