using System;

namespace DinoIsla
{
    /// <summary>
    /// Bus de eventos global y ligero. Permite que cualquier sistema muestre
    /// mensajes en el HUD sin tener referencias directas a la interfaz.
    /// </summary>
    public static class GameEvents
    {
        /// <summary>Se dispara cuando un sistema quiere mostrar un aviso en pantalla.</summary>
        public static event Action<string> OnNotification;

        /// <summary>Muestra un mensaje temporal en el HUD.</summary>
        public static void Notify(string message)
        {
            OnNotification?.Invoke(message);
        }
    }
}
