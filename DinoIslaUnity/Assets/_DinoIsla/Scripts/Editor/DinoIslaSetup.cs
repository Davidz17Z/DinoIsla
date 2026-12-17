using System.Collections.Generic;
using System.IO;
using DinoIsla.Controls;
using DinoIsla.Interaction;
using DinoIsla.Player;
using DinoIsla.Survival;
using DinoIsla.UI;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.UI;

namespace DinoIsla.EditorTools
{
    /// <summary>
    /// Menú "DinoIsla" en la barra superior de Unity:
    ///   1. Configura los Player Settings de Android (IL2CPP, ARM64, Vulkan/GLES3, ASTC…).
    ///   2. Ajusta los assets de URP para móvil.
    ///   3. Genera una escena prototipo jugable con jugador, cámara, controles táctiles y HUD.
    /// </summary>
    public static class DinoIslaSetup
    {
        private const string RootFolder = "Assets/_DinoIsla";
        private const string MaterialsFolder = RootFolder + "/Art/Materials";
        private const string UiArtFolder = RootFolder + "/Art/UI";
        private const string ScenesFolder = RootFolder + "/Scenes";
        private const string SettingsFolder = RootFolder + "/Settings";
        private const string ScenePath = ScenesFolder + "/Prototipo.unity";
        private const int IgnoreRaycastLayer = 2;
        private const int UiLayer = 5;

        // ════════════════════════════════════════════════════════════════════
        // 1. PLAYER SETTINGS ANDROID
        // ════════════════════════════════════════════════════════════════════

        [MenuItem("DinoIsla/1. Configurar Player Settings (Android)", priority = 1)]
        public static void ConfigureAndroidPlayerSettings()
        {
            ApplyAndroidPlayerSettings();

            bool isAndroid = EditorUserBuildSettings.activeBuildTarget == BuildTarget.Android;
            if (!isAndroid && EditorUtility.DisplayDialog("DinoIsla",
                    "Player Settings configurados.\n\nLa plataforma activa NO es Android. ¿Cambiar ahora? (reimporta las texturas, puede tardar)",
                    "Cambiar a Android", "Más tarde"))
            {
                EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.Android, BuildTarget.Android);
            }
            else if (isAndroid)
            {
                EditorUtility.DisplayDialog("DinoIsla", "Player Settings de Android configurados correctamente.", "OK");
            }
        }

        /// <summary>Aplica los Player Settings de Android sin mostrar ventanas (lo usa también la compilación en la nube).</summary>
        public static void ApplyAndroidPlayerSettings()
        {
            NamedBuildTarget android = NamedBuildTarget.Android;

            // Identidad de la app.
            PlayerSettings.companyName = "DavidCode";
            PlayerSettings.productName = "Dino Isla";
            PlayerSettings.SetApplicationIdentifier(android, "com.davidcode.dinoisla3d");
            PlayerSettings.bundleVersion = "0.1.0";
            PlayerSettings.Android.bundleVersionCode = 1;

            // Compilación: IL2CPP + ARM64 (obligatorio para Google Play y mucho más rápido que Mono).
            PlayerSettings.SetScriptingBackend(android, ScriptingImplementation.IL2CPP);
            PlayerSettings.SetIl2CppCompilerConfiguration(android, Il2CppCompilerConfiguration.Release);
            PlayerSettings.SetManagedStrippingLevel(android, ManagedStrippingLevel.Low);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;

            // Android 8.0 (API 26) como mínimo: drivers Vulkan más maduros.
            PlayerSettings.Android.minSdkVersion = (AndroidSdkVersions)26;
            PlayerSettings.Android.targetSdkVersion = AndroidSdkVersions.AndroidApiLevelAuto;

            // Gráficos: Vulkan primero y OpenGL ES 3 como respaldo para drivers problemáticos.
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android, false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[] { GraphicsDeviceType.Vulkan, GraphicsDeviceType.OpenGLES3 });

            // Espacio de color lineal: imprescindible para PBR realista.
            PlayerSettings.colorSpace = ColorSpace.Linear;

            // Compresión de texturas ASTC (calidad/tamaño óptimos en GPUs móviles modernas).
            EditorUserBuildSettings.androidBuildSubtarget = MobileTextureSubtarget.ASTC;

            // Frame pacing de Android (Swappy): frames más estables y menos consumo.
            // Por reflexión porque el nombre de la API varía entre versiones de Unity.
            SetAndroidPlayerSetting("optimizedFramePacing", true);
            PlayerSettings.Android.startInFullscreen = true;

            // Solo horizontal.
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait = false;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;

            // Optimizaciones de mallas y físicas.
            PlayerSettings.stripUnusedMeshComponents = true;
            PlayerSettings.bakeCollisionMeshes = true;

            // Sin trazas de pila en Log/Warning en builds (menos CPU y basura).
            PlayerSettings.SetStackTraceLogType(LogType.Log, StackTraceLogType.None);
            PlayerSettings.SetStackTraceLogType(LogType.Warning, StackTraceLogType.None);

            AssetDatabase.SaveAssets();
            Debug.Log("[DinoIsla] Player Settings de Android aplicados: IL2CPP, ARM64, Vulkan+GLES3, ASTC, Linear, min API 26.");
        }

        private static void SetAndroidPlayerSetting(string propertyName, object value)
        {
            var property = typeof(PlayerSettings.Android).GetProperty(propertyName,
                System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Static);
            if (property != null && property.CanWrite)
            {
                property.SetValue(null, value);
            }
            else
            {
                Debug.LogWarning($"[DinoIsla] PlayerSettings.Android.{propertyName} no existe en esta versión: actívalo a mano en Player Settings si está disponible.");
            }
        }

        // ════════════════════════════════════════════════════════════════════
        // 2. URP PARA MÓVIL
        // ════════════════════════════════════════════════════════════════════

        [MenuItem("DinoIsla/2. Optimizar URP para movil", priority = 2)]
        public static void ConfigureUrpForMobile()
        {
            string report = ApplyUrpMobileSettings();
            EditorUtility.DisplayDialog("DinoIsla", report, "OK");
        }

        /// <summary>Optimiza todos los assets de URP en uso. Devuelve un informe de texto (sin ventanas).</summary>
        public static string ApplyUrpMobileSettings()
        {
            // Reunimos el asset por defecto y los de cada nivel de calidad.
            var assets = new HashSet<UniversalRenderPipelineAsset>();
            if (GraphicsSettings.defaultRenderPipeline is UniversalRenderPipelineAsset defaultAsset)
            {
                assets.Add(defaultAsset);
            }
            for (int i = 0; i < QualitySettings.names.Length; i++)
            {
                if (QualitySettings.GetRenderPipelineAssetAt(i) is UniversalRenderPipelineAsset levelAsset)
                {
                    assets.Add(levelAsset);
                }
            }

            if (assets.Count == 0)
            {
                const string error = "No hay ningún UniversalRenderPipelineAsset asignado.\nCrea el proyecto con la plantilla 'Universal 3D' (URP).";
                Debug.LogError("[DinoIsla] " + error);
                return error;
            }

            var missing = new List<string>();
            foreach (UniversalRenderPipelineAsset asset in assets)
            {
                ApplyMobileUrpSettings(asset, missing);
            }

            AssetDatabase.SaveAssets();

            string report = $"URP optimizado en {assets.Count} asset(s).";
            if (missing.Count > 0)
            {
                report += "\n\nAjusta a mano (tu versión de URP usa otros nombres):\n- " + string.Join("\n- ", missing);
            }
            Debug.Log("[DinoIsla] " + report);
            return report;
        }

        private static void ApplyMobileUrpSettings(UniversalRenderPipelineAsset asset, List<string> missing)
        {
            var so = new SerializedObject(asset);
            string n = asset.name + ": ";

            // Calidad general
            SetFloat(so, "m_RenderScale", 0.85f, n + "Render Scale = 0.85", missing);         // MobilePerformanceManager lo ajusta en runtime
            SetInt(so, "m_MSAA", 2, n + "Anti Aliasing (MSAA) = 2x", missing);                // 2x es casi gratis en GPUs tile-based
            SetBool(so, "m_SupportsHDR", true, n + "HDR = activado", missing);                // Necesario para tonemapping realista
            SetEnumByName(so, "m_HDRColorBufferPrecision", "_32Bits", null, null);             // R11G11B10: la mitad de ancho de banda
            SetEnumByName(so, "m_ColorGradingMode", "LowDynamicRange", null, null);           // LUT LDR: más barato en móvil
            SetInt(so, "m_ColorGradingLutSize", 16, null, null);
            SetBool(so, "m_UseSRPBatcher", true, n + "SRP Batcher = activado", missing);
            SetBool(so, "m_SupportsDynamicBatching", false, null, null);
            SetBool(so, "m_EnableLODCrossFade", true, null, null);                            // Transición suave de LODs en vegetación

            // Texturas de cámara (las usará el shader de agua de la fase de entorno)
            SetBool(so, "m_RequireDepthTexture", true, n + "Depth Texture = activado", missing);
            SetBool(so, "m_RequireOpaqueTexture", true, n + "Opaque Texture = activado", missing);
            SetEnumByName(so, "m_OpaqueDownsampling", "_2xBilinear", null, null);

            // Iluminación: 1 sol con sombras + luces puntuales baratas sin sombras
            SetBool(so, "m_MainLightShadowsSupported", true, n + "Main Light Cast Shadows = activado", missing);
            SetInt(so, "m_MainLightShadowmapResolution", 2048, n + "Main Light Shadow Resolution = 2048", missing);
            SetInt(so, "m_AdditionalLightsRenderingMode", 1, n + "Additional Lights = Per Pixel", missing); // 1 = PerPixel
            SetInt(so, "m_AdditionalLightsPerObjectLimit", 2, n + "Additional Lights Per Object Limit = 2", missing);
            SetBool(so, "m_AdditionalLightShadowsSupported", false, n + "Additional Lights Cast Shadows = desactivado", missing);
            SetBool(so, "m_SoftShadowsSupported", true, n + "Soft Shadows = activado", missing);
            SetEnumByName(so, "m_SoftShadowQuality", "Low", null, null);

            // Sombras: distancia y cascadas (en URP 17.1+ pueden estar en otro sitio; se avisa si no se encuentran)
            SetFloat(so, "m_ShadowDistance", 60f, n + "Shadows > Max Distance = 60", missing);
            SetInt(so, "m_ShadowCascadeCount", 2, n + "Shadows > Cascade Count = 2", missing);
            SetFloat(so, "m_Cascade2Split", 0.25f, null, null);

            so.ApplyModifiedPropertiesWithoutUndo();
            EditorUtility.SetDirty(asset);

            // Renderer: Forward clásico + sin Depth Priming (mejor en GPUs tile-based de móvil).
            SerializedProperty rendererList = so.FindProperty("m_RendererDataList");
            if (rendererList != null && rendererList.isArray && rendererList.arraySize > 0)
            {
                Object rendererData = rendererList.GetArrayElementAtIndex(0).objectReferenceValue;
                if (rendererData != null)
                {
                    var rso = new SerializedObject(rendererData);
                    SetInt(rso, "m_RenderingMode", 0, rendererData.name + ": Rendering Path = Forward", missing);
                    SetInt(rso, "m_DepthPrimingMode", 0, rendererData.name + ": Depth Priming = Disabled", missing);
                    rso.ApplyModifiedPropertiesWithoutUndo();
                    EditorUtility.SetDirty(rendererData);
                }
            }
        }

        // Ayudantes de SerializedObject: si la propiedad no existe en esta versión de URP, se anota para hacerlo a mano.
        private static void SetFloat(SerializedObject so, string prop, float value, string label, List<string> missing)
        {
            SerializedProperty p = so.FindProperty(prop);
            if (p != null && p.propertyType == SerializedPropertyType.Float) p.floatValue = value;
            else if (label != null && missing != null) missing.Add(label);
        }

        private static void SetInt(SerializedObject so, string prop, int value, string label, List<string> missing)
        {
            SerializedProperty p = so.FindProperty(prop);
            if (p != null && (p.propertyType == SerializedPropertyType.Integer || p.propertyType == SerializedPropertyType.Enum)) p.intValue = value;
            else if (label != null && missing != null) missing.Add(label);
        }

        private static void SetBool(SerializedObject so, string prop, bool value, string label, List<string> missing)
        {
            SerializedProperty p = so.FindProperty(prop);
            if (p != null && p.propertyType == SerializedPropertyType.Boolean) p.boolValue = value;
            else if (label != null && missing != null) missing.Add(label);
        }

        private static void SetEnumByName(SerializedObject so, string prop, string enumName, string label, List<string> missing)
        {
            SerializedProperty p = so.FindProperty(prop);
            if (p != null && p.propertyType == SerializedPropertyType.Enum)
            {
                int index = System.Array.IndexOf(p.enumNames, enumName);
                if (index >= 0)
                {
                    p.enumValueIndex = index;
                    return;
                }
            }
            if (label != null && missing != null) missing.Add(label);
        }

        // ════════════════════════════════════════════════════════════════════
        // 3. ESCENA PROTOTIPO
        // ════════════════════════════════════════════════════════════════════

        [MenuItem("DinoIsla/3. Crear escena prototipo", priority = 3)]
        public static void CreatePrototypeScene()
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
            {
                return;
            }
            if (File.Exists(ScenePath) && !EditorUtility.DisplayDialog("DinoIsla",
                    "Ya existe " + ScenePath + ".\n¿Sobrescribirla?", "Sobrescribir", "Cancelar"))
            {
                return;
            }

            GameObject player = GeneratePrototypeScene();
            Selection.activeGameObject = player;
            EditorUtility.DisplayDialog("DinoIsla",
                "Escena creada en " + ScenePath + ".\n\nPulsa Play: WASD/joystick para moverte, arrastra en la mitad derecha para girar la cámara.",
                "¡Vamos!");
        }

        /// <summary>Ruta de la escena prototipo (la usa la compilación en la nube).</summary>
        public static string PrototypeScenePath => ScenePath;

        /// <summary>Genera y guarda la escena prototipo sin mostrar ventanas. Devuelve el jugador creado.</summary>
        public static GameObject GeneratePrototypeScene()
        {
            EnsureFolder(MaterialsFolder);
            EnsureFolder(UiArtFolder);
            EnsureFolder(ScenesFolder);
            EnsureFolder(SettingsFolder);

            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            BuildLightingAndAtmosphere();
            BuildPostProcessing();
            BuildWorld();
            Transform spawn = BuildSpawnPoint();
            GameObject player = BuildPlayer(spawn);
            BuildCamera(player.transform);
            BuildUi();

            var perf = new GameObject("_Rendimiento");
            perf.AddComponent<MobilePerformanceManager>();

            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene, ScenePath);
            AddSceneToBuild(ScenePath);
            return player;
        }

        // ───────────── Iluminación y atmósfera ─────────────

        private static void BuildLightingAndAtmosphere()
        {
            var sunObject = new GameObject("Sol");
            var sun = sunObject.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(1f, 0.95f, 0.84f);
            sun.intensity = 1.4f;
            sun.shadows = LightShadows.Soft;
            sun.shadowStrength = 0.85f;
            sunObject.transform.rotation = Quaternion.Euler(42f, -35f, 0f);
            RenderSettings.sun = sun;

            // Niebla lineal: barata y oculta el recorte del plano lejano de la cámara.
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = new Color(0.62f, 0.72f, 0.8f);
            RenderSettings.fogStartDistance = 60f;
            RenderSettings.fogEndDistance = 380f;

            // Cielo procedural por defecto (más adelante: skybox HDRI + ciclo día/noche).
            if (RenderSettings.skybox == null)
            {
                RenderSettings.skybox = AssetDatabase.GetBuiltinExtraResource<Material>("Default-Skybox.mat");
            }
            RenderSettings.ambientMode = AmbientMode.Skybox;
        }

        private static void BuildPostProcessing()
        {
            string profilePath = SettingsFolder + "/PostProcesado_Movil.asset";
            var profile = AssetDatabase.LoadAssetAtPath<VolumeProfile>(profilePath);
            if (profile == null)
            {
                profile = ScriptableObject.CreateInstance<VolumeProfile>();
                AssetDatabase.CreateAsset(profile, profilePath);

                // Solo efectos baratos en móvil: tonemapping, ajuste de color y viñeta.
                var tonemapping = profile.Add<Tonemapping>(true);
                tonemapping.mode.Override(TonemappingMode.ACES);

                var colorAdjustments = profile.Add<ColorAdjustments>(true);
                colorAdjustments.postExposure.Override(0.25f);
                colorAdjustments.contrast.Override(12f);
                colorAdjustments.saturation.Override(8f);

                var vignette = profile.Add<Vignette>(true);
                vignette.intensity.Override(0.22f);
                vignette.smoothness.Override(0.4f);

                // Los componentes del perfil deben guardarse como sub-assets.
                foreach (VolumeComponent component in profile.components)
                {
                    component.hideFlags = HideFlags.HideInInspector | HideFlags.HideInHierarchy;
                    AssetDatabase.AddObjectToAsset(component, profile);
                }
                EditorUtility.SetDirty(profile);
                AssetDatabase.SaveAssets();
            }

            var volumeObject = new GameObject("PostProcesado_Global");
            var volume = volumeObject.AddComponent<Volume>();
            volume.isGlobal = true;
            volume.sharedProfile = profile;
        }

        // ───────────── Mundo de prueba ─────────────

        private static void BuildWorld()
        {
            Material groundMat = GetOrCreateMaterial("Suelo_Hierba", new Color(0.33f, 0.45f, 0.22f), 0.15f);
            Material rockMat = GetOrCreateMaterial("Roca", new Color(0.45f, 0.43f, 0.4f), 0.25f);
            Material woodMat = GetOrCreateMaterial("Madera", new Color(0.36f, 0.24f, 0.14f), 0.2f);
            Material leavesMat = GetOrCreateMaterial("Hojas", new Color(0.18f, 0.38f, 0.14f), 0.1f);
            Material waterMat = GetOrCreateMaterial("Agua_Temporal", new Color(0.12f, 0.35f, 0.5f), 0.95f);
            Material berryMat = GetOrCreateMaterial("Arbusto_Bayas", new Color(0.45f, 0.12f, 0.25f), 0.3f);
            Material dinoMat = GetOrCreateMaterial("Dino_Parasaurio", new Color(0.55f, 0.5f, 0.32f), 0.35f);
            Material raptorMat = GetOrCreateMaterial("Dino_Raptor", new Color(0.35f, 0.3f, 0.25f), 0.35f);
            Material snowMat = GetOrCreateMaterial("Nieve", new Color(0.92f, 0.95f, 1f), 0.6f);
            Material fireMat = GetOrCreateMaterial("Fuego", new Color(1f, 0.45f, 0.1f), 0.0f, new Color(4f, 1.6f, 0.3f));

            var world = new GameObject("Mundo").transform;

            // Suelo 300 × 300 m
            GameObject ground = CreatePrimitive(PrimitiveType.Plane, "Suelo", world, Vector3.zero, Vector3.zero, new Vector3(30f, 1f, 30f), groundMat);
            MarkStatic(ground);

            // Rocas para probar la colisión de la cámara (semilla fija = siempre igual).
            var random = new System.Random(42);
            for (int i = 0; i < 12; i++)
            {
                float angle = (float)(random.NextDouble() * Mathf.PI * 2.0);
                float radius = 14f + (float)random.NextDouble() * 30f;
                float size = 1f + (float)random.NextDouble() * 2.5f;
                var position = new Vector3(Mathf.Cos(angle) * radius, size * 0.35f, Mathf.Sin(angle) * radius);
                var rotation = new Vector3((float)random.NextDouble() * 30f, (float)random.NextDouble() * 360f, (float)random.NextDouble() * 30f);
                GameObject rock = CreatePrimitive(PrimitiveType.Cube, "Roca_" + i, world, position, rotation, new Vector3(size, size * 0.8f, size * 1.2f), rockMat);
                MarkStatic(rock);
            }

            // Árboles de marcador de posición (se sustituirán por vegetación con LOD + GPU Instancing).
            for (int i = 0; i < 10; i++)
            {
                float angle = i / 10f * Mathf.PI * 2f + 0.3f;
                float radius = 22f + (i % 3) * 7f;
                var basePosition = new Vector3(Mathf.Cos(angle) * radius, 0f, Mathf.Sin(angle) * radius);
                var tree = new GameObject("Arbol_" + i).transform;
                tree.SetParent(world, false);
                tree.localPosition = basePosition;
                CreatePrimitive(PrimitiveType.Cylinder, "Tronco", tree, new Vector3(0f, 2.5f, 0f), Vector3.zero, new Vector3(0.5f, 2.5f, 0.5f), woodMat);
                GameObject crown = CreatePrimitive(PrimitiveType.Sphere, "Copa", tree, new Vector3(0f, 5.8f, 0f), Vector3.zero, new Vector3(3.5f, 3f, 3.5f), leavesMat);
                Object.DestroyImmediate(crown.GetComponent<Collider>());
                MarkStatic(tree.gameObject);
            }

            // Rampa (pendiente caminable) y túnel bajo (solo se pasa agachado).
            GameObject ramp = CreatePrimitive(PrimitiveType.Cube, "Rampa", world, new Vector3(-12f, 1.2f, 10f), new Vector3(-15f, 0f, 0f), new Vector3(5f, 0.4f, 10f), rockMat);
            MarkStatic(ramp);
            var tunnel = new GameObject("Tunel_Agacharse").transform;
            tunnel.SetParent(world, false);
            tunnel.localPosition = new Vector3(10f, 0f, -10f);
            CreatePrimitive(PrimitiveType.Cube, "Pared_Izq", tunnel, new Vector3(-1.25f, 0.7f, 0f), Vector3.zero, new Vector3(0.5f, 1.4f, 6f), rockMat);
            CreatePrimitive(PrimitiveType.Cube, "Pared_Der", tunnel, new Vector3(1.25f, 0.7f, 0f), Vector3.zero, new Vector3(0.5f, 1.4f, 6f), rockMat);
            CreatePrimitive(PrimitiveType.Cube, "Techo", tunnel, new Vector3(0f, 1.55f, 0f), Vector3.zero, new Vector3(3f, 0.3f, 6f), rockMat);
            MarkStatic(tunnel.gameObject);

            // Charca de agua (beber infinito).
            GameObject pond = CreatePrimitive(PrimitiveType.Cylinder, "Charca_Agua", world, new Vector3(8f, 0.02f, 6f), Vector3.zero, new Vector3(6f, 0.03f, 6f), waterMat);
            ReplaceWithBoxCollider(pond);
            pond.AddComponent<ConsumableSource>().Configure(ConsumableSource.ConsumableType.Agua, "Agua dulce", 25f, -1, 0f);

            // Arbustos de bayas (3 usos, reaparecen a los 60 s).
            Vector3[] bushPositions = { new Vector3(-6f, 0.55f, 5f), new Vector3(-8f, 0.55f, 8f), new Vector3(-4f, 0.55f, 9f) };
            for (int i = 0; i < bushPositions.Length; i++)
            {
                GameObject bush = CreatePrimitive(PrimitiveType.Sphere, "Arbusto_Bayas_" + i, world, bushPositions[i], Vector3.zero, new Vector3(1.3f, 1.1f, 1.3f), berryMat);
                bush.AddComponent<ConsumableSource>().Configure(ConsumableSource.ConsumableType.Comida, "Bayas", 15f, 3, 60f);
            }

            // Dinosaurios de marcador de posición.
            BuildDinoPlaceholder(world, "Dino_Parasaurio", new Vector3(0f, 0f, 18f), 1.6f, dinoMat)
                .AddComponent<DinoInfoTarget>().Configure("Parasaurio", 8, DinoInfoTarget.Temperament.Pacifico);
            BuildDinoPlaceholder(world, "Dino_Raptor", new Vector3(-15f, 0f, -12f), 0.8f, raptorMat)
                .AddComponent<DinoInfoTarget>().Configure("Raptor", 12, DinoInfoTarget.Temperament.Agresivo);

            // Hoguera: zona de calor + luz puntual sin sombras (barata).
            var campfire = new GameObject("Hoguera").transform;
            campfire.SetParent(world, false);
            campfire.localPosition = new Vector3(-5f, 0f, -5f);
            CreatePrimitive(PrimitiveType.Cube, "Troncos", campfire, new Vector3(0f, 0.15f, 0f), new Vector3(0f, 45f, 0f), new Vector3(0.9f, 0.3f, 0.9f), woodMat);
            GameObject flame = CreatePrimitive(PrimitiveType.Sphere, "Llama", campfire, new Vector3(0f, 0.55f, 0f), Vector3.zero, new Vector3(0.5f, 0.7f, 0.5f), fireMat);
            Object.DestroyImmediate(flame.GetComponent<Collider>());
            var fireLight = new GameObject("Luz_Fuego").AddComponent<Light>();
            fireLight.transform.SetParent(campfire, false);
            fireLight.transform.localPosition = new Vector3(0f, 1f, 0f);
            fireLight.type = LightType.Point;
            fireLight.color = new Color(1f, 0.6f, 0.25f);
            fireLight.range = 8f;
            fireLight.intensity = 3f;
            fireLight.shadows = LightShadows.None;
            campfire.gameObject.AddComponent<TemperatureZone>().Configure(22f, 7f, 2.5f);

            // Zona nevada: zona de frío para probar la hipotermia.
            var snowZone = new GameObject("Zona_Nevada").transform;
            snowZone.SetParent(world, false);
            snowZone.localPosition = new Vector3(40f, 0f, 0f);
            GameObject snowGround = CreatePrimitive(PrimitiveType.Cube, "Suelo_Nieve", snowZone, new Vector3(0f, 0.02f, 0f), Vector3.zero, new Vector3(26f, 0.04f, 26f), snowMat);
            MarkStatic(snowGround);
            snowZone.gameObject.AddComponent<TemperatureZone>().Configure(-30f, 16f, 10f);
        }

        private static GameObject BuildDinoPlaceholder(Transform parent, string name, Vector3 position, float scale, Material material)
        {
            var root = new GameObject(name).transform;
            root.SetParent(parent, false);
            root.localPosition = position;
            root.localRotation = Quaternion.Euler(0f, 160f, 0f);

            CreatePrimitive(PrimitiveType.Capsule, "Cuerpo", root, new Vector3(0f, 1.6f, 0f) * scale, new Vector3(90f, 0f, 0f), new Vector3(1.4f, 1.6f, 1.4f) * scale, material);
            CreatePrimitive(PrimitiveType.Cube, "Cuello", root, new Vector3(0f, 2.6f, 1.6f) * scale, new Vector3(35f, 0f, 0f), new Vector3(0.45f, 1.6f, 0.45f) * scale, material);
            CreatePrimitive(PrimitiveType.Cube, "Cabeza", root, new Vector3(0f, 3.3f, 2.2f) * scale, Vector3.zero, new Vector3(0.5f, 0.5f, 0.9f) * scale, material);
            CreatePrimitive(PrimitiveType.Cube, "Cola", root, new Vector3(0f, 1.7f, -2.2f) * scale, new Vector3(15f, 0f, 0f), new Vector3(0.35f, 0.35f, 2.2f) * scale, material);
            for (int i = 0; i < 2; i++)
            {
                float side = i == 0 ? -0.45f : 0.45f;
                CreatePrimitive(PrimitiveType.Cube, "Pata_" + i, root, new Vector3(side, 0.55f, 0f) * scale, Vector3.zero, new Vector3(0.35f, 1.1f, 0.45f) * scale, material);
            }
            return root.gameObject;
        }

        private static Transform BuildSpawnPoint()
        {
            var spawn = new GameObject("PuntoReaparicion").transform;
            spawn.position = new Vector3(0f, 0.1f, 0f);
            return spawn;
        }

        // ───────────── Jugador ─────────────

        private static GameObject BuildPlayer(Transform spawn)
        {
            Material playerMat = GetOrCreateMaterial("Jugador", new Color(0.2f, 0.45f, 0.75f), 0.4f);
            Material visorMat = GetOrCreateMaterial("Jugador_Visor", new Color(0.08f, 0.08f, 0.1f), 0.8f);

            var player = new GameObject("Jugador");
            player.transform.SetPositionAndRotation(spawn.position, spawn.rotation);

            var controller = player.AddComponent<CharacterController>();
            controller.height = 1.8f;
            controller.radius = 0.35f;
            controller.center = new Vector3(0f, 0.9f, 0f);
            controller.stepOffset = 0.4f;
            controller.slopeLimit = 45f;
            controller.skinWidth = 0.04f;
            controller.minMoveDistance = 0f;

            player.AddComponent<SurvivalStats>();
            player.AddComponent<PlayerController>().SetSpawnPoint(spawn);
            player.AddComponent<PlayerInteractor>();

            // Cuerpo visual (sin collider: ya colisiona el CharacterController).
            GameObject body = CreatePrimitive(PrimitiveType.Capsule, "Cuerpo", player.transform, new Vector3(0f, 0.9f, 0f), Vector3.zero, new Vector3(0.7f, 0.9f, 0.7f), playerMat);
            Object.DestroyImmediate(body.GetComponent<Collider>());
            GameObject visor = CreatePrimitive(PrimitiveType.Cube, "Visor", player.transform, new Vector3(0f, 1.5f, 0.28f), Vector3.zero, new Vector3(0.45f, 0.14f, 0.2f), visorMat);
            Object.DestroyImmediate(visor.GetComponent<Collider>());

            // Capa "Ignore Raycast": la cámara y el punto de mira ignoran al jugador.
            SetLayerRecursively(player, IgnoreRaycastLayer);
            return player;
        }

        private static void BuildCamera(Transform player)
        {
            var cameraObject = new GameObject("Main Camera");
            cameraObject.tag = "MainCamera";
            cameraObject.transform.position = player.position + new Vector3(0f, 2f, -4f);

            var cam = cameraObject.AddComponent<Camera>();
            cam.nearClipPlane = 0.1f;
            cam.farClipPlane = 400f; // Junto con la niebla, reduce mucho lo que hay que dibujar.
            cam.fieldOfView = 60f;
            cameraObject.AddComponent<AudioListener>();

            var cameraData = cam.GetUniversalAdditionalCameraData();
            cameraData.renderPostProcessing = true;
            cameraData.antialiasing = AntialiasingMode.None; // Usamos MSAA 2x del asset de URP

            cameraObject.AddComponent<PlayerCameraController>();
        }

        // ───────────── Interfaz táctil y HUD ─────────────

        private static void BuildUi()
        {
            Sprite white = GetOrCreateSprite("Blanco", false);
            Sprite circle = GetOrCreateSprite("Circulo", true);
            Font font = GetDefaultFont();

            // EventSystem compatible con el sistema de entrada activo.
            var eventSystemObject = new GameObject("EventSystem");
            var eventSystem = eventSystemObject.AddComponent<EventSystem>();
            eventSystem.pixelDragThreshold = 4;
#if ENABLE_INPUT_SYSTEM
            eventSystemObject.AddComponent<UnityEngine.InputSystem.UI.InputSystemUIInputModule>();
#else
            eventSystemObject.AddComponent<StandaloneInputModule>();
#endif

            // Canvas
            var canvasObject = new GameObject("Canvas_HUD");
            canvasObject.layer = UiLayer;
            var canvas = canvasObject.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = canvasObject.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1920f, 1080f);
            scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.MatchWidthOrHeight;
            scaler.matchWidthOrHeight = 1f; // Horizontal: escalamos por altura.
            canvasObject.AddComponent<GraphicRaycaster>();
            Transform root = canvasObject.transform;

            // 1) Zona de cámara (mitad derecha). Va primero = queda DETRÁS de los botones.
            RectTransform lookArea = CreateUiObject("Zona_Camara", root);
            SetRect(lookArea, new Vector2(0.5f, 0f), new Vector2(1f, 1f), new Vector2(0.5f, 0.5f), Vector2.zero, Vector2.zero);
            AddImage(lookArea, null, new Color(0f, 0f, 0f, 0f), true);
            lookArea.gameObject.AddComponent<TouchLookArea>();

            // 2) Joystick flotante (zona inferior izquierda).
            RectTransform joystickZone = CreateUiObject("Zona_Joystick", root);
            SetRect(joystickZone, new Vector2(0f, 0f), new Vector2(0.45f, 0.65f), new Vector2(0.5f, 0.5f), Vector2.zero, Vector2.zero);
            AddImage(joystickZone, null, new Color(0f, 0f, 0f, 0f), true);
            RectTransform joystickBackground = CreateUiObject("Fondo", joystickZone);
            SetRect(joystickBackground, Vector2.zero, Vector2.zero, new Vector2(0.5f, 0.5f), new Vector2(260f, 250f), new Vector2(280f, 280f));
            AddImage(joystickBackground, circle, new Color(1f, 1f, 1f, 0.25f), false);
            RectTransform joystickHandle = CreateUiObject("Mando", joystickBackground);
            SetRect(joystickHandle, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(120f, 120f));
            AddImage(joystickHandle, circle, new Color(1f, 1f, 1f, 0.8f), false);
            joystickZone.gameObject.AddComponent<VirtualJoystick>().Configure(joystickBackground, joystickHandle, true);

            // 3) Botones de acción (esquina inferior derecha).
            var bottomRight = new Vector2(1f, 0f);
            var topRight = new Vector2(1f, 1f);
            CreateMobileButton(root, "Btn_Saltar", "SALTAR", MobileAction.Saltar, false, bottomRight, new Vector2(-170f, 170f), 190f, circle, font);
            CreateMobileButton(root, "Btn_Agacharse", "AGACHAR", MobileAction.Agacharse, false, bottomRight, new Vector2(-390f, 110f), 140f, circle, font);
            CreateMobileButton(root, "Btn_Correr", "CORRER", MobileAction.Correr, true, bottomRight, new Vector2(-150f, 400f), 140f, circle, font);
            CreateMobileButton(root, "Btn_Interactuar", "USAR", MobileAction.Interactuar, false, bottomRight, new Vector2(-370f, 320f), 150f, circle, font);
            CreateMobileButton(root, "Btn_Camara", "1ª/3ª", MobileAction.CambiarCamara, false, topRight, new Vector2(-90f, -90f), 110f, circle, font);

            // 4) Punto de mira.
            RectTransform crosshair = CreateUiObject("Punto_Mira", root);
            SetRect(crosshair, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(10f, 10f));
            AddImage(crosshair, circle, new Color(1f, 1f, 1f, 0.85f), false);

            // 5) Barras de estadísticas (arriba a la izquierda).
            RectTransform statsPanel = CreateUiObject("Panel_Stats", root);
            SetRect(statsPanel, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(30f, -30f), new Vector2(430f, 200f));
            CreateStatBar(statsPanel, StatKind.Salud, 0, new Color(0.85f, 0.25f, 0.25f), white, font);
            CreateStatBar(statsPanel, StatKind.Estamina, 1, new Color(0.95f, 0.8f, 0.25f), white, font);
            CreateStatBar(statsPanel, StatKind.Hambre, 2, new Color(0.85f, 0.55f, 0.2f), white, font);
            CreateStatBar(statsPanel, StatKind.Sed, 3, new Color(0.25f, 0.6f, 0.95f), white, font);
            CreateStatBar(statsPanel, StatKind.Temperatura, 4, new Color(0.35f, 0.85f, 0.4f), white, font);

            // 6) Texto de interacción (debajo del punto de mira) y avisos (arriba al centro).
            RectTransform prompt = CreateUiObject("Texto_Interaccion", root);
            SetRect(prompt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 1f), new Vector2(0f, -40f), new Vector2(900f, 60f));
            Text promptText = AddText(prompt, string.Empty, 34, TextAnchor.UpperCenter, Color.white, font);
            AddShadow(promptText.gameObject);

            RectTransform notification = CreateUiObject("Texto_Avisos", root);
            SetRect(notification, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -40f), new Vector2(1000f, 60f));
            Text notificationText = AddText(notification, string.Empty, 36, TextAnchor.UpperCenter, new Color(1f, 0.92f, 0.6f), font);
            AddShadow(notificationText.gameObject);

            // 7) Panel de muerte (el último = queda por encima de todo).
            RectTransform deathPanel = CreateUiObject("Panel_Muerte", root);
            SetRect(deathPanel, Vector2.zero, Vector2.one, new Vector2(0.5f, 0.5f), Vector2.zero, Vector2.zero);
            AddImage(deathPanel, null, new Color(0.25f, 0f, 0f, 0.75f), true);
            RectTransform deathTitle = CreateUiObject("Titulo", deathPanel);
            SetRect(deathTitle, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, 120f), new Vector2(1000f, 120f));
            AddText(deathTitle, "HAS MUERTO", 90, TextAnchor.MiddleCenter, Color.white, font);
            RectTransform respawnRect = CreateUiObject("Btn_Reaparecer", deathPanel);
            SetRect(respawnRect, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -60f), new Vector2(460f, 120f));
            Image respawnImage = AddImage(respawnRect, white, new Color(0.9f, 0.9f, 0.9f, 0.95f), true);
            var respawnButton = respawnRect.gameObject.AddComponent<Button>();
            respawnButton.targetGraphic = respawnImage;
            RectTransform respawnLabel = CreateUiObject("Texto", respawnRect);
            SetRect(respawnLabel, Vector2.zero, Vector2.one, new Vector2(0.5f, 0.5f), Vector2.zero, Vector2.zero);
            AddText(respawnLabel, "REAPARECER", 44, TextAnchor.MiddleCenter, new Color(0.15f, 0.1f, 0.1f), font);
            deathPanel.gameObject.SetActive(false);

            // 8) Controladores de entrada y HUD.
            canvasObject.AddComponent<MobileInputProvider>();
            canvasObject.AddComponent<SurvivalHUD>().Configure(promptText, notificationText, deathPanel.gameObject, respawnButton);
        }

        private static void CreateMobileButton(Transform parent, string name, string label, MobileAction action, bool toggle,
            Vector2 anchor, Vector2 position, float size, Sprite circle, Font font)
        {
            RectTransform rect = CreateUiObject(name, parent);
            SetRect(rect, anchor, anchor, new Vector2(0.5f, 0.5f), position, new Vector2(size, size));
            AddImage(rect, circle, new Color(1f, 1f, 1f, 0.35f), true);
            rect.gameObject.AddComponent<MobileButton>().Configure(action, toggle);

            RectTransform labelRect = CreateUiObject("Texto", rect);
            SetRect(labelRect, Vector2.zero, Vector2.one, new Vector2(0.5f, 0.5f), Vector2.zero, Vector2.zero);
            Text text = AddText(labelRect, label, Mathf.RoundToInt(size * 0.17f), TextAnchor.MiddleCenter, Color.white, font);
            AddShadow(text.gameObject);
        }

        private static void CreateStatBar(Transform parent, StatKind kind, int index, Color color, Sprite white, Font font)
        {
            RectTransform bar = CreateUiObject("Barra_" + kind, parent);
            SetRect(bar, new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, 1f), new Vector2(0f, -index * 40f), new Vector2(430f, 32f));
            AddImage(bar, white, new Color(0f, 0f, 0f, 0.55f), false);

            RectTransform fill = CreateUiObject("Relleno", bar);
            SetRect(fill, Vector2.zero, Vector2.one, new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(-6f, -6f));
            Image fillImage = AddImage(fill, white, color, false);
            fillImage.type = Image.Type.Filled;
            fillImage.fillMethod = Image.FillMethod.Horizontal;
            fillImage.fillOrigin = (int)Image.OriginHorizontal.Left;
            fillImage.fillAmount = 1f;

            RectTransform label = CreateUiObject("Texto", bar);
            SetRect(label, Vector2.zero, Vector2.one, new Vector2(0.5f, 0.5f), new Vector2(10f, 0f), new Vector2(-20f, 0f));
            Text text = AddText(label, kind.ToString(), 20, TextAnchor.MiddleLeft, Color.white, font);
            AddShadow(text.gameObject);

            bar.gameObject.AddComponent<StatBarUI>().Configure(kind, fillImage, text, color);
        }

        // ───────────── Utilidades de UI ─────────────

        private static RectTransform CreateUiObject(string name, Transform parent)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.layer = UiLayer;
            go.transform.SetParent(parent, false);
            return (RectTransform)go.transform;
        }

        private static void SetRect(RectTransform rect, Vector2 anchorMin, Vector2 anchorMax, Vector2 pivot, Vector2 anchoredPosition, Vector2 sizeDelta)
        {
            rect.anchorMin = anchorMin;
            rect.anchorMax = anchorMax;
            rect.pivot = pivot;
            rect.anchoredPosition = anchoredPosition;
            rect.sizeDelta = sizeDelta;
        }

        private static Image AddImage(RectTransform rect, Sprite sprite, Color color, bool raycastTarget)
        {
            var image = rect.gameObject.AddComponent<Image>();
            image.sprite = sprite;
            image.color = color;
            image.raycastTarget = raycastTarget;
            return image;
        }

        private static Text AddText(RectTransform rect, string content, int fontSize, TextAnchor alignment, Color color, Font font)
        {
            var text = rect.gameObject.AddComponent<Text>();
            text.text = content;
            text.font = font;
            text.fontSize = fontSize;
            text.fontStyle = FontStyle.Bold;
            text.alignment = alignment;
            text.color = color;
            text.raycastTarget = false;
            text.horizontalOverflow = HorizontalWrapMode.Overflow;
            text.verticalOverflow = VerticalWrapMode.Overflow;
            return text;
        }

        private static void AddShadow(GameObject target)
        {
            var shadow = target.AddComponent<Shadow>();
            shadow.effectColor = new Color(0f, 0f, 0f, 0.8f);
            shadow.effectDistance = new Vector2(2f, -2f);
        }

        private static Font GetDefaultFont()
        {
            // Unity 2022.2+ usa LegacyRuntime.ttf; versiones anteriores, Arial.ttf.
            Font font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            if (font == null)
            {
                font = Resources.GetBuiltinResource<Font>("Arial.ttf");
            }
            return font;
        }

        /// <summary>Genera (una sola vez) un sprite blanco o circular como PNG dentro del proyecto.</summary>
        private static Sprite GetOrCreateSprite(string name, bool circle)
        {
            string path = UiArtFolder + "/" + name + ".png";
            var existing = AssetDatabase.LoadAssetAtPath<Sprite>(path);
            if (existing != null)
            {
                return existing;
            }

            int size = circle ? 128 : 8;
            var texture = new Texture2D(size, size, TextureFormat.RGBA32, false);
            var pixels = new Color32[size * size];
            float center = (size - 1) * 0.5f;
            float radius = size * 0.5f - 1f;
            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    byte alpha = 255;
                    if (circle)
                    {
                        float distance = Mathf.Sqrt((x - center) * (x - center) + (y - center) * (y - center));
                        alpha = (byte)(Mathf.Clamp01(radius - distance + 0.5f) * 255f); // Borde suavizado
                    }
                    pixels[y * size + x] = new Color32(255, 255, 255, alpha);
                }
            }
            texture.SetPixels32(pixels);
            texture.Apply();
            File.WriteAllBytes(path, texture.EncodeToPNG());
            Object.DestroyImmediate(texture);

            AssetDatabase.ImportAsset(path);
            var importer = (TextureImporter)AssetImporter.GetAtPath(path);
            importer.textureType = TextureImporterType.Sprite;
            importer.spriteImportMode = SpriteImportMode.Single;
            importer.alphaIsTransparency = true;
            importer.mipmapEnabled = false;
            importer.SaveAndReimport();

            return AssetDatabase.LoadAssetAtPath<Sprite>(path);
        }

        // ───────────── Utilidades de escena ─────────────

        private static GameObject CreatePrimitive(PrimitiveType type, string name, Transform parent, Vector3 localPosition,
            Vector3 localEuler, Vector3 localScale, Material material)
        {
            GameObject go = GameObject.CreatePrimitive(type);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPosition;
            go.transform.localRotation = Quaternion.Euler(localEuler);
            go.transform.localScale = localScale;
            if (material != null)
            {
                go.GetComponent<Renderer>().sharedMaterial = material;
            }
            return go;
        }

        /// <summary>Un cilindro aplastado tiene un CapsuleCollider esférico enorme: lo cambiamos por una caja.</summary>
        private static void ReplaceWithBoxCollider(GameObject go)
        {
            Collider existing = go.GetComponent<Collider>();
            if (existing != null)
            {
                Object.DestroyImmediate(existing);
            }
            var box = go.AddComponent<BoxCollider>();
            box.size = new Vector3(1f, 2f, 1f); // Malla del cilindro: 1 de diámetro, 2 de alto (en local)
        }

        private static Material GetOrCreateMaterial(string name, Color color, float smoothness, Color? emission = null)
        {
            string path = MaterialsFolder + "/" + name + ".mat";
            var existing = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (existing != null)
            {
                return existing;
            }

            Shader shader = Shader.Find("Universal Render Pipeline/Lit");
            if (shader == null)
            {
                Debug.LogWarning("[DinoIsla] No se encontró el shader URP/Lit. ¿El proyecto usa URP?");
                shader = Shader.Find("Standard");
            }

            var material = new Material(shader) { name = name, enableInstancing = true };
            if (material.HasProperty("_BaseColor")) material.SetColor("_BaseColor", color);
            if (material.HasProperty("_Color")) material.SetColor("_Color", color);
            if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", smoothness);
            if (emission.HasValue && material.HasProperty("_EmissionColor"))
            {
                material.EnableKeyword("_EMISSION");
                material.SetColor("_EmissionColor", emission.Value);
                material.globalIlluminationFlags = MaterialGlobalIlluminationFlags.None;
            }

            AssetDatabase.CreateAsset(material, path);
            return material;
        }

        private static void MarkStatic(GameObject go)
        {
            const StaticEditorFlags flags = StaticEditorFlags.BatchingStatic | StaticEditorFlags.OccluderStatic |
                                            StaticEditorFlags.OccludeeStatic | StaticEditorFlags.ReflectionProbeStatic;
            foreach (Transform t in go.GetComponentsInChildren<Transform>(true))
            {
                GameObjectUtility.SetStaticEditorFlags(t.gameObject, flags);
            }
        }

        private static void SetLayerRecursively(GameObject go, int layer)
        {
            foreach (Transform t in go.GetComponentsInChildren<Transform>(true))
            {
                t.gameObject.layer = layer;
            }
        }

        /// <summary>Crea una carpeta del proyecto (y sus padres) si no existe.</summary>
        public static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path))
            {
                return;
            }
            string parent = Path.GetDirectoryName(path)?.Replace('\\', '/');
            string folderName = Path.GetFileName(path);
            if (!string.IsNullOrEmpty(parent) && !AssetDatabase.IsValidFolder(parent))
            {
                EnsureFolder(parent);
            }
            AssetDatabase.CreateFolder(parent, folderName);
        }

        private static void AddSceneToBuild(string path)
        {
            var scenes = new List<EditorBuildSettingsScene>(EditorBuildSettings.scenes);
            scenes.RemoveAll(s => s.path == path);
            scenes.Insert(0, new EditorBuildSettingsScene(path, true));
            EditorBuildSettings.scenes = scenes.ToArray();
        }
    }
}
