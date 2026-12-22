export {};

// 44. Rutas turisticas inteligentes
// Tematica: turismo

type TipoLugar = "museo" | "naturaleza" | "gastronomia" | "historia" | "mirador";

interface Lugar {
  readonly id: string;
  readonly nombre: string;
  readonly tipo: TipoLugar;
  readonly aperturaHora: number;
  readonly cierreHora: number;
  readonly duracionHoras: number;
  readonly costoUsd: number;
  readonly distanciaDesdeHotelKm: number;
}

interface ParadaRuta {
  readonly lugar: Lugar;
  readonly llegada: number;
  readonly salida: number;
}

interface ParametrosRuta {
  readonly horaInicio: number;
  readonly horaFin: number;
  readonly presupuestoUsd: number;
  readonly tiposPreferidos: ReadonlySet<TipoLugar>;
}

const VELOCIDAD_KMH = 20;

function esLugarValido(lugar: Lugar): boolean {
  return (
    lugar.nombre.trim() !== "" &&
    lugar.duracionHoras > 0 &&
    lugar.costoUsd >= 0 &&
    lugar.aperturaHora >= 0 &&
    lugar.cierreHora <= 24 &&
    lugar.aperturaHora + lugar.duracionHoras <= lugar.cierreHora
  );
}

function horas(decimal: number): string {
  const h = Math.floor(decimal);
  const m = Math.round((decimal - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

class PlanificadorRutas {
  private readonly lugares: Lugar[];

  constructor(lugares: readonly Lugar[]) {
    this.lugares = lugares.filter(esLugarValido);
  }

  get disponibles(): number {
    return this.lugares.length;
  }

  // Ruta voraz: en cada paso elige el lugar de mayor interes por hora que aun cabe en horario y presupuesto
  planificar(parametros: ParametrosRuta): { paradas: ParadaRuta[]; costo: number } {
    const paradas: ParadaRuta[] = [];
    const usados = new Set<string>();
    let reloj = parametros.horaInicio;
    let costo = 0;
    let kmAcumulados = 0;

    while (true) {
      const opciones = this.lugares
        .filter((lugar) => !usados.has(lugar.id) && costo + lugar.costoUsd <= parametros.presupuestoUsd)
        .map((lugar) => {
          const traslado = Math.abs(lugar.distanciaDesdeHotelKm - kmAcumulados) / VELOCIDAD_KMH;
          const llegada = Math.max(reloj + traslado, lugar.aperturaHora);
          return { lugar, llegada, salida: llegada + lugar.duracionHoras, traslado };
        })
        .filter((opcion) => opcion.salida <= Math.min(opcion.lugar.cierreHora, parametros.horaFin))
        .sort((a, b) => this.interes(b.lugar, parametros) / (b.traslado + b.lugar.duracionHoras) - this.interes(a.lugar, parametros) / (a.traslado + a.lugar.duracionHoras) || a.lugar.nombre.localeCompare(b.lugar.nombre));

      const elegida = opciones[0];
      if (!elegida) break;
      paradas.push({ lugar: elegida.lugar, llegada: elegida.llegada, salida: elegida.salida });
      usados.add(elegida.lugar.id);
      reloj = elegida.salida;
      costo += elegida.lugar.costoUsd;
      kmAcumulados = elegida.lugar.distanciaDesdeHotelKm;
    }
    return { paradas, costo };
  }

  private interes(lugar: Lugar, parametros: ParametrosRuta): number {
    return parametros.tiposPreferidos.has(lugar.tipo) ? 10 : 5;
  }
}

const lugares: readonly Lugar[] = [
  { id: "L1", nombre: "Museo del Oro", tipo: "museo", aperturaHora: 9, cierreHora: 17, duracionHoras: 2, costoUsd: 8, distanciaDesdeHotelKm: 2 },
  { id: "L2", nombre: "Parque Ecologico", tipo: "naturaleza", aperturaHora: 8, cierreHora: 18, duracionHoras: 3, costoUsd: 5, distanciaDesdeHotelKm: 9 },
  { id: "L3", nombre: "Mercado Central", tipo: "gastronomia", aperturaHora: 7, cierreHora: 15, duracionHoras: 1.5, costoUsd: 12, distanciaDesdeHotelKm: 3 },
  { id: "L4", nombre: "Fortaleza Antigua", tipo: "historia", aperturaHora: 10, cierreHora: 16, duracionHoras: 2, costoUsd: 10, distanciaDesdeHotelKm: 6 },
  { id: "L5", nombre: "Mirador del Valle", tipo: "mirador", aperturaHora: 6, cierreHora: 20, duracionHoras: 1, costoUsd: 0, distanciaDesdeHotelKm: 12 },
  { id: "L6", nombre: "Catedral cerrada", tipo: "historia", aperturaHora: 12, cierreHora: 13, duracionHoras: 3, costoUsd: 0, distanciaDesdeHotelKm: 1 },
  { id: "L7", nombre: "", tipo: "museo", aperturaHora: 9, cierreHora: 17, duracionHoras: 1, costoUsd: 3, distanciaDesdeHotelKm: 2 },
];

const planificador = new PlanificadorRutas(lugares);
const casos: ReadonlyArray<{ titulo: string; parametros: ParametrosRuta }> = [
  { titulo: "Dia completo, prefiere historia y museos", parametros: { horaInicio: 8, horaFin: 19, presupuestoUsd: 40, tiposPreferidos: new Set<TipoLugar>(["historia", "museo"]) } },
  { titulo: "Medio dia con presupuesto de USD 10", parametros: { horaInicio: 9, horaFin: 14, presupuestoUsd: 10, tiposPreferidos: new Set<TipoLugar>(["gastronomia"]) } },
  { titulo: "Limite: ventana de 30 minutos", parametros: { horaInicio: 9, horaFin: 9.5, presupuestoUsd: 100, tiposPreferidos: new Set<TipoLugar>() } },
];

console.log(`Lugares validos: ${planificador.disponibles} de ${lugares.length}`);
casos.forEach(({ titulo, parametros }) => {
  const ruta = planificador.planificar(parametros);
  console.log(`=== ${titulo} ===`);
  if (ruta.paradas.length === 0) console.log("No hay paradas posibles con esas condiciones");
  ruta.paradas.forEach((parada, indice) => console.log(`${indice + 1}. ${horas(parada.llegada)}-${horas(parada.salida)} ${parada.lugar.nombre} (${parada.lugar.tipo}) USD ${parada.lugar.costoUsd}`));
  console.log(`Costo total: USD ${ruta.costo}`);
});
