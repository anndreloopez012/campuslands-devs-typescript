export {};

// 46. Catalogo de estilos tattoo
// Tematica: tatuajes

type Estilo = "realismo" | "tradicional" | "minimalista" | "blackwork" | "acuarela";
type ZonaCuerpo = "brazo" | "pierna" | "espalda" | "torso" | "mano";

interface ConId {
  readonly id: string;
}

interface Diseno extends ConId {
  readonly nombre: string;
  readonly estilo: Estilo;
  readonly artista: string;
  readonly zonasRecomendadas: readonly ZonaCuerpo[];
  readonly horasEstimadas: number;
  readonly proximaDisponibilidad: string;
}

// Repositorio generico: guarda y consulta cualquier entidad con id
class Repositorio<T extends ConId> {
  private readonly items = new Map<string, T>();

  agregar(item: T): boolean {
    if (this.items.has(item.id)) return false;
    this.items.set(item.id, item);
    return true;
  }

  obtener(id: string): T | undefined {
    return this.items.get(id);
  }

  todos(): T[] {
    return [...this.items.values()];
  }
}

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const interpretada = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(interpretada.getTime()) && interpretada.toISOString().slice(0, 10) === fecha;
}

function esDisenoValido(diseno: Diseno): boolean {
  return (
    diseno.id.trim() !== "" &&
    diseno.nombre.trim() !== "" &&
    diseno.artista.trim() !== "" &&
    diseno.horasEstimadas > 0 &&
    diseno.zonasRecomendadas.length > 0 &&
    esFechaValida(diseno.proximaDisponibilidad)
  );
}

const TARIFA_HORA_USD = 70;

class ServicioCatalogo {
  private readonly repositorio = new Repositorio<Diseno>();

  registrar(diseno: Diseno): string | undefined {
    if (!esDisenoValido(diseno)) return `${diseno.id || "(sin id)"}: datos invalidos`;
    if (!this.repositorio.agregar(diseno)) return `${diseno.id}: id duplicado`;
    return undefined;
  }

  buscar(filtros: { estilo?: Estilo; zona?: ZonaCuerpo; disponibleDesde?: string; horasMaximas?: number }): Diseno[] {
    return this.repositorio
      .todos()
      .filter(
        (diseno) =>
          (filtros.estilo === undefined || diseno.estilo === filtros.estilo) &&
          (filtros.zona === undefined || diseno.zonasRecomendadas.includes(filtros.zona)) &&
          (filtros.disponibleDesde === undefined || diseno.proximaDisponibilidad <= filtros.disponibleDesde) &&
          (filtros.horasMaximas === undefined || diseno.horasEstimadas <= filtros.horasMaximas),
      )
      .sort((a, b) => a.proximaDisponibilidad.localeCompare(b.proximaDisponibilidad) || a.nombre.localeCompare(b.nombre));
  }

  presupuesto(id: string): number | undefined {
    const diseno = this.repositorio.obtener(id);
    return diseno ? diseno.horasEstimadas * TARIFA_HORA_USD : undefined;
  }

  reportePorEstilo(): Map<Estilo, { disenos: number; horasPromedio: number }> {
    const grupos = new Map<Estilo, Diseno[]>();
    this.repositorio.todos().forEach((diseno) => grupos.set(diseno.estilo, [...(grupos.get(diseno.estilo) ?? []), diseno]));
    const reporte = new Map<Estilo, { disenos: number; horasPromedio: number }>();
    grupos.forEach((lista, estilo) => {
      const promedio = lista.reduce((total, diseno) => total + diseno.horasEstimadas, 0) / lista.length;
      reporte.set(estilo, { disenos: lista.length, horasPromedio: Math.round(promedio * 10) / 10 });
    });
    return reporte;
  }
}

const servicio = new ServicioCatalogo();
const disenos: readonly Diseno[] = [
  { id: "D1", nombre: "Lobo geometrico", estilo: "blackwork", artista: "Rocio", zonasRecomendadas: ["brazo", "pierna"], horasEstimadas: 6, proximaDisponibilidad: "2027-01-10" },
  { id: "D2", nombre: "Rosa clasica", estilo: "tradicional", artista: "Mateo", zonasRecomendadas: ["brazo", "torso"], horasEstimadas: 3, proximaDisponibilidad: "2026-12-28" },
  { id: "D3", nombre: "Retrato de felino", estilo: "realismo", artista: "Rocio", zonasRecomendadas: ["espalda", "torso"], horasEstimadas: 9, proximaDisponibilidad: "2027-02-01" },
  { id: "D4", nombre: "Linea de montanas", estilo: "minimalista", artista: "Lia", zonasRecomendadas: ["brazo", "mano"], horasEstimadas: 1.5, proximaDisponibilidad: "2026-12-23" },
  { id: "D5", nombre: "Medusa en acuarela", estilo: "acuarela", artista: "Lia", zonasRecomendadas: ["pierna"], horasEstimadas: 4, proximaDisponibilidad: "2027-01-05" },
  { id: "D2", nombre: "Duplicado", estilo: "tradicional", artista: "Mateo", zonasRecomendadas: ["mano"], horasEstimadas: 2, proximaDisponibilidad: "2026-12-30" },
  { id: "D6", nombre: "Fecha imposible", estilo: "blackwork", artista: "Mateo", zonasRecomendadas: ["brazo"], horasEstimadas: 2, proximaDisponibilidad: "2026-02-31" },
  { id: "", nombre: "Sin id", estilo: "minimalista", artista: "Lia", zonasRecomendadas: ["mano"], horasEstimadas: 1, proximaDisponibilidad: "2027-01-02" },
];

console.log("=== Carga del catalogo ===");
disenos.forEach((diseno) => {
  const error = servicio.registrar(diseno);
  if (error) console.log(`Rechazado -> ${error}`);
});

function imprimir(titulo: string, lista: readonly Diseno[]): void {
  console.log(`=== ${titulo} ===`);
  if (lista.length === 0) console.log("Sin resultados");
  lista.forEach((diseno) => console.log(`${diseno.id} ${diseno.nombre} (${diseno.estilo}, ${diseno.artista}) ${diseno.horasEstimadas} h, disponible desde ${diseno.proximaDisponibilidad}`));
}

imprimir("Disponibles antes de 2027-01-06", servicio.buscar({ disponibleDesde: "2027-01-06" }));
imprimir("Para el brazo, maximo 4 horas", servicio.buscar({ zona: "brazo", horasMaximas: 4 }));
console.log("=== Reporte por estilo ===");
servicio.reportePorEstilo().forEach((datos, estilo) => console.log(`${estilo}: ${datos.disenos} diseno(s), ${datos.horasPromedio} h en promedio`));
console.log(`Presupuesto de D3: USD ${servicio.presupuesto("D3")} | de un id inexistente: ${servicio.presupuesto("Z9") ?? "no existe"}`);
imprimir("Caso limite, estilo sin disenos (blackwork en la mano)", servicio.buscar({ estilo: "blackwork", zona: "mano" }));
