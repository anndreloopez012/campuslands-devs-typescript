export type Destino = {
  ciudad: string;
  pais: string;
  presupuestoUsd: number;
  actividades: string[];
};

export function filtrarPorPresupuesto(destinos: Destino[], presupuestoMaximo: number): Destino[] {
  return destinos.filter((destino) => destino.presupuestoUsd <= presupuestoMaximo);
}

export function formatearDestino(destino: Destino): string {
  const actividades = destino.actividades.join(", ");
  return `${destino.ciudad}, ${destino.pais} - USD ${destino.presupuestoUsd} (${actividades})`;
}
