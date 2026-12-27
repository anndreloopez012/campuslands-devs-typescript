export {};

// 68. Playlist interactiva
// Tematica: musica

interface Cancion {
  readonly id: number;
  readonly titulo: string;
  readonly artista: string;
  readonly duracionS: number;
}

type Modo = "normal" | "repetir-una" | "repetir-todo";

type Estado =
  | { readonly fase: "detenido"; readonly indice: number }
  | { readonly fase: "reproduciendo"; readonly indice: number; readonly segundo: number }
  | { readonly fase: "pausado"; readonly indice: number; readonly segundo: number };

interface Reproductor {
  readonly cola: readonly Cancion[];
  readonly modo: Modo;
  readonly estado: Estado;
  readonly aviso?: string;
}

type Accion =
  | { readonly tipo: "reproducir" }
  | { readonly tipo: "pausar" }
  | { readonly tipo: "siguiente" }
  | { readonly tipo: "anterior" }
  | { readonly tipo: "avanzar"; readonly segundos: number }
  | { readonly tipo: "buscar"; readonly segundo: number }
  | { readonly tipo: "cambiar-modo"; readonly modo: Modo }
  | { readonly tipo: "quitar"; readonly id: number };

function cancionActual(r: Reproductor): Cancion | undefined {
  return r.cola[r.estado.indice];
}

// Decide a que cancion pasar segun el modo; devuelve undefined si la cola termina
function indiceSiguiente(r: Reproductor, indice: number, alTerminar: boolean): number | undefined {
  if (alTerminar && r.modo === "repetir-una") return indice;
  if (indice + 1 < r.cola.length) return indice + 1;
  return r.modo === "repetir-todo" ? 0 : undefined;
}

function reductor(r: Reproductor, accion: Accion): Reproductor {
  const base: Reproductor = { ...r, aviso: undefined };
  const aviso = (mensaje: string): Reproductor => ({ ...r, aviso: mensaje });
  const actual = cancionActual(r);

  switch (accion.tipo) {
    case "reproducir":
      if (r.cola.length === 0) return aviso("la cola esta vacia");
      if (r.estado.fase === "reproduciendo") return aviso("ya se esta reproduciendo");
      return { ...base, estado: { fase: "reproduciendo", indice: r.estado.indice, segundo: r.estado.fase === "pausado" ? r.estado.segundo : 0 } };
    case "pausar":
      return r.estado.fase === "reproduciendo" ? { ...base, estado: { fase: "pausado", indice: r.estado.indice, segundo: r.estado.segundo } } : aviso("no hay nada reproduciendose");
    case "siguiente": {
      const siguiente = indiceSiguiente(r, r.estado.indice, false);
      return siguiente === undefined ? aviso("no hay mas canciones") : { ...base, estado: { fase: "reproduciendo", indice: siguiente, segundo: 0 } };
    }
    case "anterior": {
      // Si ya paso mas de 3 segundos, vuelve al inicio de la cancion actual
      if (r.estado.fase !== "detenido" && r.estado.segundo > 3) return { ...base, estado: { ...r.estado, segundo: 0 } };
      return r.estado.indice === 0 ? aviso("ya estas en la primera cancion") : { ...base, estado: { fase: "reproduciendo", indice: r.estado.indice - 1, segundo: 0 } };
    }
    case "avanzar": {
      if (r.estado.fase !== "reproduciendo" || !actual) return aviso("el tiempo solo avanza reproduciendo");
      if (accion.segundos <= 0) return aviso("los segundos deben ser positivos");
      const segundo = r.estado.segundo + accion.segundos;
      if (segundo < actual.duracionS) return { ...base, estado: { ...r.estado, segundo } };
      const siguiente = indiceSiguiente(r, r.estado.indice, true);
      return siguiente === undefined ? { ...base, estado: { fase: "detenido", indice: 0 } } : { ...base, estado: { fase: "reproduciendo", indice: siguiente, segundo: 0 } };
    }
    case "buscar":
      if (r.estado.fase === "detenido" || !actual) return aviso("no hay cancion activa para buscar");
      if (accion.segundo < 0 || accion.segundo >= actual.duracionS) return aviso(`el segundo debe estar entre 0 y ${actual.duracionS - 1}`);
      return { ...base, estado: { ...r.estado, segundo: accion.segundo } };
    case "cambiar-modo":
      return { ...base, modo: accion.modo };
    case "quitar": {
      const posicion = r.cola.findIndex((cancion) => cancion.id === accion.id);
      if (posicion === -1) return aviso(`la cancion ${accion.id} no esta en la cola`);
      const cola = r.cola.filter((cancion) => cancion.id !== accion.id);
      const indice = posicion < r.estado.indice ? r.estado.indice - 1 : r.estado.indice;
      if (cola.length === 0) return { ...base, cola, estado: { fase: "detenido", indice: 0 } };
      if (posicion === r.estado.indice) return { ...base, cola, estado: { fase: "detenido", indice: Math.min(indice, cola.length - 1) } };
      return { ...base, cola, estado: { ...r.estado, indice } };
    }
  }
}

function formato(segundos: number): string {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
}

function linea(r: Reproductor): string {
  const cancion = cancionActual(r);
  const detalle = r.estado.fase === "detenido" ? "" : ` ${formato(r.estado.segundo)}/${cancion ? formato(cancion.duracionS) : "-"}`;
  return `[${r.estado.fase}${detalle}] ${cancion ? `${cancion.titulo} - ${cancion.artista}` : "(cola vacia)"} | modo ${r.modo}${r.aviso ? ` | AVISO: ${r.aviso}` : ""}`;
}

const cola: readonly Cancion[] = [
  { id: 1, titulo: "Cielo de Neon", artista: "Atlas", duracionS: 20 },
  { id: 2, titulo: "Ruta 66", artista: "Los Faros", duracionS: 15 },
  { id: 3, titulo: "Madrugada", artista: "Trio Azul", duracionS: 25 },
];

let r: Reproductor = { cola, modo: "normal", estado: { fase: "detenido", indice: 0 } };
const guion: ReadonlyArray<readonly [string, Accion]> = [
  ["pausar sin reproducir", { tipo: "pausar" }],
  ["reproducir", { tipo: "reproducir" }],
  ["avanzar 8 s", { tipo: "avanzar", segundos: 8 }],
  ["pausar", { tipo: "pausar" }],
  ["reproducir (continua)", { tipo: "reproducir" }],
  ["buscar el segundo 50", { tipo: "buscar", segundo: 50 }],
  ["buscar el segundo 15", { tipo: "buscar", segundo: 15 }],
  ["anterior (>3 s: reinicia la cancion)", { tipo: "anterior" }],
  ["modo repetir-una", { tipo: "cambiar-modo", modo: "repetir-una" }],
  ["avanzar 25 s (termina y se repite)", { tipo: "avanzar", segundos: 25 }],
  ["modo normal", { tipo: "cambiar-modo", modo: "normal" }],
  ["siguiente", { tipo: "siguiente" }],
  ["quitar la cancion 3", { tipo: "quitar", id: 3 }],
  ["siguiente (ya no hay mas)", { tipo: "siguiente" }],
  ["quitar una cancion inexistente", { tipo: "quitar", id: 99 }],
  ["avanzar 20 s (termina la ultima)", { tipo: "avanzar", segundos: 20 }],
];

guion.forEach(([descripcion, accion]) => {
  r = reductor(r, accion);
  console.log(`> ${descripcion}\n    ${linea(r)}`);
});
const vacio = reductor({ cola: [], modo: "normal", estado: { fase: "detenido", indice: 0 } }, { tipo: "reproducir" });
console.log(`Caso limite, reproducir con la cola vacia: ${vacio.aviso}`);
