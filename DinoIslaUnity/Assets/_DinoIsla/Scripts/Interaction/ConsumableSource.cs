using System.Collections;
using UnityEngine;

namespace DinoIsla.Interaction
{
    /// <summary>
    /// Fuente de agua o comida con la que se interactúa directamente (lago, arbusto de bayas…).
    /// Puede tener usos limitados y reaparecer pasado un tiempo.
    /// En la Fase 2 la comida irá al inventario; por ahora se consume al instante.
    /// </summary>
    public class ConsumableSource : MonoBehaviour, IInteractable
    {
        public enum ConsumableType { Agua, Comida }

        [SerializeField] private ConsumableType type = ConsumableType.Agua;
        [SerializeField] private string displayName = "Agua dulce";
        [Tooltip("Cantidad que recupera cada uso.")]
        [SerializeField] private float amountPerUse = 25f;
        [Tooltip("Usos antes de agotarse (-1 = infinito, p. ej. un lago).")]
        [SerializeField] private int maxUses = -1;
        [Tooltip("Segundos hasta que vuelve a estar disponible tras agotarse.")]
        [SerializeField] private float respawnSeconds = 90f;
        [Tooltip("Objeto visual que se oculta al agotarse (si está vacío se ocultan los renderers propios).")]
        [SerializeField] private GameObject visualRoot = null;

        private int usesLeft;
        private bool depleted;
        private Renderer[] renderers;
        private Collider[] colliders;

        public InteractableKind Kind => type == ConsumableType.Agua ? InteractableKind.Agua : InteractableKind.Comida;

        /// <summary>Configuración desde código (usado por el constructor de escena del Editor).</summary>
        public void Configure(ConsumableType consumableType, string nameToShow, float amount, int uses, float respawn)
        {
            type = consumableType;
            displayName = nameToShow;
            amountPerUse = amount;
            maxUses = uses;
            respawnSeconds = respawn;
        }

        private void Awake()
        {
            usesLeft = maxUses;
            renderers = GetComponentsInChildren<Renderer>(true);
            colliders = GetComponentsInChildren<Collider>(true);
        }

        public string GetPrompt(PlayerInteractor interactor)
        {
            string action = type == ConsumableType.Agua ? "Beber" : "Comer";
            string uses = maxUses > 0 ? $" ({usesLeft})" : string.Empty;
            return $"{action}: {displayName}{uses}";
        }

        public bool CanInteract(PlayerInteractor interactor)
        {
            return !depleted && interactor != null && interactor.Stats != null && !interactor.Stats.IsDead;
        }

        public void Interact(PlayerInteractor interactor)
        {
            if (!CanInteract(interactor))
            {
                return;
            }

            var stats = interactor.Stats;
            if (type == ConsumableType.Agua)
            {
                if (stats.Water.IsFull)
                {
                    GameEvents.Notify("No tienes sed");
                    return;
                }
                stats.Drink(amountPerUse);
                GameEvents.Notify($"+{amountPerUse:0} Agua");
            }
            else
            {
                if (stats.Food.IsFull)
                {
                    GameEvents.Notify("No tienes hambre");
                    return;
                }
                stats.Eat(amountPerUse);
                GameEvents.Notify($"+{amountPerUse:0} Comida");
            }

            if (maxUses > 0)
            {
                usesLeft--;
                if (usesLeft <= 0)
                {
                    StartCoroutine(DepleteAndRespawn());
                }
            }
        }

        private IEnumerator DepleteAndRespawn()
        {
            SetAvailable(false);
            yield return new WaitForSeconds(respawnSeconds);
            usesLeft = maxUses;
            SetAvailable(true);
        }

        private void SetAvailable(bool available)
        {
            depleted = !available;
            if (visualRoot != null)
            {
                visualRoot.SetActive(available);
            }
            else
            {
                foreach (Renderer r in renderers) r.enabled = available;
            }
            // Desactivamos colliders para que el punto de mira no lo detecte mientras está agotado.
            foreach (Collider c in colliders) c.enabled = available;
        }
    }
}
