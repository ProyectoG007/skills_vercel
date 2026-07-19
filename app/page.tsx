'use client';

// Pantalla Papá — Capa 8.
// Módulo 1.1 (esqueleto): 3 botones gigantes con feedback por voz.
// Los módulos 1.2 (HABLAR), 1.3 (VER) y 1.5 (FAMILIA) conectan acá.

import { useState } from 'react';
import { hablar } from '@/lib/voz';

type Modo = 'inicio' | 'hablar' | 'ver' | 'familia';

export default function PantallaPapa() {
  const [estado, setEstado] = useState('Tocá un botón');
  const [modo, setModo] = useState<Modo>('inicio');

  async function onHablar() {
    setModo('hablar');
    setEstado('Escuchando…');
    await hablar('Hola papá. Muy pronto vas a poder preguntarme lo que quieras.');
    setModo('inicio');
    setEstado('Tocá un botón');
  }

  async function onVer() {
    setModo('ver');
    setEstado('Cámara…');
    await hablar('Muy pronto voy a poder decirte qué hay adelante y leerte cualquier papel.');
    setModo('inicio');
    setEstado('Tocá un botón');
  }

  async function onFamilia() {
    setModo('familia');
    setEstado('Familia…');
    await hablar('Muy pronto vas a poder mandarle un mensaje a tus hijos desde acá.');
    setModo('inicio');
    setEstado('Tocá un botón');
  }

  return (
    <main className="pantalla-papa">
      <button
        className={`boton-gigante hablar${modo === 'hablar' ? ' activo' : ''}`}
        onClick={onHablar}
        aria-label="Hablar con el asistente"
      >
        <span className="icono" aria-hidden>
          🎤
        </span>
        <span className="etiqueta">HABLAR</span>
      </button>

      <button
        className={`boton-gigante ver${modo === 'ver' ? ' activo' : ''}`}
        onClick={onVer}
        aria-label="Ver con la cámara"
      >
        <span className="icono" aria-hidden>
          👁
        </span>
        <span className="etiqueta">VER</span>
      </button>

      <button
        className={`boton-gigante familia${modo === 'familia' ? ' activo' : ''}`}
        onClick={onFamilia}
        aria-label="Mensaje a la familia"
      >
        <span className="icono" aria-hidden>
          👨‍👦
        </span>
        <span className="etiqueta">FAMILIA</span>
      </button>

      <div className="estado" role="status" aria-live="polite">
        {estado}
      </div>
    </main>
  );
}
