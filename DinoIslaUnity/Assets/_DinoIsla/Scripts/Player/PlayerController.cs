using DinoIsla.Controls;
using DinoIsla.Survival;
using UnityEngine;

namespace DinoIsla.Player
{
    /// <summary>
    /// Controlador de movimiento del jugador con CharacterController (más barato y estable en móvil
    /// que un Rigidbody). Incluye: movimiento relativo a la cámara, correr con gasto de estamina,
    /// salto con "coyote time" y búfer, agacharse con comprobación de techo, gravedad,
    /// daño por caída y reaparición.
    ///
    /// El pivote del GameObject debe estar en los PIES del personaje.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class PlayerController : MonoBehaviour
    {
        [Header("Referencias (opcionales: se autodetectan)")]
        [SerializeField] private MobileInputProvider input;
        [SerializeField] private SurvivalStats stats;
        [SerializeField] private PlayerCameraController cameraController;
        [Tooltip("Animator opcional. Parámetros usados si existen: Speed (float), Grounded (bool), Crouch (bool), Jump (trigger).")]
        [SerializeField] private Animator animator;
        [Tooltip("Punto de reaparición. Si está vacío se usa la posición inicial.")]
        [SerializeField] private Transform spawnPoint;

        [Header("Velocidades (m/s)")]
        [SerializeField] private float walkSpeed = 3.5f;
        [SerializeField] private float sprintSpeed = 7f;
        [SerializeField] private float crouchSpeed = 1.8f;
        [Tooltip("Aceleración y frenado en suelo.")]
        [SerializeField] private float groundAcceleration = 14f;
        [Tooltip("Control en el aire (menor = menos control).")]
        [SerializeField] private float airAcceleration = 4f;
        [Tooltip("Velocidad de giro del personaje en tercera persona (grados/seg).")]
        [SerializeField] private float rotationSpeed = 720f;

        [Header("Salto y gravedad")]
        [SerializeField] private float jumpHeight = 1.2f;
        [SerializeField] private float gravity = -22f;
        [Tooltip("Margen para saltar justo después de caer de un borde.")]
        [SerializeField] private float coyoteTime = 0.12f;
        [Tooltip("Margen para recordar el botón de salto pulsado justo antes de tocar el suelo.")]
        [SerializeField] private float jumpBufferTime = 0.15f;

        [Header("Agacharse")]
        [SerializeField] private float standingHeight = 1.8f;
        [SerializeField] private float crouchHeight = 1.1f;
        [SerializeField] private float crouchTransitionSpeed = 8f;

        [Header("Estamina")]
        [SerializeField] private float sprintStaminaPerSecond = 12f;
        [SerializeField] private float jumpStaminaCost = 8f;
        [Tooltip("Tras agotarse, no se puede volver a correr hasta superar este valor.")]
        [SerializeField] private float staminaToResumeSprint = 20f;

        [Header("Daño por caída")]
        [Tooltip("Velocidad de caída (m/s) a partir de la cual se recibe daño.")]
        [SerializeField] private float fallDamageMinSpeed = 13f;
        [SerializeField] private float fallDamagePerMeterPerSecond = 6f;

        private CharacterController controller;
        private Vector3 horizontalVelocity;
        private float verticalVelocity;
        private float lastGroundedTime = -999f;
        private float lastJumpPressedTime = -999f;
        private bool isCrouching;
        private bool isExhausted;
        private bool movementEnabled = true;
        private float currentHeight;
        private Vector3 initialPosition;
        private readonly Collider[] overlapBuffer = new Collider[8];
        private Quaternion initialRotation;

        // IDs de parámetros del Animator (se cachean para no usar strings cada frame).
        private static readonly int SpeedHash = Animator.StringToHash("Speed");
        private static readonly int GroundedHash = Animator.StringToHash("Grounded");
        private static readonly int CrouchHash = Animator.StringToHash("Crouch");
        private static readonly int JumpHash = Animator.StringToHash("Jump");
        private bool animHasSpeed, animHasGrounded, animHasCrouch, animHasJump;

        // ───────────── Propiedades públicas ─────────────
        public bool IsGrounded { get; private set; }
        public bool IsSprinting { get; private set; }
        public bool IsCrouching => isCrouching;
        public Vector3 Velocity => horizontalVelocity + Vector3.up * verticalVelocity;
        public float HorizontalSpeed => horizontalVelocity.magnitude;
        public float SprintSpeed => sprintSpeed;

        /// <summary>Altura de los ojos sobre los pies (la cámara la usa para seguir al jugador).</summary>
        public float EyeHeight => (currentHeight > 0f ? currentHeight : standingHeight) - 0.12f;

        public MobileInputProvider InputProvider => input;
        public SurvivalStats Stats => stats;

        private void Awake()
        {
            controller = GetComponent<CharacterController>();
            if (input == null) input = FindFirstObjectByType<MobileInputProvider>();
            if (stats == null) stats = GetComponent<SurvivalStats>();
            if (cameraController == null) cameraController = FindFirstObjectByType<PlayerCameraController>();
            if (animator == null) animator = GetComponentInChildren<Animator>();

            if (input == null)
            {
                Debug.LogError("[PlayerController] No hay MobileInputProvider en la escena.", this);
            }

            currentHeight = standingHeight;
            ApplyControllerHeight(currentHeight);

            initialPosition = transform.position;
            initialRotation = transform.rotation;

            CacheAnimatorParameters();
        }

        private void OnEnable()
        {
            if (stats != null)
            {
                stats.OnDeath += HandleDeath;
            }
        }

        private void OnDisable()
        {
            if (stats != null)
            {
                stats.OnDeath -= HandleDeath;
            }
        }

        private void Update()
        {
            if (input == null)
            {
                return;
            }

            float dt = Time.deltaTime;
            UpdateGroundedState();

            if (movementEnabled)
            {
                HandleCrouch(dt);
                HandleHorizontalMovement(dt);
                HandleJump();
            }
            else
            {
                horizontalVelocity = Vector3.MoveTowards(horizontalVelocity, Vector3.zero, groundAcceleration * dt);
                IsSprinting = false;
            }

            ApplyGravity(dt);

            Vector3 motion = (horizontalVelocity + Vector3.up * verticalVelocity) * dt;
            controller.Move(motion);

            UpdateRotation(dt);
            UpdateAnimator();
        }

        // ───────────── Suelo y caída ─────────────

        private void UpdateGroundedState()
        {
            bool wasGrounded = IsGrounded;
            IsGrounded = controller.isGrounded;

            if (IsGrounded)
            {
                lastGroundedTime = Time.time;

                // Daño por caída al aterrizar.
                if (!wasGrounded && stats != null)
                {
                    float impactSpeed = -verticalVelocity;
                    if (impactSpeed > fallDamageMinSpeed)
                    {
                        float damage = (impactSpeed - fallDamageMinSpeed) * fallDamagePerMeterPerSecond;
                        stats.TakeDamage(damage, DamageType.Caida);
                    }
                }
            }
        }

        private void ApplyGravity(float dt)
        {
            if (IsGrounded && verticalVelocity < 0f)
            {
                // Pequeña fuerza hacia abajo para que el CharacterController detecte el suelo en rampas.
                verticalVelocity = -2f;
            }
            else
            {
                verticalVelocity += gravity * dt;
            }

            // Si chocamos con un techo al subir, cortamos el impulso.
            if ((controller.collisionFlags & CollisionFlags.Above) != 0 && verticalVelocity > 0f)
            {
                verticalVelocity = 0f;
            }
        }

        // ───────────── Movimiento ─────────────

        private void HandleHorizontalMovement(float dt)
        {
            Vector2 moveInput = input.Move;
            Vector3 desiredDirection = GetCameraRelativeDirection(moveInput);
            float inputMagnitude = Mathf.Clamp01(moveInput.magnitude);

            // ¿Puede correr? Necesita moverse hacia delante, no estar agachado y tener estamina.
            bool wantsSprint = input.SprintHeld && inputMagnitude > 0.5f && !isCrouching;
            if (stats != null)
            {
                if (stats.Stamina.IsEmpty)
                {
                    isExhausted = true;
                    input.CancelSprintToggle();
                }
                else if (isExhausted && stats.Stamina.Current >= staminaToResumeSprint)
                {
                    isExhausted = false;
                }
            }
            IsSprinting = wantsSprint && !isExhausted && IsGrounded;

            float targetSpeed = isCrouching ? crouchSpeed : (IsSprinting ? sprintSpeed : walkSpeed);
            if (stats != null)
            {
                targetSpeed *= stats.MovementSpeedMultiplier;
                stats.SetSprinting(IsSprinting);
                if (IsSprinting)
                {
                    stats.DrainStamina(sprintStaminaPerSecond * dt);
                }
            }

            Vector3 targetVelocity = desiredDirection * (targetSpeed * inputMagnitude);
            float acceleration = IsGrounded ? groundAcceleration : airAcceleration;
            horizontalVelocity = Vector3.MoveTowards(horizontalVelocity, targetVelocity, acceleration * GetAccelerationScale(targetSpeed) * dt);
        }

        /// <summary>Escala la aceleración con la velocidad para que correr no se sienta "pesado".</summary>
        private float GetAccelerationScale(float targetSpeed)
        {
            return Mathf.Max(1f, targetSpeed / walkSpeed);
        }

        /// <summary>Convierte la entrada 2D en una dirección 3D relativa a hacia dónde mira la cámara.</summary>
        private Vector3 GetCameraRelativeDirection(Vector2 moveInput)
        {
            if (moveInput.sqrMagnitude < 0.0001f)
            {
                return Vector3.zero;
            }

            Transform reference = cameraController != null ? cameraController.transform : transform;
            Vector3 forward = Vector3.ProjectOnPlane(reference.forward, Vector3.up);
            if (forward.sqrMagnitude < 0.0001f)
            {
                // La cámara mira totalmente hacia arriba/abajo: usamos su eje "up" como referencia.
                forward = Vector3.ProjectOnPlane(reference.up, Vector3.up);
            }
            forward.Normalize();
            Vector3 right = Vector3.Cross(Vector3.up, forward);

            Vector3 direction = forward * moveInput.y + right * moveInput.x;
            return direction.sqrMagnitude > 1f ? direction.normalized : direction;
        }

        private void UpdateRotation(float dt)
        {
            if (cameraController != null && cameraController.IsFirstPerson)
            {
                // Primera persona: el cuerpo siempre mira donde mira la cámara.
                transform.rotation = Quaternion.Euler(0f, cameraController.Yaw, 0f);
                return;
            }

            // Tercera persona: el personaje gira hacia la dirección en la que se mueve.
            Vector3 flatVelocity = new Vector3(horizontalVelocity.x, 0f, horizontalVelocity.z);
            if (flatVelocity.sqrMagnitude > 0.04f)
            {
                Quaternion targetRotation = Quaternion.LookRotation(flatVelocity.normalized, Vector3.up);
                transform.rotation = Quaternion.RotateTowards(transform.rotation, targetRotation, rotationSpeed * dt);
            }
        }

        // ───────────── Salto ─────────────

        private void HandleJump()
        {
            if (input.ConsumeJump())
            {
                lastJumpPressedTime = Time.time;
            }

            bool jumpBuffered = Time.time - lastJumpPressedTime <= jumpBufferTime;
            bool canUseCoyote = Time.time - lastGroundedTime <= coyoteTime;

            if (!jumpBuffered || !canUseCoyote || verticalVelocity > 0.1f)
            {
                return;
            }

            // Si está agachado, el primer toque de salto lo pone de pie.
            if (isCrouching)
            {
                lastJumpPressedTime = -999f;
                TryStandUp();
                return;
            }

            if (stats != null && !stats.TryUseStamina(jumpStaminaCost))
            {
                lastJumpPressedTime = -999f;
                GameEvents.Notify("Sin estamina");
                return;
            }

            // v = √(2·g·h)
            verticalVelocity = Mathf.Sqrt(jumpHeight * -2f * gravity);
            lastJumpPressedTime = -999f;
            lastGroundedTime = -999f;
            IsGrounded = false;

            if (animator != null && animHasJump)
            {
                animator.SetTrigger(JumpHash);
            }
        }

        // ───────────── Agacharse ─────────────

        private void HandleCrouch(float dt)
        {
            if (input.ConsumeCrouch())
            {
                if (isCrouching)
                {
                    TryStandUp();
                }
                else
                {
                    isCrouching = true;
                }
            }

            float targetHeight = isCrouching ? crouchHeight : standingHeight;
            if (!Mathf.Approximately(currentHeight, targetHeight))
            {
                currentHeight = Mathf.MoveTowards(currentHeight, targetHeight, crouchTransitionSpeed * dt);
                ApplyControllerHeight(currentHeight);
            }
        }

        /// <summary>Se levanta solo si no hay un techo encima.</summary>
        private void TryStandUp()
        {
            float radius = controller.radius * 0.95f;
            Vector3 bottom = transform.position + Vector3.up * (radius + controller.skinWidth + 0.05f);
            Vector3 top = transform.position + Vector3.up * (standingHeight - radius);
            int count = Physics.OverlapCapsuleNonAlloc(bottom, top, radius, overlapBuffer, ~0, QueryTriggerInteraction.Ignore);
            for (int i = 0; i < count; i++)
            {
                Collider other = overlapBuffer[i];
                // Ignoramos nuestro propio collider y los de nuestros hijos.
                if (other == controller || other.transform.IsChildOf(transform))
                {
                    continue;
                }
                GameEvents.Notify("No hay espacio para levantarse");
                return;
            }
            isCrouching = false;
        }

        private void ApplyControllerHeight(float height)
        {
            controller.height = height;
            controller.center = new Vector3(0f, height * 0.5f, 0f);
        }

        // ───────────── Animación ─────────────

        private void CacheAnimatorParameters()
        {
            if (animator == null)
            {
                return;
            }
            foreach (AnimatorControllerParameter parameter in animator.parameters)
            {
                if (parameter.nameHash == SpeedHash) animHasSpeed = true;
                else if (parameter.nameHash == GroundedHash) animHasGrounded = true;
                else if (parameter.nameHash == CrouchHash) animHasCrouch = true;
                else if (parameter.nameHash == JumpHash) animHasJump = true;
            }
        }

        private void UpdateAnimator()
        {
            if (animator == null)
            {
                return;
            }
            if (animHasSpeed) animator.SetFloat(SpeedHash, HorizontalSpeed, 0.1f, Time.deltaTime);
            if (animHasGrounded) animator.SetBool(GroundedHash, IsGrounded);
            if (animHasCrouch) animator.SetBool(CrouchHash, isCrouching);
        }

        // ───────────── Muerte y reaparición ─────────────

        /// <summary>Activa o desactiva el control del jugador (menús, cinemáticas, muerte).</summary>
        public void SetMovementEnabled(bool enabledValue)
        {
            movementEnabled = enabledValue;
            if (!enabledValue && input != null)
            {
                input.ClearQueuedActions();
                input.CancelSprintToggle();
            }
        }

        private void HandleDeath()
        {
            SetMovementEnabled(false);
            if (stats != null)
            {
                stats.SetSprinting(false);
            }
        }

        /// <summary>Reaparece en el punto de spawn con las estadísticas restauradas.</summary>
        public void Respawn()
        {
            Vector3 position = spawnPoint != null ? spawnPoint.position : initialPosition;
            Quaternion rotation = spawnPoint != null ? spawnPoint.rotation : initialRotation;

            // El CharacterController sobrescribe la posición si está activo: lo desactivamos un instante.
            controller.enabled = false;
            transform.SetPositionAndRotation(position, rotation);
            controller.enabled = true;

            horizontalVelocity = Vector3.zero;
            verticalVelocity = 0f;
            isCrouching = false;
            isExhausted = false;
            currentHeight = standingHeight;
            ApplyControllerHeight(currentHeight);

            if (stats != null)
            {
                stats.Revive();
            }
            if (cameraController != null)
            {
                cameraController.SnapBehindPlayer();
            }
            SetMovementEnabled(true);
        }

        /// <summary>Asigna el punto de reaparición (cama, saco de dormir… en fases futuras).</summary>
        public void SetSpawnPoint(Transform newSpawnPoint)
        {
            spawnPoint = newSpawnPoint;
        }
    }
}
