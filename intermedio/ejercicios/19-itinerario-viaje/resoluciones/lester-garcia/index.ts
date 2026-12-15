export {};

// 19. Itinerario de viaje
// Tematica: viajes

type TipoActividad = "traslado" | "alojamiento" | "tour" | "comida";

interface Actividad {
  readonly nombre: string;
  readonly tipo: TipoActividad;
  readonly horaInicio: number;
  readonly duracionHoras: number;
  readonly costoUsd: number;
}

interface DiaViaje {
  readonly dia: number;
  readonly ciudad: string;
  readonly actividades: readonly Actividad[];
}

interface ResumenDia {
  readonly dia: number;
  readonly ciudad: string;
  readonly costo: number;
  readonly horasPlanificadas: number;
  readonly conflictos: number;
}

const HORAS_DIA = 24;
const PRESUPUESTO_USD = 900;

function esActividadValida(actividad: Actividad): boolean {
  return (
    actividad.nombre.trim() !== "" &&
    actividad.horaInicio >= 0 &&
    actividad.duracionHoras > 0 &&
    actividad.horaInicio + actividad.duracionHoras <= HORAS_DIA &&
    actividad.costoUsd >= 0
  );
}

function esDiaValido(dia: DiaViaje): boolean {
  return dia.dia >= 1 && dia.ciudad.trim() !== "" && dia.actividades.every(esActividadValida);
}

function contarConflictos(actividades: readonly Actividad[]): number {
  const ordenadas = [...actividades].sort((a, b) => a.horaInicio - b.horaInicio);
  return ordenadas.reduce((total, actual, indice) => {
    const anterior = ordenadas[indice - 1];
    const seSolapa = anterior !== undefined && anterior.horaInicio + anterior.duracionHoras > actual.horaInicio;
    return total + (seSolapa ? 1 : 0);
  }, 0);
}

function resumirDia(dia: DiaViaje): ResumenDia {
  return {
    dia: dia.dia,
    ciudad: dia.ciudad,
    costo: dia.actividades.reduce((total, actividad) => total + actividad.costoUsd, 0),
    horasPlanificadas: dia.actividades.reduce((total, actividad) => total + actividad.duracionHoras, 0),
    conflictos: contarConflictos(dia.actividades),
  };
}

function costoPorTipo(dias: readonly DiaViaje[]): Record<TipoActividad, number> {
  const costos: Record<TipoActividad, number> = { traslado: 0, alojamiento: 0, tour: 0, comida: 0 };
  dias.forEach((dia) =>
    dia.actividades.forEach((actividad) => {
      costos[actividad.tipo] += actividad.costoUsd;
    }),
  );
  return costos;
}

const itinerario: readonly DiaViaje[] = [
  {
    dia: 1, ciudad: "Lima",
    actividades: [
      { nombre: "Vuelo de llegada", tipo: "traslado", horaInicio: 8, duracionHoras: 3, costoUsd: 180 },
      { nombre: "Hotel Miraflores", tipo: "alojamiento", horaInicio: 14, duracionHoras: 1, costoUsd: 70 },
      { nombre: "Cena de ceviche", tipo: "comida", horaInicio: 20, duracionHoras: 2, costoUsd: 30 },
    ],
  },
  {
    dia: 2, ciudad: "Cusco",
    actividades: [
      { nombre: "Vuelo a Cusco", tipo: "traslado", horaInicio: 7, duracionHoras: 2, costoUsd: 95 },
      { nombre: "Tour de la ciudad", tipo: "tour", horaInicio: 8, duracionHoras: 4, costoUsd: 45 },
      { nombre: "Almuerzo andino", tipo: "comida", horaInicio: 13, duracionHoras: 1, costoUsd: 18 },
    ],
  },
  {
    dia: 3, ciudad: "Valle Sagrado",
    actividades: [
      { nombre: "Excursion a Ollantaytambo", tipo: "tour", horaInicio: 7, duracionHoras: 9, costoUsd: 85 },
      { nombre: "Hotel Valle", tipo: "alojamiento", horaInicio: 18, duracionHoras: 1, costoUsd: 110 },
    ],
  },
  { dia: 4, ciudad: "", actividades: [] },
  { dia: 5, ciudad: "Dato roto", actividades: [{ nombre: "Tour nocturno", tipo: "tour", horaInicio: 22, duracionHoras: 5, costoUsd: 20 }] },
];

const validos = itinerario.filter(esDiaValido);
const resumenes = validos.map(resumirDia);
const costoTotal = resumenes.reduce((total, resumen) => total + resumen.costo, 0);

console.log("=== Itinerario por dia ===");
resumenes.forEach((resumen) => {
  const aviso = resumen.conflictos > 0 ? ` | ATENCION: ${resumen.conflictos} conflicto(s) de horario` : "";
  console.log(`Dia ${resumen.dia} ${resumen.ciudad}: USD ${resumen.costo} | ${resumen.horasPlanificadas} h planificadas${aviso}`);
});
console.log(`Costo por tipo: ${JSON.stringify(costoPorTipo(validos))}`);
console.log(`Costo total: USD ${costoTotal} de ${PRESUPUESTO_USD} (${costoTotal <= PRESUPUESTO_USD ? "dentro" : "fuera"} del presupuesto)`);
console.log(`Dias descartados por datos invalidos: ${itinerario.length - validos.length}`);
console.log(`Caso limite, itinerario vacio: USD ${costoPorTipo([]).tour} en tours`);
