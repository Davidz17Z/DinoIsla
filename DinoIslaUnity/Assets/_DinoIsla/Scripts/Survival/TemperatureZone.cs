using System.Collections.Generic;
using UnityEngine;

namespace DinoIsla.Survival
{
    /// <summary>
    /// Fuente de calor o frío (hoguera, cueva, nieve, volcán…).
    /// No usa triggers de física: SurvivalStats consulta la lista estática por distancia,
    /// lo cual es muy barato con pocas zonas y no interfiere con los Raycasts.
    /// </summary>
    public class TemperatureZone : MonoBehaviour
    {
        private static readonly List<TemperatureZone> activeZones = new List<TemperatureZone>();

        /// <summary>Zonas activas en la escena.</summary>
        public static IReadOnlyList<TemperatureZone> ActiveZones => activeZones;

        [Tooltip("Grados que suma (positivo = calor, negativo = frío) en el centro de la zona.")]
        [SerializeField] private float temperatureOffset = 15f;
        [Tooltip("Radio de efecto en metros.")]
        [SerializeField, Min(0.1f)] private float radius = 6f;
        [Tooltip("Radio interior con efecto completo; desde aquí hasta 'radius' el efecto se desvanece.")]
        [SerializeField, Min(0f)] private float fullEffectRadius = 2f;

        /// <summary>Configuración desde código (usado por el constructor de escena del Editor).</summary>
        public void Configure(float offset, float zoneRadius, float fullRadius)
        {
            temperatureOffset = offset;
            radius = zoneRadius;
            fullEffectRadius = fullRadius;
        }

        private void OnEnable()
        {
            activeZones.Add(this);
        }

        private void OnDisable()
        {
            activeZones.Remove(this);
        }

        /// <summary>Aporte de temperatura en una posición del mundo (0 si está fuera del radio).</summary>
        public float GetContribution(Vector3 worldPosition)
        {
            float sqrDistance = (worldPosition - transform.position).sqrMagnitude;
            if (sqrDistance > radius * radius)
            {
                return 0f;
            }
            float distance = Mathf.Sqrt(sqrDistance);
            float falloff = 1f - Mathf.InverseLerp(fullEffectRadius, radius, distance);
            return temperatureOffset * falloff;
        }

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = temperatureOffset >= 0f ? new Color(1f, 0.4f, 0f, 0.35f) : new Color(0.3f, 0.6f, 1f, 0.35f);
            Gizmos.DrawWireSphere(transform.position, radius);
            Gizmos.DrawWireSphere(transform.position, fullEffectRadius);
        }
    }
}
