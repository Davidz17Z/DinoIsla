using DinoIsla.Controls;
using UnityEngine;
using UnityEngine.Rendering;

namespace DinoIsla.Player
{
    /// <summary>
    /// Cámara en tercera persona (por encima del hombro) y primera persona, intercambiables.
    /// - Giro arrastrando el dedo en la zona derecha de la pantalla (TouchLookArea).
    /// - Colisión con el entorno (SphereCast) para que la cámara no atraviese paredes ni rocas.
    /// - En primera persona el cuerpo se oculta pero SIGUE proyectando sombra.
    /// - Ligero aumento de FOV al correr.
    /// Colócalo en la Main Camera (NO como hija del jugador).
    /// </summary>
    [RequireComponent(typeof(Camera))]
    public class PlayerCameraController : MonoBehaviour
    {
        [Header("Referencias (opcionales: se autodetectan)")]
        [SerializeField] private PlayerController player;
        [SerializeField] private MobileInputProvider input;

        [Header("Sensibilidad (grados por píxel a 1080p)")]
        [SerializeField] private float horizontalSensitivity = 0.15f;
        [SerializeField] private float verticalSensitivity = 0.12f;
        [SerializeField] private bool invertY = false;

        [Header("Tercera persona")]
        [SerializeField] private float distance = 3.6f;
        [SerializeField] private float minDistance = 0.6f;
        [Tooltip("Desplazamiento del pivote: X = hombro derecho, Y = altura extra.")]
        [SerializeField] private Vector2 shoulderOffset = new Vector2(0.45f, 0.15f);
        [SerializeField] private Vector2 thirdPersonPitchLimits = new Vector2(-35f, 70f);
        [SerializeField] private float collisionRadius = 0.25f;
        [Tooltip("Capas con las que choca la cámara. Por defecto todo excepto 'Ignore Raycast'.")]
        [SerializeField] private LayerMask collisionMask = ~(1 << 2);
        [Tooltip("Velocidad al acercarse por una colisión (rápida para no atravesar nada).")]
        [SerializeField] private float zoomInSpeed = 30f;
        [Tooltip("Velocidad al volver a la distancia normal (lenta para que sea suave).")]
        [SerializeField] private float zoomOutSpeed = 4f;

        [Header("Primera persona")]
        [SerializeField] private bool startInFirstPerson = false;
        [SerializeField] private Vector2 firstPersonPitchLimits = new Vector2(-80f, 80f);
        [Tooltip("Adelanta un poco la cámara para no ver el interior de la cabeza.")]
        [SerializeField] private float firstPersonForwardOffset = 0.12f;
        [SerializeField] private bool hideBodyInFirstPerson = true;

        [Header("Campo de visión")]
        [SerializeField] private float baseFieldOfView = 60f;
        [SerializeField] private float sprintFieldOfView = 68f;
        [SerializeField] private float fieldOfViewLerpSpeed = 6f;

        private Camera cam;
        private float yaw;
        private float pitch = 10f;
        private float currentDistance;
        private float smoothedEyeHeight;
        private Renderer[] bodyRenderers;
        private ShadowCastingMode[] originalShadowModes;
        private readonly RaycastHit[] hitBuffer = new RaycastHit[12];

        public bool IsFirstPerson { get; private set; }

        /// <summary>Giro horizontal de la cámara en grados (lo usa el jugador en primera persona).</summary>
        public float Yaw => yaw;
        public float Pitch => pitch;
        public Camera Camera => cam;

        private void Awake()
        {
            cam = GetComponent<Camera>();
            if (player == null) player = FindFirstObjectByType<PlayerController>();
            if (input == null) input = FindFirstObjectByType<MobileInputProvider>();

            if (player == null)
            {
                Debug.LogError("[PlayerCameraController] No se encontró un PlayerController en la escena.", this);
                enabled = false;
                return;
            }

            // Guardamos los renderers del cuerpo para ocultarlos en primera persona.
            bodyRenderers = player.GetComponentsInChildren<Renderer>(true);
            originalShadowModes = new ShadowCastingMode[bodyRenderers.Length];
            for (int i = 0; i < bodyRenderers.Length; i++)
            {
                originalShadowModes[i] = bodyRenderers[i].shadowCastingMode;
            }

            cam.fieldOfView = baseFieldOfView;
            currentDistance = distance;
            smoothedEyeHeight = player.EyeHeight;
            SnapBehindPlayer();
            SetFirstPerson(startInFirstPerson);
        }

        private void LateUpdate()
        {
            float dt = Time.deltaTime;

            if (input != null)
            {
                if (input.ConsumeCameraToggle())
                {
                    SetFirstPerson(!IsFirstPerson);
                }

                Vector2 look = input.ConsumeLookDelta();
                yaw += look.x * horizontalSensitivity;
                pitch += look.y * verticalSensitivity * (invertY ? 1f : -1f);
            }

            Vector2 limits = IsFirstPerson ? firstPersonPitchLimits : thirdPersonPitchLimits;
            pitch = Mathf.Clamp(pitch, limits.x, limits.y);
            yaw = Mathf.Repeat(yaw, 360f);

            // Suavizado de la altura de los ojos (transición al agacharse).
            float heightLerp = 1f - Mathf.Exp(-12f * dt);
            smoothedEyeHeight = Mathf.Lerp(smoothedEyeHeight, player.EyeHeight, heightLerp);

            Vector3 eyePosition = player.transform.position + Vector3.up * smoothedEyeHeight;
            Quaternion rotation = Quaternion.Euler(pitch, yaw, 0f);

            if (IsFirstPerson)
            {
                Vector3 flatForward = Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
                transform.SetPositionAndRotation(eyePosition + flatForward * firstPersonForwardOffset, rotation);
            }
            else
            {
                UpdateThirdPerson(eyePosition, rotation, dt);
            }

            UpdateFieldOfView(dt);
        }

        private void UpdateThirdPerson(Vector3 eyePosition, Quaternion rotation, float dt)
        {
            // 1) Pivote sobre el hombro (comprobando que el hombro no quede dentro de una pared).
            Quaternion yawRotation = Quaternion.Euler(0f, yaw, 0f);
            Vector3 shoulderDirection = yawRotation * new Vector3(shoulderOffset.x, shoulderOffset.y, 0f);
            float shoulderLength = shoulderDirection.magnitude;
            Vector3 pivot = eyePosition;
            if (shoulderLength > 0.001f)
            {
                float allowed = CastDistance(eyePosition, shoulderDirection / shoulderLength, shoulderLength);
                pivot = eyePosition + shoulderDirection / shoulderLength * allowed;
            }

            // 2) Distancia hacia atrás limitada por colisiones.
            Vector3 backDirection = rotation * Vector3.back;
            float targetDistance = Mathf.Max(minDistance, CastDistance(pivot, backDirection, distance));

            float speed = targetDistance < currentDistance ? zoomInSpeed : zoomOutSpeed;
            currentDistance = Mathf.MoveTowards(currentDistance, targetDistance, speed * dt);
            // Nunca dejamos la cámara detrás de un obstáculo, aunque el suavizado vaya lento.
            currentDistance = Mathf.Min(currentDistance, Mathf.Max(targetDistance, minDistance));

            transform.SetPositionAndRotation(pivot + backDirection * currentDistance, rotation);
        }

        /// <summary>
        /// Lanza una esfera y devuelve la distancia libre hasta el primer obstáculo
        /// que NO pertenezca al jugador (funciona aunque el jugador esté en la capa Default).
        /// </summary>
        private float CastDistance(Vector3 origin, Vector3 direction, float maxDistance)
        {
            int hits = Physics.SphereCastNonAlloc(origin, collisionRadius, direction, hitBuffer, maxDistance,
                collisionMask, QueryTriggerInteraction.Ignore);

            float closest = maxDistance;
            Transform playerTransform = player.transform;
            for (int i = 0; i < hits; i++)
            {
                RaycastHit hit = hitBuffer[i];
                if (hit.collider.transform.IsChildOf(playerTransform))
                {
                    continue;
                }
                // distance == 0 significa que la esfera ya empezaba dentro del obstáculo.
                float hitDistance = Mathf.Max(0f, hit.distance - 0.05f);
                if (hitDistance < closest)
                {
                    closest = hitDistance;
                }
            }
            return closest;
        }

        private void UpdateFieldOfView(float dt)
        {
            float target = player.IsSprinting ? sprintFieldOfView : baseFieldOfView;
            cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, target, 1f - Mathf.Exp(-fieldOfViewLerpSpeed * dt));
        }

        /// <summary>Cambia entre primera y tercera persona.</summary>
        public void SetFirstPerson(bool firstPerson)
        {
            IsFirstPerson = firstPerson;

            if (bodyRenderers != null)
            {
                for (int i = 0; i < bodyRenderers.Length; i++)
                {
                    if (bodyRenderers[i] == null) continue;
                    bodyRenderers[i].shadowCastingMode = (firstPerson && hideBodyInFirstPerson)
                        ? ShadowCastingMode.ShadowsOnly
                        : originalShadowModes[i];
                }
            }

            if (!firstPerson)
            {
                // Al volver a tercera persona empezamos cerca para evitar atravesar paredes.
                currentDistance = minDistance;
            }
        }

        /// <summary>Coloca la cámara detrás del jugador (al reaparecer).</summary>
        public void SnapBehindPlayer()
        {
            if (player == null)
            {
                return;
            }
            yaw = player.transform.eulerAngles.y;
            pitch = 10f;
            smoothedEyeHeight = player.EyeHeight;
        }
    }
}
