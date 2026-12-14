export {};

// 15. Analizador de sagas sci-fi
// Tematica: ciencia ficcion

interface Entrega {
  readonly titulo: string;
  readonly anio: number;
  readonly recaudacionMillones: number;
  readonly calificacion: number;
}

interface Saga {
  readonly id: number;
  readonly nombre: string;
  readonly universo: string;
  readonly entregas: readonly Entrega[];
}

interface AnalisisSaga {
  readonly nombre: string;
  readonly entregas: number;
  readonly recaudacionTotal: number;
  readonly calificacionPromedio: number;
  readonly mejorEntrega: string;
  readonly tendencia: "sube" | "baja" | "estable";
}

function esEntregaValida(entrega: Entrega): boolean {
  return (
    entrega.titulo.trim() !== "" &&
    entrega.anio >= 1900 &&
    entrega.recaudacionMillones >= 0 &&
    entrega.calificacion >= 0 &&
    entrega.calificacion <= 10
  );
}

function esSagaValida(saga: Saga): boolean {
  return saga.nombre.trim() !== "" && saga.entregas.length > 0 && saga.entregas.every(esEntregaValida);
}

function ordenarCronologicamente(entregas: readonly Entrega[]): Entrega[] {
  return [...entregas].sort((a, b) => a.anio - b.anio);
}

function promedio(valores: readonly number[]): number {
  if (valores.length === 0) return 0;
  return Math.round((valores.reduce((total, valor) => total + valor, 0) / valores.length) * 100) / 100;
}

// Compara la calificacion de la primera y la ultima entrega
function calcularTendencia(entregas: readonly Entrega[]): AnalisisSaga["tendencia"] {
  const cronologicas = ordenarCronologicamente(entregas);
  const primera = cronologicas[0];
  const ultima = cronologicas[cronologicas.length - 1];
  if (!primera || !ultima) return "estable";
  const diferencia = ultima.calificacion - primera.calificacion;
  if (diferencia > 0.3) return "sube";
  if (diferencia < -0.3) return "baja";
  return "estable";
}

function analizarSaga(saga: Saga): AnalisisSaga {
  const mejor = saga.entregas.reduce((actual, entrega) => (entrega.calificacion > actual.calificacion ? entrega : actual));
  return {
    nombre: saga.nombre,
    entregas: saga.entregas.length,
    recaudacionTotal: saga.entregas.reduce((total, entrega) => total + entrega.recaudacionMillones, 0),
    calificacionPromedio: promedio(saga.entregas.map((entrega) => entrega.calificacion)),
    mejorEntrega: mejor.titulo,
    tendencia: calcularTendencia(saga.entregas),
  };
}

function rankingPorRecaudacion(analisis: readonly AnalisisSaga[]): AnalisisSaga[] {
  return [...analisis].sort((a, b) => b.recaudacionTotal - a.recaudacionTotal || a.nombre.localeCompare(b.nombre));
}

const sagas: readonly Saga[] = [
  {
    id: 1, nombre: "Horizonte Cero", universo: "Colonias lunares",
    entregas: [
      { titulo: "Horizonte Cero", anio: 2008, recaudacionMillones: 310, calificacion: 7.6 },
      { titulo: "Horizonte Cero: Eclipse", anio: 2011, recaudacionMillones: 480, calificacion: 8.1 },
      { titulo: "Horizonte Cero: Caida", anio: 2015, recaudacionMillones: 620, calificacion: 8.7 },
    ],
  },
  {
    id: 2, nombre: "Nexo", universo: "Redes neuronales",
    entregas: [
      { titulo: "Nexo", anio: 2013, recaudacionMillones: 540, calificacion: 8.4 },
      { titulo: "Nexo 2", anio: 2017, recaudacionMillones: 410, calificacion: 7.2 },
      { titulo: "Nexo: Final", anio: 2022, recaudacionMillones: 260, calificacion: 5.9 },
    ],
  },
  {
    id: 3, nombre: "Orbita", universo: "Estaciones orbitales",
    entregas: [{ titulo: "Orbita", anio: 2019, recaudacionMillones: 150, calificacion: 7 }],
  },
  { id: 4, nombre: "Saga vacia", universo: "Ninguno", entregas: [] },
  { id: 5, nombre: "Dato roto", universo: "Error", entregas: [{ titulo: "Roto", anio: 2000, recaudacionMillones: -5, calificacion: 11 }] },
];

const validas = sagas.filter(esSagaValida);
const analisis = rankingPorRecaudacion(validas.map(analizarSaga));

console.log("=== Ranking de sagas por recaudacion ===");
analisis.forEach((saga, indice) => {
  console.log(
    `${indice + 1}. ${saga.nombre}: ${saga.entregas} entregas | USD ${saga.recaudacionTotal} M | nota ${saga.calificacionPromedio} | mejor: ${saga.mejorEntrega} | tendencia ${saga.tendencia}`,
  );
});
console.log(`Sagas descartadas por datos invalidos: ${sagas.length - validas.length}`);
console.log(`Caso limite, saga de una sola entrega: tendencia ${calcularTendencia(sagas[2]?.entregas ?? [])}`);
