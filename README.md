<p align="center">
  <img src="public/logo.png" width="200" alt="CAP Prof" />
</p>

<h1 align="center">CAP Prof</h1>

<p align="center">
  Generador de exámenes CAP en PDF para profesores: cuadernillo del alumno (solo preguntas) y solucionario del profesor (respuestas correctas).
</p>

## Qué hace

- Banco oficial de preguntas del Ministerio de Transportes (marzo 2026, 8.655 preguntas).
- CAP Mercancías (camión C / C+E) o CAP Viajeros (autobús D).
- CAP inicial (100 preguntas + 3 de reserva, 2 horas) o Ampliación (25 preguntas + 1 de reserva, 30 minutos).
- Reparto oficial por objetivos o modo «Elegir desde secciones» con cantidad total de preguntas para el PDF.
- Mezcla de preguntas y de respuestas.
- Genera dos PDF: cuadernillo del alumno y solucionario del profesor.

## Plataformas

- **Windows 10/11**: instalador NSIS (`CAP-Prof-Setup-X.Y.Z.exe`) y versión portable. La versión instalada incluye actualización automática desde las releases de GitHub y un botón «Buscar actualización».
- **Android**: APK firmado (`CAP-Prof-X.Y.Z-android.apk`).

## Desarrollo

```bash
npm install
npm run dev            # interfaz web en http://127.0.0.1:5173
npm run build          # comprueba tipos y genera dist/
npm run electron:build            # portable para Windows
npm run electron:build:installer  # instalador NSIS para Windows
npm run cap:sync       # copia dist/ al proyecto Android
```

Iconos: se generan con `python tools/make-logo.py` a partir de `build/logo.png`.

## Estructura

- `src/` — interfaz React, lógica de examen y generación de PDF.
- `electron/` — proceso principal de Electron, puente seguro y actualización automática.
- `android/` — proyecto Capacitor para Android.
- `tools/` — scripts de datos, muestras, lanzador de Windows e iconos.
- `build/` — recursos de empaquetado (logo, icono `.ico`, lanzador).
- `fuentes/` — banco oficial de preguntas; `muestras/` y `capturas/` — ejemplos y capturas.

## Publicar una actualización

1. Sube la versión en `package.json`.
2. Ejecuta `npm run electron:build:installer`.
3. Crea una release en GitHub con la etiqueta `vX.Y.Z` y sube `CAP-Prof-Setup-X.Y.Z.exe`, `latest.yml` y el `.blockmap`.
4. Las apps instaladas detectan la nueva versión al arrancar o con el botón «Buscar actualización».

## Aviso

Material de uso informativo para preparar exámenes del certificado de aptitud profesional. Las preguntas proceden del banco oficial publicado por el Ministerio de Transportes y Movilidad Sostenible.
