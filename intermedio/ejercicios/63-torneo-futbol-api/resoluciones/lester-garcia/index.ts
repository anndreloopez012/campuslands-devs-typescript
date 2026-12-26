export {};

// 63. Torneo futbol asincrono
// Tematica: futbol

interface Resultado {
  readonly local: string;
  readonly visitante: string;
  readonly golesLocal: number;
  readonly golesVisitante: number;
}

interface FilaTabla {
  readonly equipo: string;
  readonly jugados: number;
  readonly puntos: number;
  readonly diferencia: number;
}

// Maquina de estados de la carga de datos
type Estado =
  | { readonly fase: "inactivo" }
  | { readonly fase: "cargando"; readonly intento: number }
  | { readonly fase: "listo"; readonly resultados: readonly Resultado[] }
  | { readonly fase: "error"; readonly mensaje: string; readonly intentos: number };

type Evento =
  | { readonly tipo: "cargar" }
  | { readonly tipo: "carga-exitosa"; readonly resultados: readonly Resultado[] }
  | { readonly tipo: "carga-fallida"; readonly mensaje: string }
  | { readonly tipo: "reintentar" };

const MAXIMO_INTENTOS = 3;

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

function reductor(estado: Estado, evento: Evento): Estado {
  switch (evento.tipo) {
    case "cargar":
      return estado.fase === "inactivo" ? { fase: "cargando", intento: 1 } : estado;
    case "carga-exitosa":
      return estado.fase === "cargando" ? { fase: "listo", resultados: evento.resultados } : estado;
    case "carga-fallida":
      return estado.fase === "cargando" ? { fase: "error", mensaje: evento.mensaje, intentos: estado.intento } : estado;
    case "reintentar":
      return estado.fase === "error" && estado.intentos < MAXIMO_INTENTOS ? { fase: "cargando", intento: estado.intentos + 1 } : estado;
  }
}

// API falsa: falla en los dos primeros intentos y luego responde
function crearApi(fallasIniciales: number): () => Promise<readonly Resultado[]> {
  let llamadas = 0;
  return async () => {
    llamadas += 1;
    await esperar(5);
    if (llamadas <= fallasIniciales) throw new Error(`503 servicio no disponible (llamada ${llamadas})`);
    return [
      { local: "Halcones", visitante: "Rayos", golesLocal: 3, golesVisitante: 1 },
      { local: "Titanes", visitante: "Lobos", golesLocal: 2, golesVisitante: 2 },
      { local: "Rayos", visitante: "Titanes", golesLocal: 0, golesVisitante: 1 },
      { local: "Lobos", visitante: "Halcones", golesLocal: 1, golesVisitante: 4 },
      { local: "Halcones", visitante: "Halcones", golesLocal: 9, golesVisitante: 9 },
      { local: "Lobos", visitante: "Rayos", golesLocal: -1, golesVisitante: 0 },
    ];
  };
}

function esResultadoValido(resultado: Resultado): boolean {
  return resultado.local !== resultado.visitante && resultado.golesLocal >= 0 && resultado.golesVisitante >= 0;
}

function calcularTabla(resultados: readonly Resultado[]): FilaTabla[] {
  const tabla = new Map<string, FilaTabla>();
  const sumar = (equipo: string, favor: number, contra: number): void => {
    const actual = tabla.get(equipo) ?? { equipo, jugados: 0, puntos: 0, diferencia: 0 };
    tabla.set(equipo, { equipo, jugados: actual.jugados + 1, puntos: actual.puntos + (favor > contra ? 3 : favor === contra ? 1 : 0), diferencia: actual.diferencia + favor - contra });
  };
  resultados.filter(esResultadoValido).forEach((resultado) => {
    sumar(resultado.local, resultado.golesLocal, resultado.golesVisitante);
    sumar(resultado.visitante, resultado.golesVisitante, resultado.golesLocal);
  });
  return [...tabla.values()].sort((a, b) => b.puntos - a.puntos || b.diferencia - a.diferencia || a.equipo.localeCompare(b.equipo));
}

function describir(estado: Estado): string {
  switch (estado.fase) {
    case "inactivo":
      return "inactivo";
    case "cargando":
      return `cargando (intento ${estado.intento})`;
    case "listo":
      return `listo (${estado.resultados.length} resultados)`;
    case "error":
      return `error tras ${estado.intentos} intento(s): ${estado.mensaje}`;
  }
}

async function ejecutar(nombre: string, fallasIniciales: number): Promise<void> {
  console.log(`=== ${nombre} ===`);
  const api = crearApi(fallasIniciales);
  let estado = { fase: "inactivo" } as Estado;
  const leer = (): Estado => estado;
  const pasar = (evento: Evento): void => {
    estado = reductor(estado, evento);
    console.log(`  ${evento.tipo} -> ${describir(estado)}`);
  };

  pasar({ tipo: "reintentar" });
  pasar({ tipo: "cargar" });
  while (leer().fase === "cargando") {
    try {
      pasar({ tipo: "carga-exitosa", resultados: await api() });
    } catch (error) {
      pasar({ tipo: "carga-fallida", mensaje: error instanceof Error ? error.message : "error desconocido" });
      const tras = leer();
      if (tras.fase === "error" && tras.intentos < MAXIMO_INTENTOS) pasar({ tipo: "reintentar" });
    }
  }

  const final = leer();
  if (final.fase === "listo") {
    calcularTabla(final.resultados).forEach((fila, indice) => console.log(`  ${indice + 1}. ${fila.equipo.padEnd(9)} PJ ${fila.jugados} | ${fila.puntos} pts | dif ${fila.diferencia >= 0 ? "+" : ""}${fila.diferencia}`));
    console.log(`  Resultados descartados por datos invalidos: ${final.resultados.filter((resultado) => !esResultadoValido(resultado)).length}`);
  }
}

await ejecutar("API que falla dos veces y luego responde", 2);
await ejecutar("API que nunca responde (se agotan los intentos)", 99);
console.log(`Caso limite, tabla sin resultados: ${calcularTabla([]).length} equipos`);
