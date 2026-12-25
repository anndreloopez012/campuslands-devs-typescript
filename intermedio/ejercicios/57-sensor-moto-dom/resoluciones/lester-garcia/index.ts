export {};

// 57. Panel DOM de sensores moto
// Tematica: motos y mecanica de motos

type TipoSensor = "temperatura" | "presion-llanta" | "rpm" | "bateria";
type Estado = "normal" | "alerta" | "critico";

interface Lectura {
  readonly sensor: TipoSensor;
  readonly valor: number;
  readonly instante: number;
}

// Arbol de nodos que imita el DOM sin depender del navegador
interface Nodo {
  readonly etiqueta: "panel" | "seccion" | "fila" | "alerta";
  readonly atributos: Readonly<Record<string, string>>;
  readonly texto: string;
  readonly hijos: readonly Nodo[];
}

const LIMITES: Readonly<Record<TipoSensor, { alerta: number; critico: number; unidad: string; invertido: boolean }>> = {
  temperatura: { alerta: 105, critico: 120, unidad: "C", invertido: false },
  "presion-llanta": { alerta: 30, critico: 26, unidad: "psi", invertido: true },
  rpm: { alerta: 12500, critico: 14000, unidad: "rpm", invertido: false },
  bateria: { alerta: 12, critico: 11, unidad: "V", invertido: true },
};

class ErrorSensor extends Error {
  constructor(
    mensaje: string,
    readonly sensor: TipoSensor | "desconocido",
  ) {
    super(mensaje);
    this.name = "ErrorSensor";
  }
}

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

// Fuente asincrona de lecturas: simula un puerto serial que entrega datos con retraso
async function* flujoDeLecturas(): AsyncGenerator<Lectura> {
  const datos: ReadonlyArray<readonly [TipoSensor, number]> = [
    ["temperatura", 92], ["rpm", 8200], ["bateria", 12.6], ["presion-llanta", 32],
    ["temperatura", 108], ["rpm", 13100], ["presion-llanta", 27], ["bateria", 10.8],
    ["temperatura", 121], ["rpm", -5], ["rpm", 9000],
  ];
  for (const [indice, [sensor, valor]] of datos.entries()) {
    await esperar(2);
    yield { sensor, valor, instante: indice * 500 };
  }
}

function validar(lectura: Lectura): Lectura {
  if (!Number.isFinite(lectura.valor) || lectura.valor < 0) {
    throw new ErrorSensor(`lectura imposible de ${lectura.sensor}: ${lectura.valor}`, lectura.sensor);
  }
  return lectura;
}

function evaluar(lectura: Lectura): Estado {
  const limite = LIMITES[lectura.sensor];
  if (limite.invertido) return lectura.valor <= limite.critico ? "critico" : lectura.valor <= limite.alerta ? "alerta" : "normal";
  return lectura.valor >= limite.critico ? "critico" : lectura.valor >= limite.alerta ? "alerta" : "normal";
}

function nodo(etiqueta: Nodo["etiqueta"], texto: string, atributos: Record<string, string> = {}, hijos: readonly Nodo[] = []): Nodo {
  return { etiqueta, texto, atributos, hijos };
}

class PanelSensores {
  private readonly ultimas = new Map<TipoSensor, Lectura>();
  private readonly alertas: string[] = [];

  actualizar(lectura: Lectura): void {
    this.ultimas.set(lectura.sensor, lectura);
    const estado = evaluar(lectura);
    if (estado !== "normal") this.alertas.push(`${lectura.sensor} en ${estado} (${lectura.valor} ${LIMITES[lectura.sensor].unidad}) a los ${lectura.instante} ms`);
  }

  construir(): Nodo {
    const filas = [...this.ultimas.values()].map((lectura) =>
      nodo("fila", `${lectura.sensor}: ${lectura.valor} ${LIMITES[lectura.sensor].unidad}`, { estado: evaluar(lectura) }),
    );
    return nodo("panel", "Panel de la moto", { id: "panel-principal" }, [
      nodo("seccion", "Ultimas lecturas", {}, filas),
      nodo("seccion", `Alertas (${this.alertas.length})`, {}, this.alertas.map((alerta) => nodo("alerta", alerta))),
    ]);
  }
}

function renderizar(raiz: Nodo, nivel = 0): string {
  const atributos = Object.entries(raiz.atributos).map(([clave, valor]) => ` ${clave}="${valor}"`).join("");
  const propia = `${"  ".repeat(nivel)}<${raiz.etiqueta}${atributos}> ${raiz.texto}`;
  return [propia, ...raiz.hijos.map((hijo) => renderizar(hijo, nivel + 1))].join("\n");
}

async function main(): Promise<void> {
  const panel = new PanelSensores();
  let descartadas = 0;
  for await (const lectura of flujoDeLecturas()) {
    try {
      panel.actualizar(validar(lectura));
    } catch (error) {
      if (!(error instanceof ErrorSensor)) throw error;
      descartadas += 1;
      console.log(`Lectura descartada: ${error.message}`);
    }
  }
  console.log("=== Panel final ===");
  console.log(renderizar(panel.construir()));
  console.log(`Lecturas descartadas: ${descartadas}`);
  console.log(`Caso limite, panel sin datos: ${renderizar(new PanelSensores().construir()).split("\n").length} lineas`);
}

await main();
