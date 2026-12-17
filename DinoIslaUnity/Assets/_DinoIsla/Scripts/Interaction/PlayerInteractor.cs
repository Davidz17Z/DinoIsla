using System;
using DinoIsla.Controls;
using DinoIsla.Player;
using DinoIsla.Survival;
using UnityEngine;

namespace DinoIsla.Interaction
{
    /// <summary>
    /// Detecta lo que hay en el centro de la pantalla (punto de mira) con un SphereCast
    /// y permite interactuar con ello. El lanzamiento empieza a la altura del jugador
    /// (no en la cámara) para que en tercera persona no se detecten objetos entre la cámara
    /// y el personaje. Escanea a intervalos para ahorrar CPU en móvil.
    /// Colócalo en el GameObject raíz del jugador.
    /// </summary>
    [DefaultExecutionOrder(100)] // Después de la cámara, para usar su posición final del frame.
    public class PlayerInteractor : MonoBehaviour
    {
        [Header("Referencias (opcionales: se autodetectan)")]
        [SerializeField] private Camera viewCamera;
        [SerializeField] private MobileInputProvider input;

        [Header("Detección")]
        [Tooltip("Distancia máxima desde los ojos del jugador.")]
        [SerializeField] private float interactRange = 3.5f;
        [Tooltip("Grosor del rayo: más grande = más fácil apuntar con el dedo.")]
        [SerializeField] private float sphereRadius = 0.2f;
        [Tooltip("Segundos entre escaneos (0.1 = 10 veces por segundo).")]
        [SerializeField] private float scanInterval = 0.1f;
        [Tooltip("Capas detectables. Por defecto todo excepto 'Ignore Raycast'.")]
        [SerializeField] private LayerMask interactionMask = ~(1 << 2);

        private readonly RaycastHit[] hitBuffer = new RaycastHit[16];
        private PlayerController playerController;
        private SurvivalStats stats;
        private float nextScanTime;
        private IInteractable currentTarget;

        /// <summary>Se dispara cuando cambia el objetivo (null = nada a la vista).</summary>
        public event Action<IInteractable> OnTargetChanged;

        public IInteractable CurrentTarget => IsAlive(currentTarget) ? currentTarget : null;
        public SurvivalStats Stats => stats;
        public PlayerController PlayerController => playerController;

        /// <summary>Punto de los ojos del jugador en el mundo.</summary>
        public Vector3 EyePosition =>
            transform.position + Vector3.up * (playerController != null ? playerController.EyeHeight : 1.6f);

        private void Awake()
        {
            playerController = GetComponent<PlayerController>();
            stats = GetComponent<SurvivalStats>();
            if (input == null) input = FindFirstObjectByType<MobileInputProvider>();
            if (viewCamera == null) viewCamera = Camera.main;

            if (viewCamera == null)
            {
                Debug.LogError("[PlayerInteractor] No hay cámara con la etiqueta MainCamera.", this);
            }
        }

        private void LateUpdate()
        {
            bool dead = stats != null && stats.IsDead;

            if (Time.time >= nextScanTime)
            {
                nextScanTime = Time.time + scanInterval;
                SetTarget(dead ? null : Scan());
            }

            if (input != null && input.ConsumeInteract() && !dead)
            {
                TryInteract();
            }
        }

        /// <summary>Ejecuta la interacción con el objetivo actual (también se puede llamar desde UI).</summary>
        public void TryInteract()
        {
            IInteractable target = CurrentTarget;
            if (target == null)
            {
                return;
            }
            if (!target.CanInteract(this))
            {
                return;
            }
            target.Interact(this);
            // Forzamos un nuevo escaneo inmediato (el objeto pudo agotarse o desaparecer).
            nextScanTime = 0f;
        }

        private IInteractable Scan()
        {
            if (viewCamera == null)
            {
                return null;
            }

            Transform camTransform = viewCamera.transform;
            Vector3 forward = camTransform.forward;
            Vector3 eye = EyePosition;

            // Avanzamos el origen del rayo hasta el plano del jugador (tercera persona).
            float alongView = Mathf.Max(0f, Vector3.Dot(eye - camTransform.position, forward));
            Vector3 origin = camTransform.position + forward * alongView;

            int count = Physics.SphereCastNonAlloc(origin, sphereRadius, forward, hitBuffer, interactRange,
                interactionMask, QueryTriggerInteraction.Ignore);

            // Buscamos el impacto más cercano que no sea el propio jugador.
            float closestDistance = float.MaxValue;
            Collider closestCollider = null;
            Vector3 closestPoint = Vector3.zero;
            for (int i = 0; i < count; i++)
            {
                RaycastHit hit = hitBuffer[i];
                if (hit.collider.transform.IsChildOf(transform))
                {
                    continue;
                }
                if (hit.distance < closestDistance)
                {
                    closestDistance = hit.distance;
                    closestCollider = hit.collider;
                    // distance == 0: la esfera empezó dentro del collider; usamos el punto más cercano.
                    closestPoint = hit.distance <= 0f ? hit.collider.ClosestPoint(origin) : hit.point;
                }
            }

            if (closestCollider == null)
            {
                return null;
            }

            // El objeto más cercano tapa a los demás: no se interactúa a través de paredes.
            IInteractable interactable = closestCollider.GetComponentInParent<IInteractable>();
            if (interactable == null)
            {
                return null;
            }

            // Comprobación final de distancia real desde los ojos del jugador.
            if ((closestPoint - eye).sqrMagnitude > (interactRange + sphereRadius) * (interactRange + sphereRadius))
            {
                return null;
            }

            return interactable;
        }

        private void SetTarget(IInteractable newTarget)
        {
            if (ReferenceEquals(newTarget, currentTarget) && (newTarget == null || IsAlive(newTarget)))
            {
                return;
            }
            currentTarget = newTarget;
            OnTargetChanged?.Invoke(CurrentTarget);
        }

        /// <summary>Comprueba que el objetivo no haya sido destruido (los objetos de Unity "mueren" sin ser null en C#).</summary>
        private static bool IsAlive(IInteractable target)
        {
            if (target == null)
            {
                return false;
            }
            if (target is UnityEngine.Object unityObject)
            {
                return unityObject != null;
            }
            return true;
        }

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.cyan;
            Gizmos.DrawWireSphere(EyePosition, interactRange);
        }
    }
}
