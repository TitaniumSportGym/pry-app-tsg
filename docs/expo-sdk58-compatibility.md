# Compatibilidad de Expo SDK 58 para producción

Validación del 29 de noviembre de 2026 en la rama local
`fix/expo-sdk58-compatibility`, creada desde `origin/develop` actualizado:
`fdc67ec3d7c481569e77f605837195a3c950a0a0`. Esa base ya contiene la retirada
de Certificate Pinning integrada mediante el PR #102.

## Versiones finales

| Paquete | Rango anterior | Rango final | Versión instalada y fijada en lockfile |
| --- | --- | --- | --- |
| expo | ~58.0.26 | ~58.1.0 | 58.1.0 |
| expo-crypto | ~58.0.8 | ~58.0.9 | 58.0.9 |
| expo-dev-client | ~58.0.21 | ~58.0.22 | 58.0.22 |
| expo-image | ~58.0.18 | ~58.0.19 | 58.0.19 |
| expo-router | ~58.0.32 | ~58.0.33 | 58.0.33 |
| expo-splash-screen | ~58.0.14 | ~58.0.15 | 58.0.15 |
| jest-expo | ~58.0.15 | ~58.0.16 | 58.0.16 |

Se usó `npx expo install` con versiones explícitas y npm como gestor.
`jest-expo` queda exclusivamente en `devDependencies`; se corrigió la duplicación
temporal que produjo la instalación conjunta antes de ejecutar las validaciones.
React, React Native, los demás rangos directos, scripts y overrides conservan
los valores de la base. No se agregaron dependencias directas.

La ejecución final de `npx expo install --fix --npm` devolvió
`Dependencies are up to date`. Los SHA-256 de `package.json` y
`package-lock.json` antes y después fueron idénticos: no amplió la actualización.

El lockfile contiene 27 cambios de versión: los siete paquetes solicitados y
20 resoluciones transitivas de su árbol de dependencias. Incluyen componentes
de Expo CLI, config plugins, Metro, Babel, módulos nativos y el launcher de
desarrollo. También cambia metadatos de cinco entradas sin cambiar su versión.
No se introdujeron resoluciones nuevas; Expo Router convirtió
`@react-native-masked-view/masked-view` en peer opcional y npm retiró esa resolución
transitiva, que no es una dependencia directa de la aplicación.

Se verificó que todos los cambios del lockfile pertenecen al árbol de los
paquetes actualizados. El informe detallado está en
`.expo/sdk58-compatibility/dependency-scope.json`. Los paquetes internos los
resolvió Expo/npm; no se añadieron overrides ni fijaciones transitivas nuevas.

## Resultados

| Validación | Resultado |
| --- | --- |
| `npm ci --include=dev` | Aprobado; instalación limpia de 1,320 paquetes y manifiestos sin cambios. |
| Consistencia del lockfile | Los rangos raíz coinciden con package.json y las siete versiones instaladas coinciden con las fijadas. |
| `npx expo install --check` | Aprobado: dependencias actualizadas. |
| `npx expo-doctor --verbose` | Aprobado: 20/20 comprobaciones; Doctor 1.21.9. |
| `npm audit` en línea | Aprobado: 0 vulnerabilidades. |
| ESLint | Aprobado, salida 0. |
| TypeScript | Aprobado, salida 0. |
| Unitarias | 77 suites, 804 pruebas aprobadas. |
| Integración | 22 suites, 225 pruebas aprobadas. |
| Aceptación simulada | 7 suites, 29 pruebas aprobadas. |
| Regresión completa con cobertura | 99 suites, 1,029 pruebas aprobadas; líneas 85.41%, statements 83.41%, funciones 82.17%, ramas 80.94%. |
| Reassure | 3/3 escenarios en base y actual; sin omisiones, regresiones de duración ni renders adicionales. |
| Android aislado | Aprobado en production, preview, arco-release, development y arco-debug. |
| Configuración EAS | Validadores preview y production aprobados; se conservan los cinco perfiles. |
| HTTPS/TLS | TLS 1.3 autorizado; cliente real de la app ejecutado desde Node recibe 200 en salud y aviso de privacidad y rechaza HTTP remoto en modo release. |
| Acceso anónimo a cancelaciones | GET devuelve 401. |
| Preflight del contrato ARCO desplegado | Falla conocida: capacidades devuelve 503 por agotamiento de horas de Neon; salud y aviso devuelven 200. |

Los resultados de npm ci, Expo, audit, Jest, Android y EAS se conservan en
`.expo/sdk58-compatibility/`, ignorado por Git. Las pruebas Jest no usan cuentas
reales; aceptación no equivale a ejecutar la APK en un dispositivo.

La línea base de Reassure se midió sobre el contenido de `origin/develop` antes
de instalar las nuevas dependencias. La comparación usa el árbol local actualizado,
identificado como `uncommitted-sdk58-compatibility`. Además de ejecutar Reassure,
se comprobó su evidencia con el validador estricto que ya existe en `main`,
copiado únicamente a la carpeta de artefactos ignorada. Confirmó las identidades
de ambas mediciones, todos los escenarios y muestras, y ausencia de regresiones.
Los renders medios permanecen 1/3/1 y la variabilidad ponderada pasa de 11.7% a
12.2%. Las diferencias locales de tiempo no se presentan como una mejora
demostrada en dispositivos.

## Seguridad y alcance

Solo se modifican `package.json`, `package-lock.json` y este informe. Se comparó
contra la base y se conservan sin cambios `src/`, `app.json`, `app.config.js`,
`eas.json`, `config/`, `plugins/`, `scripts/`, `tests/`, workflows y `vendor/`.

Los prebuilds verifican CAs del sistema, HTTP bloqueado en release, ausencia de
pin-set y CertificatePinner en código/XML generado, R8 y reducción de recursos,
los siete bloqueos de permisos y CAMERA/INTERNET. No se restauraron capturas,
pines, hooks ni módulos eliminados. SecureStore, JWT y la funcionalidad ARCO
conservan su implementación. Las evidencias académicas anteriores no se editaron.

No se añadieron exclusiones de Expo Doctor ni se deshabilitó la validación de
dependencias, TLS o contratos del backend. La corrección resuelve el bloqueo de
compatibilidad Expo; el preflight completo de producción seguirá rechazando el
503 de capacidades mientras Neon no recupere disponibilidad. No se omite ese
control para forzar la compilación.

Los prebuilds son inspecciones aisladas de configuración, sin Gradle ni binario
fusionado. No se ejecutó EAS Build ni Submit. No hay cambios de backend, commits,
push o merges en esta tarea; los cambios quedan locales para revisión.

Fuentes consultadas: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/),
[Expo CLI: instalación y validación](https://docs.expo.dev/more/expo-cli/#install)
y [actualización de SDK](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/).
