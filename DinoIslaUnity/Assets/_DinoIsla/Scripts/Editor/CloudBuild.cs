using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace DinoIsla.EditorTools
{
    /// <summary>
    /// Compilación automática del APK sin interfaz (GitHub Actions o línea de comandos):
    ///   Unity -batchmode -nographics -buildTarget Android -projectPath DinoIslaUnity
    ///         -executeMethod DinoIsla.EditorTools.CloudBuild.BuildAndroid -logFile -
    /// Hace lo mismo que los menús DinoIsla 1-2-3 y después genera Builds/DinoIsla3D.apk.
    /// </summary>
    public static class CloudBuild
    {
        private const string SettingsFolder = "Assets/_DinoIsla/Settings";
        private const string OutputPath = "Builds/DinoIsla3D.apk";

        public static void BuildAndroid()
        {
            int exitCode = 1;
            try
            {
                Debug.Log("[CloudBuild] 1/5 Comprobando URP…");
                EnsureUrpAssetAssigned();

                Debug.Log("[CloudBuild] 2/5 Player Settings de Android…");
                DinoIslaSetup.ApplyAndroidPlayerSettings();

                Debug.Log("[CloudBuild] 3/5 Optimizando URP…");
                DinoIslaSetup.ApplyUrpMobileSettings();

                Debug.Log("[CloudBuild] 4/5 Generando escena prototipo…");
                DinoIslaSetup.GeneratePrototypeScene();
                AssetDatabase.SaveAssets();

                Debug.Log("[CloudBuild] 5/5 Compilando APK…");
                Directory.CreateDirectory(Path.GetDirectoryName(OutputPath) ?? "Builds");
                EditorUserBuildSettings.buildAppBundle = false; // .apk instalable directamente (no .aab)

                var options = new BuildPlayerOptions
                {
                    scenes = new[] { DinoIslaSetup.PrototypeScenePath },
                    locationPathName = OutputPath,
                    target = BuildTarget.Android,
                    targetGroup = BuildTargetGroup.Android,
                    options = BuildOptions.None
                };

                BuildReport report = BuildPipeline.BuildPlayer(options);
                BuildSummary summary = report.summary;
                Debug.Log($"[CloudBuild] Resultado: {summary.result} · {summary.totalSize / (1024f * 1024f):0.0} MB · {summary.totalTime}");
                exitCode = summary.result == BuildResult.Succeeded ? 0 : 1;
            }
            catch (Exception exception)
            {
                Debug.LogException(exception);
                exitCode = 1;
            }
            finally
            {
                EditorApplication.Exit(exitCode);
            }
        }

        /// <summary>
        /// Un proyecto nuevo creado sin la plantilla URP no tiene pipeline asignado:
        /// creamos un asset URP + Universal Renderer y lo asignamos por defecto.
        /// </summary>
        private static void EnsureUrpAssetAssigned()
        {
            if (GraphicsSettings.defaultRenderPipeline is UniversalRenderPipelineAsset)
            {
                return;
            }

            DinoIslaSetup.EnsureFolder(SettingsFolder);
            string rendererPath = SettingsFolder + "/Mobile_Renderer.asset";
            string assetPath = SettingsFolder + "/Mobile_RPAsset.asset";

            var rendererData = AssetDatabase.LoadAssetAtPath<UniversalRendererData>(rendererPath);
            if (rendererData == null)
            {
                rendererData = ScriptableObject.CreateInstance<UniversalRendererData>();
                AssetDatabase.CreateAsset(rendererData, rendererPath);
            }

            var pipelineAsset = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(assetPath);
            if (pipelineAsset == null)
            {
                pipelineAsset = UniversalRenderPipelineAsset.Create(rendererData);
                AssetDatabase.CreateAsset(pipelineAsset, assetPath);
            }

            GraphicsSettings.defaultRenderPipeline = pipelineAsset;

            // Ningún nivel de calidad debe sobrescribir el pipeline con otro asset.
            int currentLevel = QualitySettings.GetQualityLevel();
            for (int i = 0; i < QualitySettings.names.Length; i++)
            {
                QualitySettings.SetQualityLevel(i, false);
                QualitySettings.renderPipeline = null;
            }
            QualitySettings.SetQualityLevel(currentLevel, false);

            AssetDatabase.SaveAssets();
            Debug.Log("[CloudBuild] Asset URP creado y asignado: " + assetPath);
        }
    }
}
