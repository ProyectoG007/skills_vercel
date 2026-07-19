// Capa 4 — Skills de voz del navegador (costo cero, latencia mínima).
// Si la calidad no alcanza en el celular de papá, se migra a STT/TTS server-side
// sin tocar la UI (E5: evolución sin romper contratos).

/** Lee un texto en voz alta en español. Corta cualquier lectura anterior. */
export function hablar(texto: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-AR';
    u.rate = 0.95; // apenas más lento: claridad primero
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

type ResultadoEscucha = { texto: string } | { error: string };

/** Escucha el micrófono y devuelve la transcripción (una frase). */
export function escuchar(): Promise<ResultadoEscucha> {
  return new Promise((resolve) => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      resolve({ error: 'Este navegador no soporta reconocimiento de voz' });
      return;
    }
    const rec = new SR();
    rec.lang = 'es-AR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => resolve({ texto: e.results[0][0].transcript });
    rec.onerror = (e: any) => resolve({ error: e.error ?? 'error de micrófono' });
    rec.onend = () => resolve({ error: 'no se escuchó nada' });
    rec.start();
  });
}
