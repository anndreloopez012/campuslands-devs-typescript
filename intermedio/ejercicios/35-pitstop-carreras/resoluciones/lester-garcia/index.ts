export {};

// 35. Estrategia de pit stop
// Tematica: carreras

type Compuesto = "blando" | "medio" | "duro";
type Decision = { readonly accion: "continuar" } | { readonly accion: "entrar-a-boxes"; readonly compuesto: Compuesto; readonly motivo: string };

interface PerfilCompuesto {
  readonly vueltasUtiles: number;
  readonly ventajaSegundos: number;
}

const PERFILES: Readonly<Record<Compuesto, PerfilCompuesto>> = {
  blando: { vueltasUtiles: 14, ventajaSegundos: 0.9 },
  medio: { vueltasUtiles: 24, ventajaSegundos: 0.4 },
  duro: { vueltasUtiles: 36, ventajaSegundos: 0 },
};

const COSTO_PIT_SEGUNDOS = 21;
const VUELTAS_TOTALES = 52;
const DEGRADACION_POR_VUELTA = 0.07;
const TIEMPO_BASE_VUELTA = 90;

function esCompuesto(valor: string): valor is Compuesto {
  return valor === "blando" || valor === "medio" || valor === "duro";
}

class Neumatico {
  private vueltas = 0;

  constructor(readonly compuesto: Compuesto) {}

  get desgaste(): number {
    return this.vueltas / PERFILES[this.compuesto].vueltasUtiles;
  }

  get vueltasHechas(): number {
    return this.vueltas;
  }

  avanzar(): void {
    this.vueltas += 1;
  }

  tiempoVuelta(): number {
    const extra = Math.max(0, this.vueltas - PERFILES[this.compuesto].vueltasUtiles) * 0.25;
    return TIEMPO_BASE_VUELTA - PERFILES[this.compuesto].ventajaSegundos + this.vueltas * DEGRADACION_POR_VUELTA + extra;
  }
}

class Estrategia {
  private neumatico: Neumatico;
  private tiempoTotal = 0;
  private readonly paradas: string[] = [];

  constructor(
    readonly nombre: string,
    inicial: Compuesto,
    private readonly planDeParadas: ReadonlyMap<number, Compuesto>,
  ) {
    this.neumatico = new Neumatico(inicial);
  }

  decidir(vuelta: number): Decision {
    const planificado = this.planDeParadas.get(vuelta);
    if (planificado) return { accion: "entrar-a-boxes", compuesto: planificado, motivo: "parada planificada" };
    if (this.neumatico.desgaste >= 1.1) return { accion: "entrar-a-boxes", compuesto: "duro", motivo: "desgaste critico" };
    return { accion: "continuar" };
  }

  correr(): { tiempo: number; paradas: readonly string[] } {
    for (let vuelta = 1; vuelta <= VUELTAS_TOTALES; vuelta += 1) {
      const decision = this.decidir(vuelta);
      if (decision.accion === "entrar-a-boxes") {
        this.tiempoTotal += COSTO_PIT_SEGUNDOS;
        this.neumatico = new Neumatico(decision.compuesto);
        this.paradas.push(`vuelta ${vuelta}: ${decision.compuesto} (${decision.motivo})`);
      }
      this.tiempoTotal += this.neumatico.tiempoVuelta();
      this.neumatico.avanzar();
    }
    return { tiempo: Math.round(this.tiempoTotal * 10) / 10, paradas: this.paradas };
  }
}

function formatear(segundos: number): string {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const resto = (segundos % 60).toFixed(1).padStart(4, "0");
  return `${horas}h ${String(minutos).padStart(2, "0")}m ${resto}s`;
}

function construirPlan(entradas: ReadonlyArray<readonly [number, string]>): Map<number, Compuesto> {
  const plan = new Map<number, Compuesto>();
  entradas.forEach(([vuelta, compuesto]) => {
    if (esCompuesto(compuesto) && vuelta >= 1 && vuelta <= VUELTAS_TOTALES) plan.set(vuelta, compuesto);
  });
  return plan;
}

const candidatas: ReadonlyArray<{ nombre: string; inicial: Compuesto; plan: Map<number, Compuesto> }> = [
  { nombre: "Una parada (medio-duro)", inicial: "medio", plan: construirPlan([[22, "duro"]]) },
  { nombre: "Dos paradas (blando-medio-duro)", inicial: "blando", plan: construirPlan([[13, "medio"], [34, "duro"]]) },
  { nombre: "Sin paradas planificadas", inicial: "duro", plan: construirPlan([]) },
  { nombre: "Plan con datos invalidos", inicial: "medio", plan: construirPlan([[20, "ultrablando"], [99, "duro"], [26, "duro"]]) },
];

const resultados = candidatas
  .map((candidata) => ({ nombre: candidata.nombre, ...new Estrategia(candidata.nombre, candidata.inicial, candidata.plan).correr() }))
  .sort((a, b) => a.tiempo - b.tiempo);

console.log("=== Comparacion de estrategias ===");
resultados.forEach((resultado, indice) => {
  console.log(`${indice + 1}. ${resultado.nombre}: ${formatear(resultado.tiempo)} | paradas: ${resultado.paradas.join("; ") || "ninguna"}`);
});
const mejor = resultados[0];
console.log(mejor ? `Estrategia recomendada: ${mejor.nombre}` : "Sin estrategias");
console.log(`Caso limite, compuesto 'ultrablando' valido: ${esCompuesto("ultrablando")}`);
