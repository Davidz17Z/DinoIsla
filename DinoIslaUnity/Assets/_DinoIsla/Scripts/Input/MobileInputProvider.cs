using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace DinoIsla.Controls
{
    /// <summary>
    /// Punto único de entrada para el jugador. Reúne joystick, zona de cámara y botones
    /// táctiles, y añade teclado como alternativa para probar en el Editor/PC.
    /// Los demás scripts solo leen de aquí: si mañana se añade un mando Bluetooth,
    /// solo hay que tocar este archivo.
    ///
    /// Si no se asignan referencias en el Inspector, las busca automáticamente en la escena.
    /// </summary>
    [DefaultExecutionOrder(-50)]
    public class MobileInputProvider : MonoBehaviour
    {
        [Header("Controles táctiles (opcionales: se autodetectan)")]
        [SerializeField] private VirtualJoystick moveJoystick;
        [SerializeField] private TouchLookArea lookArea;
        [SerializeField] private MobileButton jumpButton;
        [SerializeField] private MobileButton sprintButton;
        [SerializeField] private MobileButton crouchButton;
        [SerializeField] private MobileButton interactButton;
        [SerializeField] private MobileButton cameraButton;

        [Header("Teclado (Editor / PC)")]
        [Tooltip("WASD mover, Espacio saltar, Shift correr, C agacharse, E interactuar, V cámara, flechas girar cámara.")]
        [SerializeField] private bool enableKeyboardFallback = true;
        [Tooltip("Grados/segundo equivalentes al girar la cámara con las flechas.")]
        [SerializeField] private float keyboardLookSpeed = 900f;

        private bool jumpQueued;
        private bool crouchQueued;
        private bool interactQueued;
        private bool cameraQueued;
        private bool keyboardSprint;
        private Vector2 keyboardMove;
        private Vector2 keyboardLook;

        /// <summary>Movimiento deseado (x = lateral, y = adelante), magnitud 0..1.</summary>
        public Vector2 Move
        {
            get
            {
                Vector2 touch = moveJoystick != null ? moveJoystick.Direction : Vector2.zero;
                Vector2 combined = touch + keyboardMove;
                return Vector2.ClampMagnitude(combined, 1f);
            }
        }

        /// <summary>True si el jugador quiere correr (botón interruptor o Shift).</summary>
        public bool SprintHeld
        {
            get
            {
                bool touchSprint = sprintButton != null && (sprintButton.IsToggle ? sprintButton.IsOn : sprintButton.IsHeld);
                return touchSprint || keyboardSprint;
            }
        }

        /// <summary>Botón de interactuar (para que el HUD lo resalte).</summary>
        public MobileButton InteractButton => interactButton;

        private void Awake()
        {
            AutoWire();
        }

        /// <summary>Busca en la escena los controles que no se hayan asignado a mano.</summary>
        private void AutoWire()
        {
            if (moveJoystick == null)
            {
                moveJoystick = FindFirstObjectByType<VirtualJoystick>();
            }
            if (lookArea == null)
            {
                lookArea = FindFirstObjectByType<TouchLookArea>();
            }

            MobileButton[] buttons = FindObjectsByType<MobileButton>(FindObjectsInactive.Include, FindObjectsSortMode.None);
            foreach (MobileButton button in buttons)
            {
                switch (button.Action)
                {
                    case MobileAction.Saltar: if (jumpButton == null) jumpButton = button; break;
                    case MobileAction.Correr: if (sprintButton == null) sprintButton = button; break;
                    case MobileAction.Agacharse: if (crouchButton == null) crouchButton = button; break;
                    case MobileAction.Interactuar: if (interactButton == null) interactButton = button; break;
                    case MobileAction.CambiarCamara: if (cameraButton == null) cameraButton = button; break;
                }
            }

            if (moveJoystick == null || lookArea == null)
            {
                Debug.LogWarning("[MobileInputProvider] Falta el joystick o la zona de cámara táctil en la escena. Solo funcionará el teclado.");
            }
        }

        private void Update()
        {
            // Las pulsaciones táctiles se transfieren a colas internas para no perderlas.
            if (jumpButton != null && jumpButton.ConsumePress()) jumpQueued = true;
            if (crouchButton != null && crouchButton.ConsumePress()) crouchQueued = true;
            if (interactButton != null && interactButton.ConsumePress()) interactQueued = true;
            if (cameraButton != null && cameraButton.ConsumePress()) cameraQueued = true;
            if (sprintButton != null) sprintButton.ConsumePress(); // El sprint se lee por estado, no por pulsación.

            ReadKeyboard();
        }

        /// <summary>Lectura de teclado compatible con ambos sistemas de entrada de Unity.</summary>
        private void ReadKeyboard()
        {
            keyboardMove = Vector2.zero;
            keyboardLook = Vector2.zero;
            keyboardSprint = false;

            if (!enableKeyboardFallback)
            {
                return;
            }

#if ENABLE_INPUT_SYSTEM
            Keyboard kb = Keyboard.current;
            if (kb == null)
            {
                return;
            }
            keyboardMove.x = (kb.dKey.isPressed ? 1f : 0f) - (kb.aKey.isPressed ? 1f : 0f);
            keyboardMove.y = (kb.wKey.isPressed ? 1f : 0f) - (kb.sKey.isPressed ? 1f : 0f);
            keyboardLook.x = (kb.rightArrowKey.isPressed ? 1f : 0f) - (kb.leftArrowKey.isPressed ? 1f : 0f);
            keyboardLook.y = (kb.upArrowKey.isPressed ? 1f : 0f) - (kb.downArrowKey.isPressed ? 1f : 0f);
            keyboardSprint = kb.leftShiftKey.isPressed;
            if (kb.spaceKey.wasPressedThisFrame) jumpQueued = true;
            if (kb.cKey.wasPressedThisFrame) crouchQueued = true;
            if (kb.eKey.wasPressedThisFrame) interactQueued = true;
            if (kb.vKey.wasPressedThisFrame) cameraQueued = true;
#elif ENABLE_LEGACY_INPUT_MANAGER
            keyboardMove.x = (UnityEngine.Input.GetKey(KeyCode.D) ? 1f : 0f) - (UnityEngine.Input.GetKey(KeyCode.A) ? 1f : 0f);
            keyboardMove.y = (UnityEngine.Input.GetKey(KeyCode.W) ? 1f : 0f) - (UnityEngine.Input.GetKey(KeyCode.S) ? 1f : 0f);
            keyboardLook.x = (UnityEngine.Input.GetKey(KeyCode.RightArrow) ? 1f : 0f) - (UnityEngine.Input.GetKey(KeyCode.LeftArrow) ? 1f : 0f);
            keyboardLook.y = (UnityEngine.Input.GetKey(KeyCode.UpArrow) ? 1f : 0f) - (UnityEngine.Input.GetKey(KeyCode.DownArrow) ? 1f : 0f);
            keyboardSprint = UnityEngine.Input.GetKey(KeyCode.LeftShift);
            if (UnityEngine.Input.GetKeyDown(KeyCode.Space)) jumpQueued = true;
            if (UnityEngine.Input.GetKeyDown(KeyCode.C)) crouchQueued = true;
            if (UnityEngine.Input.GetKeyDown(KeyCode.E)) interactQueued = true;
            if (UnityEngine.Input.GetKeyDown(KeyCode.V)) cameraQueued = true;
#endif
        }

        /// <summary>
        /// Giro de cámara acumulado desde la última llamada (píxeles normalizados a 1080p).
        /// Llamar UNA vez por frame (lo hace PlayerCameraController).
        /// </summary>
        public Vector2 ConsumeLookDelta()
        {
            Vector2 delta = lookArea != null ? lookArea.ConsumeDelta() : Vector2.zero;
            // Las flechas se convierten a "píxeles" equivalentes para usar la misma sensibilidad.
            delta += keyboardLook * keyboardLookSpeed * Time.deltaTime;
            return delta;
        }

        public bool ConsumeJump() => ConsumeFlag(ref jumpQueued);
        public bool ConsumeCrouch() => ConsumeFlag(ref crouchQueued);
        public bool ConsumeInteract() => ConsumeFlag(ref interactQueued);
        public bool ConsumeCameraToggle() => ConsumeFlag(ref cameraQueued);

        /// <summary>Apaga el interruptor de correr (p. ej. al agotarse la estamina).</summary>
        public void CancelSprintToggle()
        {
            if (sprintButton != null && sprintButton.IsToggle)
            {
                sprintButton.SetToggleState(false);
            }
        }

        /// <summary>Vacía todas las pulsaciones pendientes (al morir, al abrir menús…).</summary>
        public void ClearQueuedActions()
        {
            jumpQueued = crouchQueued = interactQueued = cameraQueued = false;
            if (lookArea != null)
            {
                lookArea.ConsumeDelta();
            }
        }

        private static bool ConsumeFlag(ref bool flag)
        {
            if (!flag)
            {
                return false;
            }
            flag = false;
            return true;
        }
    }
}
