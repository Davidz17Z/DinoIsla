namespace DinoIsla.Interaction
{
    /// <summary>Categoría del objeto (el HUD puede usarla para elegir icono o color).</summary>
    public enum InteractableKind { Recurso, Agua, Comida, Dinosaurio, Objeto }

    /// <summary>
    /// Contrato de todo lo que el jugador puede usar con el botón "Interactuar":
    /// recursos, agua, comida, dinosaurios, puertas, cofres…
    /// Implementa esta interfaz en un MonoBehaviour que tenga (o cuyo hijo tenga) un Collider.
    /// </summary>
    public interface IInteractable
    {
        InteractableKind Kind { get; }

        /// <summary>Texto que aparece en pantalla al apuntar (p. ej. "Beber agua").</summary>
        string GetPrompt(PlayerInteractor interactor);

        /// <summary>Si devuelve false, se muestra el texto pero el botón no hace nada.</summary>
        bool CanInteract(PlayerInteractor interactor);

        /// <summary>Acción al pulsar "Interactuar".</summary>
        void Interact(PlayerInteractor interactor);
    }
}
