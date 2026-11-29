# Transporte HTTPS vigente

Desde la retirada del Certificate Pinning del 29 de noviembre de 2026, la app
usa `fetch` de React Native con la validación TLS estándar del sistema operativo:
cadena de confianza, vigencia y nombre del servidor. No instala un cliente OkHttp
propio, certificados, pines SHA-256 ni validadores TLS personalizados.

El origen de release sigue siendo `https://server-titanium.onrender.com`.
`config/transport-security.cjs` conserva las comprobaciones de identidad EAS,
perfiles oficiales y origen HTTPS; `app.config.js` las aplica al resolver Expo.
`app.json` y `eas.json` no requieren cambios: el plugin de red sigue siendo
necesario para bloquear HTTP y confiar únicamente en CAs del sistema en Android.

`plugins/with-network-security.cjs` genera Network Security Configuration sin
`pin-set`. Release bloquea todo tráfico en claro. Debug conserva exclusivamente
las excepciones locales existentes para Metro/desarrollo: `localhost`,
`127.0.0.1` y `10.0.2.2`; no permite HTTP remoto ni CAs de usuario. iOS conserva
su validación TLS predeterminada sin excepciones ATS. No se aceptan certificados
inválidos o autofirmados no confiables ni se desactiva la comprobación de hostname.

Los builds ya no dependen de capturas de certificados, vencimientos de evidencia,
rotaciones SPKI ni del hook `eas-build-post-install` anterior. El workflow manual
de producción conserva la comprobación HTTPS del backend y del contrato ARCO
antes de compilar. No se retiró ningún paquete npm: la implementación eliminada
usaba OkHttp ya incluido por React Native y módulos de Node; las dependencias y
`package-lock.json` permanecen intactos.

## Validación

```sh
npm run lint
npx tsc --noEmit
npm run test:unit -- --ci --runInBand
npm run test:integration -- --ci --runInBand
npm run test:acceptance -- --ci --runInBand
npm test -- --ci --runInBand --coverage
npx reassure --baseline
npx reassure --branch fix/remove-certificate-pinning
npx expo-doctor
npm audit
node scripts/eas-preview.cjs validate
node scripts/eas-production.cjs validate
node scripts/eas-production.cjs backend
node scripts/verify-android-release.cjs --profile production
node scripts/verify-android-release.cjs --profile preview
node scripts/verify-android-release.cjs --profile arco-release
```

La línea base de Reassure debe medirse sobre la referencia base y compararse con
esta rama usando el mismo entorno. Los prebuilds aislados verifican HTTP bloqueado,
CAs del sistema, ausencia de pin-set e inyección OkHttp, permisos y R8/shrink.
No ejecutan Gradle, EAS ni una prueba en dispositivo. Una conexión HTTPS desde
Node demuestra disponibilidad y TLS del backend desde ese equipo, no sustituye
la comprobación del binario instalado.

Las evidencias académicas `actividad6-*`, `certificate-pinning-alpha.md` y los
informes fechados de validaciones previas se conservan sin cambios. Sus capturas,
comandos y afirmaciones de pinning describen la implementación histórica; no son
instrucciones vigentes para compilar ni reactivar esa funcionalidad.

Referencias: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/),
[config plugins](https://docs.expo.dev/config-plugins/introduction/),
[BuildProperties SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/build-properties/).

## Reporte de retirada: 29 de noviembre de 2026

Rama local `fix/remove-certificate-pinning`, creada después de `git fetch origin develop`
desde `e75465827e56521a3e12e3e8556a06590bb586d6`. En la primera etapa de revisión
no se hicieron commits, push, PR, merge, compilaciones remotas ni publicaciones.
La etapa posterior autoriza commit y publicación únicamente de esta rama y
verificación de GitHub Actions. No se modificó el backend.

Archivos modificados:

| Archivo | Cambio |
| --- | --- |
| `app.config.js` | Carga la configuración de transporte sin captura SPKI. |
| `package.json` | Elimina el hook EAS exclusivo de pinning. |
| `plugins/with-network-security.cjs` | Conserva CAs del sistema y política HTTP; elimina pin-set e inyección Kotlin/OkHttp. |
| `scripts/eas-preview.cjs` | Obtiene el origen HTTPS de la configuración de transporte. |
| `scripts/eas-production.cjs` | Elimina la exigencia de evidencia SPKI y conserva los controles de producción y backend. |
| `scripts/verify-android-release.cjs` | Valida TLS estándar y ausencia de pinning en XML/código nativo generado; conserva los controles Android existentes. |
| `.github/workflows/eas-production.yml` | Elimina las dos verificaciones SPKI; conserva los preflights HTTPS/ARCO. |
| `tests/security/eas-production.test.ts` | Conserva la prueba de versionCode antes incluida en la suite de pinning. |
| `README.md` | Identifica y enlaza el transporte vigente. |
| `docs/optional-portrait-hardware.md` | Actualiza únicamente la instrucción operativa del validador que requería captura vigente. |

Archivos nuevos:

- `config/transport-security.cjs`: origen HTTPS, identidad y perfiles EAS.
- `tests/security/transport-security.test.ts`: regresiones de TLS, política HTTP y eliminación de requisitos de pinning.
- `docs/transport-security.md`: documentación vigente y este reporte.

Archivos eliminados:

- `config/alpha-pinning.cjs`.
- `config/alpha-pinning-public-chain.json`.
- `plugins/alpha-certificate-pinner.cjs`.
- `scripts/verify-alpha-pinning.cjs`.
- `tests/security/alpha-pinning.test.ts`.

Dependencias npm retiradas: **ninguna**. No había una dependencia dedicada al
pinning. No se actualizó ni eliminó OkHttp de React Native, `expo-build-properties`
ni otra biblioteca compartida. Las dependencias, overrides y lockfile permanecen
iguales a la base. No había variables de pinning en `app.json`, `eas.json`, los
workflows ni las claves del `.env` local; se eliminaron los controles exclusivos
de variantes de laboratorio del módulo anterior.

`app.json` y `eas.json` se revisaron y permanecen sin cambios. Tampoco se cambiaron
`src/`, permisos, R8, shrink, almacenamiento seguro, JWT, ARCO ni las evidencias
académicas históricas.

| Validación | Resultado |
| --- | --- |
| ESLint (`npm run lint`) | Aprobado, salida 0. |
| TypeScript (`npx tsc --noEmit`) | Aprobado, salida 0. |
| Unitarias | 77 suites, 804 pruebas aprobadas. |
| Integración | 22 suites, 225 pruebas aprobadas. |
| Aceptación | 7 suites, 29 pruebas aprobadas. |
| Regresión completa con cobertura | 99 suites, 1,029 pruebas aprobadas; líneas 85.41%, statements 83.41%, funciones 82.17%, ramas 80.94%. |
| Reassure 1.6.1 | Línea base aislada del commit base y rama actual: 3/3 escenarios en ambas; sin regresiones significativas de duración, cambios de renders ni errores/advertencias en el JSON de comparación. |
| Expo Doctor | **19/20**; salida 1 por versiones recomendadas más recientes en siete paquetes ya presentes en la base. |
| npm audit en línea | Aprobado; 0 vulnerabilidades. |
| Validación EAS preview y production | Aprobada sin invocar EAS remoto. |
| Android aislado | Aprobado en `production`, `preview`, `arco-release`, `development` y `arco-debug`. |
| TLS público | Cadena y hostname autorizados; TLS 1.3 contra el backend con verificación de certificados habilitada. |
| Cliente HTTP real de la app ejecutado en Node | GET `/health`: 200, `ok=true`; GET `/api/privacy/notice`: 200; rechaza HTTP remoto en modo release, sin leer credenciales. |
| Consulta anónima de cancelaciones | GET `/api/user/account-cancellation-requests`: 401. |
| Preflight completo de backend (`eas-production.cjs backend`) | **Falla**: `/health` y `/api/privacy/notice` devuelven 200, pero `/api/privacy/capabilities` devuelve 503. No es un fallo TLS. |
| Referencias activas y configuración residual | Ninguna implementación activa: quedan menciones históricas/documentales y aserciones que comprueban la ausencia de pinning. |

Expo Doctor recomienda `expo ~58.1.0`, `expo-crypto ~58.0.9`,
`expo-dev-client ~58.0.22`, `expo-image ~58.0.19`, `expo-router ~58.0.33`,
`expo-splash-screen ~58.0.15` y `jest-expo ~58.0.16`. No se aplicaron actualizaciones
para respetar el alcance solicitado. El preflight de producción seguirá rechazando
un backend cuyo contrato ARCO no esté disponible; ese control se conserva.

La comparación Reassure mantuvo los renders medios 1/3/1; la variabilidad ponderada
fue 18.7% en base y 21.0% en actual. La reducción medida de duración no se atribuye
a este cambio: el código de los componentes no cambió y son mediciones locales.

Los logs, JSON de Jest, audit y prebuilds se guardaron localmente en
`.expo/removal-validation/` (ignorado por Git). La comparación Reassure está en
`.reassure/output.json` y `.reassure/output.md`, también ignorados. La regresión
emitió un aviso transitorio de nombre de paquete duplicado mientras un prebuild
aislado conservaba su manifiesto npm temporal; el script lo eliminó al finalizar
y las 99 suites terminaron correctamente. La carpeta `.tmp/` preexistente se
conservó sin cambios.

HTTPS y TLS del backend funcionan sin depender de pines específicos. La política
Android generada conserva la confianza del sistema y bloquea HTTP en release.
No se generó ni instaló un APK/AAB: la negociación TLS desde un binario móvil y
el manifiesto final fusionado siguen pendientes de una validación posterior.

## Comparación final con origin/develop

Después de actualizar `origin/develop`, su referencia continúa en `e754658`.
Se extrajo una copia temporal intacta de ese commit, compartiendo los mismos
paquetes instalados para evitar diferencias de entorno. Se comprobó igualdad
exacta de `dependencies`, `devDependencies`, `overrides` y del lockfile.

Expo Doctor completo no puede resolver la configuración antigua de `develop`:
su captura SPKI del 23 de noviembre excede el límite de 24 horas. No se renovó
ni alteró esa evidencia. Para comparar exclusivamente las recomendaciones,
se ejecutó el comprobador `getVersionedDependenciesAsync` de Expo CLI sobre los
manifiestos originales y SDK 58 en ambas versiones, sin ejecutar la configuración
dinámica de pinning. Devolvió exactamente los mismos siete paquetes, versiones
instaladas y rangos recomendados enumerados arriba. El JSON de comparación está
en `.expo/removal-validation/expo-dependency-comparison.json`. No se actualizó
ningún paquete ni se excluyeron advertencias de Doctor.

Se ejecutó también `verifyBackend` exportado por cada versión con su `fetch` real:
ambas responden 200 en `/health` y `/api/privacy/notice`, y 503 en
`/api/privacy/capabilities`. El usuario confirmó que Neon agotó las horas de
procesamiento disponibles. El resultado preexistente no está causado por esta
retirada; el validador del contrato ARCO permanece igual.

El prebuild final de `production` pasó nuevamente: manifiesto con
`android:usesCleartextTraffic="false"`, referencia a la política XML con
`cleartextTrafficPermitted="false"` y `certificates src="system"`; sin pin-set,
CertificatePinner ni inyección de fábrica OkHttp en las fuentes generadas.
No se ejecutó Gradle ni se obtuvo el manifiesto fusionado de un binario.

La revisión de todos los archivos del diff confirma que las modificaciones se
limitan a retirar pinning, desacoplar sus validadores y actualizar sus pruebas
y documentación. `src/`, `app.json`, `eas.json`, `package-lock.json`, restricciones
de permisos, plugin de hardware, R8/shrink, SecureStore, JWT y ARCO conservan el
contenido de la base. Las únicas referencias técnicas restantes al pinning son
documentación histórica y comprobaciones negativas de ausencia.

El CI actual requiere un evento `pull_request` para ejecutar Reassure. Se usará
un PR en borrador hacia `develop` para las comprobaciones, sin merge ni auto-merge.
Los workflows de EAS siguen siendo manuales y no se ejecutan en esta tarea.

## APK preview y comprobación física posterior

Estos comandos quedan para una ejecución posterior; esta tarea no genera builds:

```powershell
git switch fix/remove-certificate-pinning
git pull --ff-only origin fix/remove-certificate-pinning
npm.cmd ci
node scripts/eas-preview.cjs validate
npx.cmd eas-cli@latest build --platform android --profile preview --freeze-credentials --wait
```

Descargar la APK desde el enlace de EAS y conservar su commit, build ID y hash.
Con un dispositivo Android conectado y depuración USB habilitada:

```powershell
Get-FileHash -Algorithm SHA256 .\titanium-preview.apk
adb devices
adb install -r .\titanium-preview.apk
adb shell am start -n com.titaniumsportgym.app/.MainActivity
```

Comprobar con una cuenta de prueba: inicio de sesión, persistencia segura de
sesión tras reiniciar, catálogo, membresías, QR con permiso de cámara y cierre
de sesión. Confirmar HTTPS al backend sin instalar CAs de proxy ni desactivar
TLS, y ausencia de fallos de pinning. Preview conserva ARCO desactivado según
su configuración existente; la prueba conectada de ARCO requiere un perfil
autorizado con ARCO y que Neon recupere su disponibilidad. Registrar dispositivo,
Android, commit, build ID y resultados; no registrar credenciales ni JWT.
