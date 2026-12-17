using System;
using UnityEngine;

namespace DinoIsla.Survival
{
    /// <summary>
    /// Una estadística genérica con valor actual y máximo (Salud, Estamina, Hambre, Sed…).
    /// Es [Serializable] para poder configurarla desde el Inspector dentro de SurvivalStats.
    /// </summary>
    [Serializable]
    public class SurvivalStat
    {
        [SerializeField] private string displayName = "Stat";
        [SerializeField, Min(1f)] private float maxValue = 100f;
        [SerializeField, Min(0f)] private float startValue = 100f;

        [NonSerialized] private float current;

        /// <summary>Se dispara cuando cambia el valor: (actual, máximo).</summary>
        public event Action<float, float> OnChanged;

        /// <summary>Se dispara una vez cuando el valor llega a 0.</summary>
        public event Action OnDepleted;

        /// <summary>Constructor vacío requerido por el serializador de Unity.</summary>
        public SurvivalStat()
        {
        }

        public SurvivalStat(string name, float max, float start)
        {
            displayName = name;
            maxValue = max;
            startValue = start;
        }

        public string DisplayName => displayName;
        public float Current => current;
        public float Max => maxValue;
        public float Normalized => maxValue > 0f ? current / maxValue : 0f;
        public bool IsEmpty => current <= 0.0001f;
        public bool IsFull => current >= maxValue - 0.0001f;

        /// <summary>Restablece el valor inicial configurado.</summary>
        public void Initialize()
        {
            current = Mathf.Clamp(startValue, 0f, maxValue);
            OnChanged?.Invoke(current, maxValue);
        }

        /// <summary>Suma (o resta si es negativo) y limita entre 0 y el máximo.</summary>
        public void Add(float amount)
        {
            Set(current + amount);
        }

        /// <summary>Fija el valor directamente (limitado entre 0 y el máximo).</summary>
        public void Set(float value)
        {
            float previous = current;
            current = Mathf.Clamp(value, 0f, maxValue);

            if (Mathf.Approximately(previous, current))
            {
                return;
            }

            OnChanged?.Invoke(current, maxValue);

            if (previous > 0.0001f && current <= 0.0001f)
            {
                OnDepleted?.Invoke();
            }
        }

        /// <summary>Cambia el máximo (p. ej. al subir de nivel) manteniendo el porcentaje.</summary>
        public void SetMax(float newMax, bool keepPercentage = true)
        {
            float percentage = Normalized;
            maxValue = Mathf.Max(1f, newMax);
            Set(keepPercentage ? percentage * maxValue : current);
            OnChanged?.Invoke(current, maxValue);
        }
    }
}
