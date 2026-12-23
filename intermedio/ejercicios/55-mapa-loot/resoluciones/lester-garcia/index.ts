export {};

// 55. Mapa de loot battle royale
// Tematica: videojuegos battle royale

type Zona = "ciudad" | "militar" | "puerto" | "bosque" | "montana";
type Rareza = "comun" | "raro" | "epico" | "legendario";

interface PuntoLoot {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly rareza: Rareza;
  readonly items: number;
}

interface DatosZona {
  readonly zona: Zona;
  readonly puntos: readonly PuntoLoot[];
}

class ErrorMapa extends Error {
  constructor(
    mensaje: string,
    readonly zona: Zona,
    readonly causa: "TIMEOUT" | "SIN_DATOS" | "DATOS_CORRUPTOS",
  ) {
    super(mensaje);
    this.name = "ErrorMapa";
  }
}

const VALOR_RAREZA: Readonly<Record<Rareza, number>> = { comun: 1, raro: 3, epico: 8, legendario: 20 };
const TIMEOUT_MS = 40;

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

// Fuente remota simulada: cada zona responde con una latencia y un resultado distinto
async function pedirZona(zona: Zona): Promise<DatosZona> {
  const latencia: Record<Zona, number> = { ciudad: 10, militar: 15, puerto: 20, bosque: 100, montana: 5 };
  await esperar(latencia[zona]);
  switch (zona) {
    case "ciudad":
      return { zona, puntos: [{ id: "c1", x: 10, y: 20, rareza: "raro", items: 4 }, { id: "c2", x: 14, y: 22, rareza: "comun", items: 6 }, { id: "c3", x: 18, y: 25, rareza: "epico", items: 2 }] };
    case "militar":
      return { zona, puntos: [{ id: "m1", x: 80, y: 75, rareza: "legendario", items: 1 }, { id: "m2", x: 82, y: 70, rareza: "epico", items: 3 }] };
    case "puerto":
      return { zona, puntos: [{ id: "p1", x: 5, y: 90, rareza: "comun", items: 5 }, { id: "p2", x: -3, y: 95, rareza: "raro", items: 2 }] };
    case "bosque":
      return { zona, puntos: [{ id: "b1", x: 50, y: 50, rareza: "comun", items: 3 }] };
    case "montana":
      return { zona, puntos: [] };
  }
}

function validarZona(datos: DatosZona): DatosZona {
  if (datos.puntos.length === 0) throw new ErrorMapa(`la zona ${datos.zona} no tiene puntos de loot`, datos.zona, "SIN_DATOS");
  const validos = datos.puntos.filter((punto) => punto.x >= 0 && punto.y >= 0 && punto.items > 0);
  if (validos.length === 0) throw new ErrorMapa(`la zona ${datos.zona} solo tiene coordenadas invalidas`, datos.zona, "DATOS_CORRUPTOS");
  return { zona: datos.zona, puntos: validos };
}

class CargadorMapa {
  private readonly cache = new Map<Zona, DatosZona>();
  private solicitudes = 0;

  get totalSolicitudes(): number {
    return this.solicitudes;
  }

  async cargar(zona: Zona): Promise<DatosZona> {
    const guardada = this.cache.get(zona);
    if (guardada) return guardada;
    this.solicitudes += 1;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const limite = new Promise<never>((_, rechazar) => {
      temporizador = setTimeout(() => rechazar(new ErrorMapa(`la zona ${zona} no respondio en ${TIMEOUT_MS} ms`, zona, "TIMEOUT")), TIMEOUT_MS);
    });
    try {
      const datos = validarZona(await Promise.race([pedirZona(zona), limite]));
      this.cache.set(zona, datos);
      return datos;
    } finally {
      if (temporizador) clearTimeout(temporizador);
    }
  }
}

function valorZona(datos: DatosZona): number {
  return datos.puntos.reduce((total, punto) => total + VALOR_RAREZA[punto.rareza] * punto.items, 0);
}

async function main(): Promise<void> {
  const cargador = new CargadorMapa();
  const zonas: readonly Zona[] = ["ciudad", "militar", "puerto", "bosque", "montana"];

  console.log("=== Carga concurrente de zonas ===");
  const resultados = await Promise.allSettled(zonas.map((zona) => cargador.cargar(zona)));
  const cargadas: DatosZona[] = [];
  resultados.forEach((resultado, indice) => {
    const zona = zonas[indice];
    if (resultado.status === "fulfilled") {
      cargadas.push(resultado.value);
      console.log(`OK    ${zona}: ${resultado.value.puntos.length} punto(s), valor ${valorZona(resultado.value)}`);
    } else {
      const error = resultado.reason;
      console.log(error instanceof ErrorMapa ? `ERROR ${zona}: [${error.causa}] ${error.message}` : `ERROR ${zona}: inesperado`);
    }
  });

  console.log("=== Ranking de zonas por valor ===");
  [...cargadas].sort((a, b) => valorZona(b) - valorZona(a)).forEach((datos, indice) => console.log(`${indice + 1}. ${datos.zona}: ${valorZona(datos)}`));

  const mejor = cargadas.flatMap((datos) => datos.puntos.map((punto) => ({ zona: datos.zona, punto }))).sort((a, b) => VALOR_RAREZA[b.punto.rareza] * b.punto.items - VALOR_RAREZA[a.punto.rareza] * a.punto.items)[0];
  console.log(mejor ? `Mejor punto: ${mejor.punto.id} en ${mejor.zona} (${mejor.punto.rareza} x${mejor.punto.items})` : "Sin puntos disponibles");

  const antes = cargador.totalSolicitudes;
  await cargador.cargar("ciudad");
  console.log(`Segunda carga de ciudad usa la cache: ${cargador.totalSolicitudes === antes ? "si" : "no"}`);
}

await main();
