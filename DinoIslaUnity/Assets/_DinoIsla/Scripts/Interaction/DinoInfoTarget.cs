using UnityEngine;

namespace DinoIsla.Interaction
{
    /// <summary>
    /// Marca un dinosaurio como detectable por el punto de mira y muestra su información.
    /// La domesticación, IA y combate llegarán en fases posteriores; este componente
    /// ya deja preparado el punto de entrada (Interact).
    /// </summary>
    public class DinoInfoTarget : MonoBehaviour, IInteractable
    {
        public enum Temperament { Pacifico, Neutral, Agresivo }

        [SerializeField] private string speciesName = "Parasaurio";
        [SerializeField, Min(1)] private int level = 1;
        [SerializeField] private Temperament temperament = Temperament.Pacifico;

        public InteractableKind Kind => InteractableKind.Dinosaurio;
        public string SpeciesName => speciesName;
        public int Level => level;

        /// <summary>Configuración desde código (usado por el constructor de escena del Editor).</summary>
        public void Configure(string species, int dinoLevel, Temperament dinoTemperament)
        {
            speciesName = species;
            level = dinoLevel;
            temperament = dinoTemperament;
        }

        public string GetPrompt(PlayerInteractor interactor)
        {
            return $"{speciesName}  ·  Nv {level}  ·  {TemperamentText()}";
        }

        public bool CanInteract(PlayerInteractor interactor)
        {
            return true;
        }

        public void Interact(PlayerInteractor interactor)
        {
            float distance = Vector3.Distance(interactor.transform.position, transform.position);
            GameEvents.Notify($"Examinas: {speciesName} (Nv {level}, {TemperamentText()}) a {distance:0.0} m");
        }

        private string TemperamentText()
        {
            switch (temperament)
            {
                case Temperament.Agresivo: return "Agresivo";
                case Temperament.Neutral: return "Neutral";
                default: return "Pacífico";
            }
        }
    }
}
