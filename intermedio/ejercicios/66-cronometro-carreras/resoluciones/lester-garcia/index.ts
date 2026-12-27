export {};

// 66. Cronometro de vueltas
// Tematica: carreras

interface Vuelta {
  readonly numero: number;
  readonly tiempoMs: number;
}

type Estado =
  | { readonly fase: "detenido"; readonly vueltas: readonly Vuelta[] }
  | { readonly fase: "corriendo"; readonly totalMs: number; readonly inicioVueltaMs: number; readonly vueltas: readonly Vuelta[] }
  | { readonly fase: "pausado"; readonly totalMs: number; readonly inicioVueltaMs: number; readonly vueltas: readonly Vuelta[] };

type Accion =
  | { readonly tipo: "iniciar" }
  | { readonly tipo: "tick"; readonly ms: number }
  | { readonly tipo: "vuelta" }
  | { readonly tipo: "pausar" }
  | { readonly tipo: "reanudar" }
  | { readonly tipo: "detener" }
  | { readonly tipo: "reiniciar" };

type Resultado = { readonly estado: Estado; readonly error?: string };

const VUELTA_MINIMA_MS = 20000;

const inicial: Estado = { fase: "detenido", vueltas: [] };

function reductor(estado: Estado, accion: Accion): Resultado {
  const rechazo = (mensaje: string): Resultado => ({ estado, error: mensaje });
  switch (accion.tipo) {
    case "iniciar":
      return estado.fase === "detenido" && estado.vueltas.length === 0 ? { estado: { fase: "corriendo", totalMs: 0, inicioVueltaMs: 0, vueltas: [] } } : rechazo("solo se inicia un cronometro en cero");
    case "tick":
      if (accion.ms <= 0) return rechazo("el tick debe ser positivo");
      return estado.fase === "corriendo" ? { estado: { ...estado, totalMs: estado.totalMs + accion.ms } } : rechazo(`el cronometro no corre en fase ${estado.fase}`);
    case "vuelta": {
      if (estado.fase !== "corriendo") return rechazo(`no se marca vuelta en fase ${estado.fase}`);
      const tiempo = estado.totalMs - estado.inicioVueltaMs;
      if (tiempo < VUELTA_MINIMA_MS) return rechazo(`la vuelta de ${tiempo} ms es menor al minimo de ${VUELTA_MINIMA_MS} ms`);
      return { estado: { ...estado, inicioVueltaMs: estado.totalMs, vueltas: [...estado.vueltas, { numero: estado.vueltas.length + 1, tiempoMs: tiempo }] } };
    }
    case "pausar":
      return estado.fase === "corriendo" ? { estado: { ...estado, fase: "pausado" } } : rechazo("solo se pausa un cronometro que corre");
    case "reanudar":
      return estado.fase === "pausado" ? { estado: { ...estado, fase: "corriendo" } } : rechazo("no hay un cronometro pausado");
    case "detener":
      return estado.fase === "detenido" ? rechazo("el cronometro ya esta detenido") : { estado: { fase: "detenido", vueltas: estado.vueltas } };
    case "reiniciar":
      return { estado: inicial };
  }
}

function formatear(ms: number): string {
  const minutos = Math.floor(ms / 60000);
  const segundos = Math.floor((ms % 60000) / 1000);
  return `${minutos}:${String(segundos).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
}

function mejorVuelta(vueltas: readonly Vuelta[]): Vuelta | undefined {
  return vueltas.reduce<Vuelta | undefined>((mejor, actual) => (mejor === undefined || actual.tiempoMs < mejor.tiempoMs ? actual : mejor), undefined);
}

function promedio(vueltas: readonly Vuelta[]): number {
  return vueltas.length === 0 ? 0 : Math.round(vueltas.reduce((total, vuelta) => total + vuelta.tiempoMs, 0) / vueltas.length);
}

const guion: ReadonlyArray<readonly [string, Accion]> = [
  ["marcar vuelta sin iniciar", { tipo: "vuelta" }],
  ["iniciar", { tipo: "iniciar" }],
  ["avanzar 5 s", { tipo: "tick", ms: 5000 }],
  ["marcar vuelta (muy corta)", { tipo: "vuelta" }],
  ["avanzar 85 s", { tipo: "tick", ms: 85230 }],
  ["marcar vuelta 1", { tipo: "vuelta" }],
  ["pausar", { tipo: "pausar" }],
  ["avanzar estando en pausa", { tipo: "tick", ms: 1000 }],
  ["reanudar", { tipo: "reanudar" }],
  ["avanzar 82 s", { tipo: "tick", ms: 82010 }],
  ["marcar vuelta 2", { tipo: "vuelta" }],
  ["avanzar 88 s", { tipo: "tick", ms: 88475 }],
  ["marcar vuelta 3", { tipo: "vuelta" }],
  ["detener", { tipo: "detener" }],
  ["iniciar de nuevo con vueltas guardadas", { tipo: "iniciar" }],
];

let estado = inicial as Estado;
guion.forEach(([descripcion, accion]) => {
  const resultado = reductor(estado, accion);
  estado = resultado.estado;
  console.log(`${descripcion.padEnd(42)} -> ${estado.fase}${resultado.error ? `  [RECHAZADO: ${resultado.error}]` : ""}`);
});

console.log("=== Vueltas ===");
estado.vueltas.forEach((vuelta) => console.log(`Vuelta ${vuelta.numero}: ${formatear(vuelta.tiempoMs)}`));
const mejor = mejorVuelta(estado.vueltas);
console.log(mejor ? `Mejor vuelta: ${mejor.numero} (${formatear(mejor.tiempoMs)}) | promedio ${formatear(promedio(estado.vueltas))}` : "Sin vueltas registradas");
console.log(`Caso limite, reiniciar limpia todo: ${reductor(estado, { tipo: "reiniciar" }).estado.vueltas.length} vueltas`);
