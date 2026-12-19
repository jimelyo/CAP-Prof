// Guardado de PDF según la plataforma: escritorio (Electron), móvil (Capacitor) o navegador.

export interface SaveResult {
  ok: boolean;
  canceled?: boolean;
  message: string;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)) as number[]);
  }
  return btoa(binary);
}

function isCapacitorNative(): boolean {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
}

/** Guarda un PDF. Devuelve el resultado y un mensaje para mostrar al usuario. */
export async function savePdf(filename: string, bytes: Uint8Array): Promise<SaveResult> {
  // 1) App de escritorio (Windows): diálogo nativo "Guardar como"
  if (window.capDesktop && typeof window.capDesktop.savePdf === 'function') {
    const res = await window.capDesktop.savePdf(filename, bytes);
    if (res.ok) return { ok: true, message: `Guardado en: ${res.path}` };
    if (res.canceled) return { ok: false, canceled: true, message: 'Guardado cancelado.' };
    return { ok: false, message: `No se pudo guardar el PDF: ${res.error ?? 'error desconocido'}` };
  }

  // 2) App móvil (Capacitor): escribir en caché y abrir el menú de compartir / guardar
  if (isCapacitorNative()) {
    try {
      const [{ Filesystem, Directory }, { Share }] = await Promise.all([
        import('@capacitor/filesystem'),
        import('@capacitor/share'),
      ]);
      const data = toBase64(bytes);
      const written = await Filesystem.writeFile({
        path: filename,
        data,
        directory: Directory.Cache,
      });
      await Share.share({
        title: filename,
        text: filename,
        url: written.uri,
        dialogTitle: 'Guardar o compartir el examen en PDF',
      });
      return { ok: true, message: 'PDF listo para guardar o compartir.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/cancel/i.test(msg)) return { ok: false, canceled: true, message: 'Guardado cancelado.' };
      return { ok: false, message: `No se pudo guardar el PDF: ${msg}` };
    }
  }

  // 3) Navegador (web / PWA): descarga directa
  try {
    const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return { ok: true, message: `Descargando ${filename}` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, message: `No se pudo descargar el PDF: ${msg}` };
  }
}

/** En escritorio: guarda el cuadernillo y el solucionario en una carpeta elegida. En el resto, guarda uno a uno. */
export async function saveBothPdfs(
  files: { name: string; bytes: Uint8Array }[],
): Promise<SaveResult> {
  if (window.capDesktop && typeof window.capDesktop.saveMany === 'function') {
    const res = await window.capDesktop.saveMany(files.map((f) => ({ name: f.name, data: f.bytes })));
    if (res.ok) return { ok: true, message: `Los ${files.length} PDF se guardaron en: ${res.dir}` };
    if (res.canceled) return { ok: false, canceled: true, message: 'Guardado cancelado.' };
    return { ok: false, message: `No se pudieron guardar los PDF: ${res.error ?? 'error desconocido'}` };
  }
  for (const f of files) {
    const r = await savePdf(f.name, f.bytes);
    if (!r.ok) return r;
  }
  return { ok: true, message: 'PDF guardados.' };
}
