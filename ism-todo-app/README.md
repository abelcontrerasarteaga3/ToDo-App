# ISM Todo App — Guía para generar la carpeta Android

## Requisitos previos

Antes de ejecutar cualquier comando, asegúrate de tener instalado lo siguiente:

| Herramienta | Versión recomendada | Descarga |
|---|---|---|
| Node.js | 18 o superior | https://nodejs.org |
| npm | 9 o superior | Incluido con Node.js |
| Java JDK | 17 o superior | https://adoptium.net |
| Android Studio | Hedgehog o superior | https://developer.android.com/studio |
| Android SDK | API 33 o superior | Instalar desde Android Studio |

---

## Desarrollo (modo debug)

### Paso 1 — Instalar dependencias

```bash
cd ism-todo-app
npm install
```

### Paso 2 — Compilar la aplicación web

```bash
npm run build
```

> Genera la carpeta `www/` usando `environment.ts` (apiUrl: `http://localhost:8000/api`).

> ⚠️ Si la carpeta `android/` ya existe y ves el error `capacitor.settings.gradle does not exist`, ejecuta directamente `npx cap sync android` — este comando también copia los assets y regenera los archivos faltantes.

### Paso 3 — Verificar si la carpeta Android ya existe

Antes de continuar, revisa si la carpeta `android/` ya existe en la raíz del proyecto:

- **Si NO existe** → ejecuta el Paso 4 para crearla
- **Si YA existe** → salta directo al Paso 5

### Paso 4 — Agregar la plataforma Android (solo si no existe)

```bash
npx cap add android
```

> Este comando crea la carpeta `android/` con toda la estructura nativa. Solo se ejecuta **una vez**.

### Paso 5 — Sincronizar el proyecto

```bash
npx cap sync android
```

> Copia los archivos de `www/` al proyecto Android, registra los plugins nativos y genera `capacitor.settings.gradle`. **Debe ejecutarse siempre** que hagas cambios en el código web.

### Paso 6 — Abrir en Android Studio

```bash
npx cap open android
```

### Paso 7 — Ejecutar en dispositivo o emulador

Desde Android Studio:

1. Conecta un dispositivo Android con **Depuración USB activada**, o crea un emulador desde `Device Manager`
2. Selecciona el dispositivo en la barra superior
3. Presiona **Run ▶** o usa `Shift + F10`

---

## Producción (APK / AAB para distribución)

### Paso 1 — Configurar la URL del servidor real

Edita el archivo `src/environments/environment.prod.ts` y coloca la URL de tu backend en producción:

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://tu-dominio.com/api'  // ← reemplaza con tu URL real
};
```

### Paso 2 — Compilar en modo producción

```bash
npm run build -- --configuration production
```

> Usa `environment.prod.ts` con la URL real del servidor. El bundle queda minificado y optimizado.

### Paso 3 — Sincronizar con Android

```bash
npx cap sync android
```

### Paso 4 — Abrir en Android Studio

```bash
npx cap open android
```

### Paso 5 — Cambiar el Build Variant a Release

En Android Studio:

1. Ve a `Build` → `Select Build Variant`
2. Cambia de `debug` a **`release`**

### Paso 6 — Crear el Keystore (solo la primera vez)

El keystore es el certificado con el que firmas tu app. **Guárdalo en un lugar seguro, sin él no puedes actualizar la app.**

> El proyecto ya cuenta con un keystore configurado:
> - **Key alias:** `key0`
> - **Password:** `keyToApp`
> - **Key password:** `keyToApp`

En Android Studio:

1. Ve a `Build` → `Generate Signed Bundle / APK`
2. Selecciona **APK** o **Android App Bundle (AAB)**
3. Haz clic en **Create new keystore...**
4. Completa los campos:

| Campo | Descripción |
|---|---|
| Key store path | Ruta donde guardar el archivo `.jks` |
| Password | Contraseña del keystore |
| Key alias | Nombre de la clave (ej: `ism-todo-key`) |
| Key password | Contraseña de la clave |
| Validity | 25 años recomendado |
| First and Last Name | Tu nombre o el de la empresa |

5. Haz clic en **OK**

> Si ya tienes un keystore existente, selecciona **Choose existing keystore...** y carga el archivo `.jks`.

### Paso 7 — Generar el APK o AAB firmado

1. Selecciona el keystore creado o existente
2. Ingresa las contraseñas
3. Selecciona el destino de salida
4. Selecciona **release**
5. Haz clic en **Finish**

El archivo generado estará en:

```
android/app/release/
├── app-release.apk    ← para instalar directamente en dispositivos
└── app-release.aab    ← para subir a Google Play Store
```

### Paso 8 — Instalar el APK en un dispositivo (opcional)

```bash
adb install android/app/release/app-release.apk
```

---

## Diferencias entre debug y producción

| | Debug | Producción |
|---|---|---|
| Comando build | `npm run build` | `npm run build -- --configuration production` |
| API URL | `http://localhost:8000/api` | `https://tu-dominio.com/api` |
| Código minificado | No | Sí |
| Firma | Automática (debug key) | Manual (tu keystore) |
| Archivo generado | `app-release.apk` | `app-release.apk` / `app-release.aab` |
| Google Play | No permitido | Requerido |

---

## Comandos rápidos

```bash
# Desarrollo completo
npm run build && npx cap sync android && npx cap open android

# Producción completo
npm run build -- --configuration production && npx cap sync android && npx cap open android

# Ver logs en tiempo real (solo debug)
npx cap run android --livereload
```

---

## Configuración del proyecto

`capacitor.config.json`:

```json
{
  "appId": "com.industriassanmiguel.todo",
  "appName": "ISM Todo",
  "webDir": "www",
  "plugins": {
    "CapacitorSQLite": {
      "androidIsEncryption": false
    }
  }
}
```

---

## Permisos Android requeridos

Se agregan automáticamente en `android/app/src/main/AndroidManifest.xml` al hacer `cap sync`:

```xml
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>
```

---

## Solución de problemas comunes

**Error: `capacitor.settings.gradle does not exist`**

Ocurre cuando la carpeta `android/` existe pero no fue sincronizada correctamente. Solución:
```bash
npm run build
npx cap sync android
```

**Error: `www` folder not found**
```bash
npm run build
```

**Error: `Android SDK not found`**
- Abre Android Studio → `SDK Manager` → instala `Android SDK Platform 33`
- Configura la variable de entorno `ANDROID_HOME`:
  - Windows: `C:\Users\<tu-usuario>\AppData\Local\Android\Sdk`

**Error: `JAVA_HOME not set`**
- Instala JDK 17 desde https://adoptium.net
- Agrega `JAVA_HOME` a las variables de entorno del sistema

**Error: `Gradle build failed`**
```bash
cd android
./gradlew clean
cd ..
npx cap sync android
```

**Error: `keystore was tampered with, or password was incorrect`**
- Verifica que la contraseña del keystore y la del key alias sean correctas
- No confundas la contraseña del keystore con la del key

---

## Estructura generada

```
ism-todo-app/
├── android/
│   ├── app/
│   │   ├── release/
│   │   │   ├── app-release.apk   ← APK firmado (producción)
│   │   │   └── app-release.aab   ← Bundle para Google Play
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       └── assets/public/    ← archivos web copiados aquí
├── www/                          ← build de Angular
├── src/                          ← código fuente Angular/Ionic
├── capacitor.config.json
└── README.md
```
