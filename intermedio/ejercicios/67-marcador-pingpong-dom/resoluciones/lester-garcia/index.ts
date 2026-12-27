export {};

// 67. Marcador pingpong DOM
// Tematica: pingpong

type Jugador = "a" | "b";

interface Estado {
  readonly nombres: Readonly<Record<Jugador, string>>;
  readonly puntos: Readonly<Record<Jugador, number>>;
  readonly sets: Readonly<Record<Jugador, number>>;
  readonly saque: Jugador;
  readonly finalizado: boolean;
  readonly historial: readonly Estado[];
}

type Accion =
  | { readonly tipo: "punto"; readonly jugador: Jugador }
  | { readonly tipo: "deshacer" };

type Evento =
  | { readonly tipo: "cambio-de-saque"; readonly saca: string }
  | { readonly tipo: "set-ganado"; readonly ganador: string; readonly resultado: string }
  | { readonly tipo: "partido-ganado"; readonly ganador: string; readonly sets: string };

const PUNTOS_SET = 11;
const SETS_PARA_GANAR = 3;

function rival(jugador: Jugador): Jugador {
  return jugador === "a" ? "b" : "a";
}

function ganaSet(puntos: Readonly<Record<Jugador, number>>): Jugador | undefined {
  const maximo = Math.max(puntos.a, puntos.b);
  if (maximo < PUNTOS_SET || Math.abs(puntos.a - puntos.b) < 2) return undefined;
  return puntos.a > puntos.b ? "a" : "b";
}

// En 10-10 el saque cambia en cada punto; antes cambia cada dos puntos
function saqueTras(estado: Estado, puntosTotales: number, puntos: Readonly<Record<Jugador, number>>): Jugador {
  const igualdad = puntos.a >= PUNTOS_SET - 1 && puntos.b >= PUNTOS_SET - 1;
  const cambia = igualdad || puntosTotales % 2 === 0;
  return cambia ? rival(estado.saque) : estado.saque;
}

function reductor(estado: Estado, accion: Accion): { estado: Estado; eventos: readonly Evento[] } {
  if (accion.tipo === "deshacer") {
    const anterior = estado.historial[estado.historial.length - 1];
    return anterior ? { estado: anterior, eventos: [] } : { estado, eventos: [] };
  }
  if (estado.finalizado) return { estado, eventos: [] };

  const puntos = { ...estado.puntos, [accion.jugador]: estado.puntos[accion.jugador] + 1 };
  const eventos: Evento[] = [];
  const ganadorSet = ganaSet(puntos);
  const base = { ...estado, historial: [...estado.historial, estado] };

  if (ganadorSet) {
    const sets = { ...estado.sets, [ganadorSet]: estado.sets[ganadorSet] + 1 };
    eventos.push({ tipo: "set-ganado", ganador: estado.nombres[ganadorSet], resultado: `${puntos.a}-${puntos.b}` });
    if (sets[ganadorSet] === SETS_PARA_GANAR) {
      eventos.push({ tipo: "partido-ganado", ganador: estado.nombres[ganadorSet], sets: `${sets.a}-${sets.b}` });
      return { estado: { ...base, puntos, sets, finalizado: true }, eventos };
    }
    return { estado: { ...base, puntos: { a: 0, b: 0 }, sets, saque: rival(estado.saque) }, eventos };
  }

  const saque = saqueTras(estado, puntos.a + puntos.b, puntos);
  if (saque !== estado.saque) eventos.push({ tipo: "cambio-de-saque", saca: estado.nombres[saque] });
  return { estado: { ...base, puntos, saque }, eventos };
}

function describirEvento(evento: Evento): string {
  switch (evento.tipo) {
    case "cambio-de-saque":
      return `saca ${evento.saca}`;
    case "set-ganado":
      return `SET para ${evento.ganador} (${evento.resultado})`;
    case "partido-ganado":
      return `PARTIDO para ${evento.ganador} por ${evento.sets} en sets`;
  }
}

// Representacion del marcador como si fuera un fragmento de HTML
function renderizar(estado: Estado): string {
  const fila = (jugador: Jugador): string => `<div class="jugador${estado.saque === jugador ? " saca" : ""}">${estado.nombres[jugador].padEnd(8)} sets ${estado.sets[jugador]} | puntos ${String(estado.puntos[jugador]).padStart(2)}</div>`;
  return [`<marcador${estado.finalizado ? ' final="true"' : ""}>`, `  ${fila("a")}`, `  ${fila("b")}`, "</marcador>"].join("\n");
}

const nuevo: Estado = { nombres: { a: "Ana", b: "Beto" }, puntos: { a: 0, b: 0 }, sets: { a: 0, b: 0 }, saque: "a", finalizado: false, historial: [] };
const secuenciaDePuntos = (patron: string): Accion[] => [...patron].map((letra) => ({ tipo: "punto", jugador: letra === "a" ? "a" : "b" }));

// Cada set se construye alternando puntos hasta agotar los de uno de los jugadores
function generarSet(puntosA: number, puntosB: number): string {
  let a = 0;
  let b = 0;
  let texto = "";
  while (a < puntosA || b < puntosB) {
    if (a < puntosA) {
      texto += "a";
      a += 1;
    }
    if (b < puntosB) {
      texto += "b";
      b += 1;
    }
  }
  return texto;
}

let estado = nuevo;
// Set 1: igualdad y gana 12-10; el resto de sets son normales
const jugadas = [generarSet(12, 10), generarSet(5, 11), generarSet(11, 9), generarSet(7, 11), generarSet(11, 8)].join("");

const todos = secuenciaDePuntos(jugadas);
const lineas: string[] = [];
todos.forEach((accion) => {
  const resultado = reductor(estado, accion);
  estado = resultado.estado;
  resultado.eventos.filter((evento) => evento.tipo !== "cambio-de-saque").forEach((evento) => lineas.push(describirEvento(evento)));
});

console.log("=== Eventos relevantes del partido ===");
lineas.forEach((linea) => console.log(linea));
console.log("=== Marcador final ===");
console.log(renderizar(estado));
console.log(`Puntos jugados despues del final: ${reductor(estado, { tipo: "punto", jugador: "a" }).estado === estado ? "ignorados" : "contados"}`);

const prueba = reductor(reductor(nuevo, { tipo: "punto", jugador: "a" }).estado, { tipo: "punto", jugador: "a" });
console.log(`Saque tras 2 puntos: ${prueba.estado.nombres[prueba.estado.saque]} | eventos: ${prueba.eventos.map(describirEvento).join(", ") || "ninguno"}`);
console.log(`Caso limite, deshacer sin historial: ${reductor(nuevo, { tipo: "deshacer" }).estado === nuevo ? "sin cambios" : "cambio inesperado"}`);
console.log(`Despues de deshacer el ultimo punto: ${reductor(prueba.estado, { tipo: "deshacer" }).estado.puntos.a} punto(s) para Ana`);
