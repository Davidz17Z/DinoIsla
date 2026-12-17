using System;
using UnityEngine;

namespace DinoIsla.Survival
{
    /// <summary>Origen del daño (útil para HUD, sonidos y estadísticas).</summary>
    public enum DamageType { Generico, Hambre, Sed, Frio, Calor, Caida, Ataque }

    /// <summary>Estado térmico del cuerpo del jugador.</summary>
    public enum TemperatureState { Normal, Frio, Hipotermia, Calor, Hipertermia }

    /// <summary>
    /// Sistema de supervivencia modular: Salud, Estamina, Hambre, Sed y Temperatura corporal.
    /// - Hambre y sed bajan con el tiempo (más rápido al correr o con frío/calor).
    /// - Al llegar a 0 hacen daño continuo a la salud.
    /// - La temperatura corporal tiende hacia un objetivo que depende de la temperatura ambiente
    ///   (base + zonas de calor/frío + altitud). Fuera de rango causa daño.
    /// - La salud se regenera sola si el jugador está bien alimentado e hidratado.
    /// Colócalo en el GameObject raíz del jugador.
    /// </summary>
    public class SurvivalStats : MonoBehaviour
    {
        public const float NormalBodyTemperature = 37f;

        [Header("Estadísticas (máximo / valor inicial)")]
        [SerializeField] private SurvivalStat health = new SurvivalStat("Salud", 100f, 100f);
        [SerializeField] private SurvivalStat stamina = new SurvivalStat("Estamina", 100f, 100f);
        [SerializeField] private SurvivalStat food = new SurvivalStat("Hambre", 100f, 100f);
        [SerializeField] private SurvivalStat water = new SurvivalStat("Sed", 100f, 100f);

        [Header("Hambre y sed")]
        [Tooltip("Comida perdida por minuto en reposo (100 → 0 en 40 min).")]
        [SerializeField] private float foodDrainPerMinute = 2.5f;
        [Tooltip("Agua perdida por minuto en reposo (100 → 0 en 25 min).")]
        [SerializeField] private float waterDrainPerMinute = 4f;
        [Tooltip("Multiplicador de hambre y sed mientras se corre.")]
        [SerializeField] private float sprintDrainMultiplier = 2f;
        [SerializeField] private float starvationDamagePerSecond = 1.5f;
        [SerializeField] private float dehydrationDamagePerSecond = 2f;

        [Header("Estamina")]
        [SerializeField] private float staminaRegenPerSecond = 18f;
        [Tooltip("Segundos sin gastar estamina antes de empezar a regenerar.")]
        [SerializeField] private float staminaRegenDelay = 1f;
        [Tooltip("Multiplicador de regeneración si el jugador está hambriento o sediento.")]
        [SerializeField, Range(0f, 1f)] private float staminaRegenWhenStarving = 0.4f;

        [Header("Regeneración de salud")]
        [SerializeField] private float healthRegenPerSecond = 0.6f;
        [SerializeField] private float healthRegenDelayAfterDamage = 6f;
        [Tooltip("Hambre y sed mínimas (0..1) necesarias para regenerar salud.")]
        [SerializeField, Range(0f, 1f)] private float regenMinFoodWater = 0.4f;
        [Tooltip("Comida consumida por cada punto de salud regenerado.")]
        [SerializeField] private float regenFoodCostPerHealth = 0.15f;
        [Tooltip("Agua consumida por cada punto de salud regenerado.")]
        [SerializeField] private float regenWaterCostPerHealth = 0.1f;

        [Header("Temperatura ambiente")]
        [Tooltip("Temperatura del clima (más adelante la modificará el ciclo día/noche).")]
        [SerializeField] private float baseAmbientTemperature = 24f;
        [Tooltip("Grados que baja el ambiente por cada metro sobre el nivel del mar.")]
        [SerializeField] private float altitudeCoolingPerMeter = 0.02f;
        [SerializeField] private float seaLevelY = 0f;

        [Header("Temperatura corporal")]
        [Tooltip("Rango de ambiente en el que el cuerpo se mantiene a 37 °C.")]
        [SerializeField] private Vector2 comfortRange = new Vector2(12f, 30f);
        [Tooltip("°C que baja el objetivo corporal por cada °C de frío bajo el rango de confort.")]
        [SerializeField] private float coldBodyDropPerDegree = 0.25f;
        [Tooltip("°C que sube el objetivo corporal por cada °C de calor sobre el rango de confort.")]
        [SerializeField] private float heatBodyRisePerDegree = 0.2f;
        [Tooltip("Velocidad (°C/seg) a la que el cuerpo se acerca a su temperatura objetivo.")]
        [SerializeField] private float bodyTemperatureChangeRate = 0.08f;
        [SerializeField] private float hypothermiaThreshold = 35.5f;
        [SerializeField] private float severeHypothermia = 33f;
        [SerializeField] private float hyperthermiaThreshold = 38.8f;
        [SerializeField] private float severeHyperthermia = 40.5f;
        [Tooltip("Daño por segundo con hipotermia/hipertermia grave.")]
        [SerializeField] private float temperatureDamagePerSecond = 1.5f;
        [Tooltip("Con frío el cuerpo quema más calorías.")]
        [SerializeField] private float coldFoodDrainMultiplier = 1.75f;
        [Tooltip("Con calor el cuerpo suda más.")]
        [SerializeField] private float heatWaterDrainMultiplier = 2f;

        private float lastDamageTime = -999f;
        private float lastStaminaUseTime = -999f;
        private bool isSprinting;
        private float lastNotifiedBody = -999f;
        private float lastNotifiedAmbient = -999f;

        // ───────────── Eventos públicos ─────────────
        /// <summary>(temperatura corporal, temperatura ambiente)</summary>
        public event Action<float, float> OnTemperatureChanged;
        public event Action<float, DamageType> OnDamaged;
        public event Action OnDeath;
        public event Action OnRevived;
        public event Action<TemperatureState> OnTemperatureStateChanged;

        // ───────────── Propiedades públicas ─────────────
        public SurvivalStat Health => health;
        public SurvivalStat Stamina => stamina;
        public SurvivalStat Food => food;
        public SurvivalStat Water => water;
        public float BodyTemperature { get; private set; } = NormalBodyTemperature;
        public float AmbientTemperature { get; private set; }
        public TemperatureState CurrentTemperatureState { get; private set; } = TemperatureState.Normal;
        public bool IsDead { get; private set; }

        /// <summary>Modificador externo del ambiente (ciclo día/noche, clima, armadura…).</summary>
        public float AmbientModifier { get; set; }

        /// <summary>Multiplicador de velocidad de movimiento según el estado del jugador.</summary>
        public float MovementSpeedMultiplier
        {
            get
            {
                float multiplier = 1f;
                if (food.IsEmpty || water.IsEmpty) multiplier *= 0.8f;
                if (CurrentTemperatureState == TemperatureState.Hipotermia ||
                    CurrentTemperatureState == TemperatureState.Hipertermia) multiplier *= 0.85f;
                if (health.Normalized < 0.2f) multiplier *= 0.85f;
                return Mathf.Max(0.5f, multiplier);
            }
        }

        private void Awake()
        {
            health.Initialize();
            stamina.Initialize();
            food.Initialize();
            water.Initialize();
            BodyTemperature = NormalBodyTemperature;
            AmbientTemperature = baseAmbientTemperature;

            health.OnDepleted += Die;
        }

        private void OnDestroy()
        {
            health.OnDepleted -= Die;
        }

        private void Update()
        {
            if (IsDead)
            {
                return;
            }

            float dt = Time.deltaTime;
            UpdateTemperature(dt);
            UpdateHungerAndThirst(dt);
            UpdateStamina(dt);
            UpdateHealthRegeneration(dt);
        }

        // ───────────── Simulación ─────────────

        private void UpdateTemperature(float dt)
        {
            // 1) Temperatura ambiente = clima base + modificador externo + zonas cercanas − altitud.
            Vector3 position = transform.position;
            float ambient = baseAmbientTemperature + AmbientModifier;
            var zones = TemperatureZone.ActiveZones;
            for (int i = 0; i < zones.Count; i++)
            {
                ambient += zones[i].GetContribution(position);
            }
            ambient -= Mathf.Max(0f, position.y - seaLevelY) * altitudeCoolingPerMeter;
            AmbientTemperature = ambient;

            // 2) Temperatura corporal objetivo.
            float target = NormalBodyTemperature;
            if (ambient < comfortRange.x)
            {
                target -= (comfortRange.x - ambient) * coldBodyDropPerDegree;
            }
            else if (ambient > comfortRange.y)
            {
                target += (ambient - comfortRange.y) * heatBodyRisePerDegree;
            }
            target = Mathf.Clamp(target, 28f, 45f);

            // 3) El cuerpo se recupera el doble de rápido cuando vuelve a un ambiente agradable.
            float rate = Mathf.Approximately(target, NormalBodyTemperature) ? bodyTemperatureChangeRate * 2f : bodyTemperatureChangeRate;
            BodyTemperature = Mathf.MoveTowards(BodyTemperature, target, rate * dt);

            // 4) Estado térmico y daño grave.
            TemperatureState newState = EvaluateTemperatureState(BodyTemperature);
            if (newState != CurrentTemperatureState)
            {
                CurrentTemperatureState = newState;
                OnTemperatureStateChanged?.Invoke(newState);
                NotifyTemperatureState(newState);
            }

            if (BodyTemperature <= severeHypothermia)
            {
                TakeDamage(temperatureDamagePerSecond * dt, DamageType.Frio);
            }
            else if (BodyTemperature >= severeHyperthermia)
            {
                TakeDamage(temperatureDamagePerSecond * dt, DamageType.Calor);
            }

            // 5) Solo avisamos a la UI cuando el cambio es visible (evita basura de strings cada frame).
            if (Mathf.Abs(BodyTemperature - lastNotifiedBody) >= 0.05f || Mathf.Abs(AmbientTemperature - lastNotifiedAmbient) >= 0.5f)
            {
                lastNotifiedBody = BodyTemperature;
                lastNotifiedAmbient = AmbientTemperature;
                OnTemperatureChanged?.Invoke(BodyTemperature, AmbientTemperature);
            }
        }

        private TemperatureState EvaluateTemperatureState(float body)
        {
            if (body <= hypothermiaThreshold) return TemperatureState.Hipotermia;
            if (body >= hyperthermiaThreshold) return TemperatureState.Hipertermia;
            if (body < NormalBodyTemperature - 0.6f) return TemperatureState.Frio;
            if (body > NormalBodyTemperature + 0.6f) return TemperatureState.Calor;
            return TemperatureState.Normal;
        }

        private static void NotifyTemperatureState(TemperatureState state)
        {
            switch (state)
            {
                case TemperatureState.Frio: GameEvents.Notify("Tienes frío"); break;
                case TemperatureState.Hipotermia: GameEvents.Notify("¡Hipotermia! Busca calor"); break;
                case TemperatureState.Calor: GameEvents.Notify("Tienes calor"); break;
                case TemperatureState.Hipertermia: GameEvents.Notify("¡Golpe de calor! Busca sombra o agua"); break;
            }
        }

        private void UpdateHungerAndThirst(float dt)
        {
            float exertion = isSprinting ? sprintDrainMultiplier : 1f;

            float foodMultiplier = exertion;
            float waterMultiplier = exertion;
            if (CurrentTemperatureState == TemperatureState.Frio || CurrentTemperatureState == TemperatureState.Hipotermia)
            {
                foodMultiplier *= coldFoodDrainMultiplier;
            }
            else if (CurrentTemperatureState == TemperatureState.Calor || CurrentTemperatureState == TemperatureState.Hipertermia)
            {
                waterMultiplier *= heatWaterDrainMultiplier;
            }

            food.Add(-foodDrainPerMinute / 60f * foodMultiplier * dt);
            water.Add(-waterDrainPerMinute / 60f * waterMultiplier * dt);

            if (food.IsEmpty)
            {
                TakeDamage(starvationDamagePerSecond * dt, DamageType.Hambre);
            }
            if (water.IsEmpty)
            {
                TakeDamage(dehydrationDamagePerSecond * dt, DamageType.Sed);
            }
        }

        private void UpdateStamina(float dt)
        {
            if (stamina.IsFull || Time.time - lastStaminaUseTime < staminaRegenDelay)
            {
                return;
            }
            float multiplier = (food.IsEmpty || water.IsEmpty) ? staminaRegenWhenStarving : 1f;
            stamina.Add(staminaRegenPerSecond * multiplier * dt);
        }

        private void UpdateHealthRegeneration(float dt)
        {
            if (health.IsFull || IsDead)
            {
                return;
            }
            if (Time.time - lastDamageTime < healthRegenDelayAfterDamage)
            {
                return;
            }
            if (food.Normalized < regenMinFoodWater || water.Normalized < regenMinFoodWater)
            {
                return;
            }
            if (CurrentTemperatureState == TemperatureState.Hipotermia || CurrentTemperatureState == TemperatureState.Hipertermia)
            {
                return;
            }

            float healed = healthRegenPerSecond * dt;
            health.Add(healed);
            food.Add(-healed * regenFoodCostPerHealth);
            water.Add(-healed * regenWaterCostPerHealth);
        }

        // ───────────── API pública ─────────────

        /// <summary>Lo llama el controlador del jugador para que correr gaste más comida/agua.</summary>
        public void SetSprinting(bool sprinting)
        {
            isSprinting = sprinting;
        }

        /// <summary>Gasta una cantidad fija de estamina (salto, golpe). Devuelve false si no hay suficiente.</summary>
        public bool TryUseStamina(float amount)
        {
            if (IsDead || stamina.Current < amount)
            {
                return false;
            }
            stamina.Add(-amount);
            lastStaminaUseTime = Time.time;
            return true;
        }

        /// <summary>Gasto continuo de estamina (correr). Llamar cada frame con amount = coste/seg × dt.</summary>
        public void DrainStamina(float amount)
        {
            if (IsDead || amount <= 0f)
            {
                return;
            }
            stamina.Add(-amount);
            lastStaminaUseTime = Time.time;
        }

        public void TakeDamage(float amount, DamageType type = DamageType.Generico)
        {
            if (IsDead || amount <= 0f)
            {
                return;
            }
            lastDamageTime = Time.time;
            health.Add(-amount);
            OnDamaged?.Invoke(amount, type);
        }

        public void Heal(float amount)
        {
            if (IsDead || amount <= 0f)
            {
                return;
            }
            health.Add(amount);
        }

        public void Eat(float amount)
        {
            if (IsDead) return;
            food.Add(amount);
        }

        public void Drink(float amount)
        {
            if (IsDead) return;
            water.Add(amount);
            // Beber refresca un poco si se tiene calor.
            if (BodyTemperature > NormalBodyTemperature)
            {
                BodyTemperature = Mathf.Max(NormalBodyTemperature, BodyTemperature - amount * 0.01f);
            }
        }

        /// <summary>Restaura todas las estadísticas (reaparición).</summary>
        public void Revive()
        {
            IsDead = false;
            health.Initialize();
            stamina.Initialize();
            food.Initialize();
            water.Initialize();
            BodyTemperature = NormalBodyTemperature;
            CurrentTemperatureState = TemperatureState.Normal;
            lastDamageTime = -999f;
            lastNotifiedBody = -999f;
            OnTemperatureStateChanged?.Invoke(CurrentTemperatureState);
            OnRevived?.Invoke();
        }

        private void Die()
        {
            if (IsDead)
            {
                return;
            }
            IsDead = true;
            isSprinting = false;
            OnDeath?.Invoke();
            GameEvents.Notify("Has muerto");
        }
    }
}
