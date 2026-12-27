export {};

// 70. Terminal sci-fi
// Tematica: ciencia ficcion

type Sector = "alfa" | "beta" | "gamma" | "delta";

interface Nave {
  readonly sector: Sector;
  readonly energia: number;
  readonly combustible: number;
  readonly integridad: number;
  readonly escaneados: readonly Sector[];
}

type Estado =
  | { readonly fase: "operativa"; readonly nave: Nave; readonly salida: readonly string[] }
  | { readonly fase: "fin"; readonly motivo: "destruida" | "sin-combustible" | "mision-cumplida"; readonly nave: Nave; readonly salida: readonly string[] };

type Comando =
  | { readonly tipo: "ayuda" }
  | { readonly tipo: "estado" }
  | { readonly tipo: "escanear" }
  | { readonly tipo: "viajar"; readonly destino: Sector }
  | { readonly tipo: "reparar" }
  | { readonly tipo: "invalido"; readonly motivo: string };

const SECTORES: readonly Sector[] = ["alfa", "beta", "gamma", "delta"];
const COSTO_VIAJE = 25;
const COSTO_ESCANEO = 10;
const COSTO_REPARACION = 30;

// Mapa de conexiones: no se puede viajar a cualquier sector
const RUTAS: Readonly<Record<Sector, readonly Sector[]>> = { alfa: ["beta"], beta: ["alfa", "gamma"], gamma: ["beta", "delta"], delta: ["gamma"] };

function esSector(valor: string): valor is Sector {
  return (SECTORES as readonly string[]).includes(valor);
}

function analizar(linea: string): Comando {
  const [orden, argumento, ...resto] = linea.trim().toLowerCase().split(/\s+/);
  if (!orden) return { tipo: "invalido", motivo: "escribe un comando" };
  if (resto.length > 0) return { tipo: "invalido", motivo: "demasiados argumentos" };
  switch (orden) {
    case "ayuda":
    case "estado":
    case "escanear":
    case "reparar":
      return argumento === undefined ? { tipo: orden } : { tipo: "invalido", motivo: `${orden} no recibe argumentos` };
    case "viajar":
      if (argumento === undefined) return { tipo: "invalido", motivo: "indica el sector destino" };
      return esSector(argumento) ? { tipo: "viajar", destino: argumento } : { tipo: "invalido", motivo: `sector desconocido: ${argumento}` };
    default:
      return { tipo: "invalido", motivo: `comando desconocido: ${orden}` };
  }
}

function emitir(estado: Estado, ...lineas: string[]): readonly string[] {
  return [...estado.salida, ...lineas];
}

function reductor(estado: Estado, comando: Comando): Estado {
  if (estado.fase === "fin") return { ...estado, salida: emitir(estado, "La nave esta fuera de servicio. Reinicia el sistema.") };
  const { nave } = estado;
  switch (comando.tipo) {
    case "invalido":
      return { ...estado, salida: emitir(estado, `ERROR: ${comando.motivo}`) };
    case "ayuda":
      return { ...estado, salida: emitir(estado, "Comandos: ayuda, estado, escanear, viajar <sector>, reparar") };
    case "estado":
      return { ...estado, salida: emitir(estado, `Sector ${nave.sector} | energia ${nave.energia} | combustible ${nave.combustible} | integridad ${nave.integridad}%`) };
    case "escanear": {
      if (nave.energia < COSTO_ESCANEO) return { ...estado, salida: emitir(estado, "ERROR: energia insuficiente para escanear") };
      const actualizada: Nave = { ...nave, energia: nave.energia - COSTO_ESCANEO, escaneados: nave.escaneados.includes(nave.sector) ? nave.escaneados : [...nave.escaneados, nave.sector] };
      return { fase: "operativa", nave: actualizada, salida: emitir(estado, `Escaneo de ${nave.sector}: rutas hacia ${RUTAS[nave.sector].join(", ")}`) };
    }
    case "reparar": {
      if (nave.energia < COSTO_REPARACION) return { ...estado, salida: emitir(estado, "ERROR: energia insuficiente para reparar") };
      if (nave.integridad >= 100) return { ...estado, salida: emitir(estado, "El casco ya esta al 100%") };
      return { fase: "operativa", nave: { ...nave, energia: nave.energia - COSTO_REPARACION, integridad: Math.min(100, nave.integridad + 40) }, salida: emitir(estado, "Casco reparado") };
    }
    case "viajar": {
      if (!RUTAS[nave.sector].includes(comando.destino)) return { ...estado, salida: emitir(estado, `ERROR: no hay ruta de ${nave.sector} a ${comando.destino}`) };
      if (nave.combustible < COSTO_VIAJE) return { fase: "fin", motivo: "sin-combustible", nave, salida: emitir(estado, "Combustible agotado: la nave queda a la deriva") };
      // Cada salto danya el casco; el sector delta es peligroso
      const dano = comando.destino === "delta" ? 35 : 15;
      const destino: Nave = { ...nave, sector: comando.destino, combustible: nave.combustible - COSTO_VIAJE, integridad: Math.max(0, nave.integridad - dano) };
      const salida = emitir(estado, `Salto a ${comando.destino}: -${COSTO_VIAJE} combustible, -${dano}% de integridad`);
      if (destino.integridad === 0) return { fase: "fin", motivo: "destruida", nave: destino, salida: [...salida, "El casco colapso"] };
      if (comando.destino === "delta" && destino.escaneados.includes("gamma")) return { fase: "fin", motivo: "mision-cumplida", nave: destino, salida: [...salida, "Llegaste a delta con la ruta escaneada: mision cumplida"] };
      return { fase: "operativa", nave: destino, salida };
    }
  }
}

function ejecutar(titulo: string, naveInicial: Nave, lineas: readonly string[]): void {
  console.log(`=== ${titulo} ===`);
  const estado = lineas.reduce<Estado>((actual, linea) => {
    const comando = analizar(linea);
    const siguiente = reductor(actual, comando);
    console.log(`$ ${linea}`);
    siguiente.salida.slice(actual.salida.length).forEach((salida) => console.log(`  ${salida}`));
    return siguiente;
  }, { fase: "operativa", nave: naveInicial, salida: [] });
  console.log(estado.fase === "fin" ? `-> FIN: ${estado.motivo}` : "-> la nave sigue operativa");
}

const inicial: Nave = { sector: "alfa", energia: 80, combustible: 100, integridad: 100, escaneados: [] };
ejecutar("Mision exitosa", inicial, ["ayuda", "escanear", "viajar beta", "viajar gamma", "escanear", "viajar delta"]);
ejecutar("Errores de uso", inicial, ["", "volar", "viajar", "viajar marte", "viajar delta", "estado ahora", "reparar", "escanear", "escanear"]);
ejecutar("Nave destruida", { ...inicial, integridad: 30 }, ["viajar beta", "viajar gamma", "estado"]);
ejecutar("Caso limite, sin combustible", { ...inicial, combustible: 10 }, ["viajar beta", "estado"]);
