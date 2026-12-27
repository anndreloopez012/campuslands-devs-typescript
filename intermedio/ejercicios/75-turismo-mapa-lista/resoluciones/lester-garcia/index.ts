export {};

// 75. Lista turistica interactiva
// Tematica: turismo

// --- Dominio -------------------------------------------------------------------
type TipoLugar = "museo" | "naturaleza" | "gastronomia" | "historia" | "mirador";

interface Coordenada {
  readonly lat: number;
  readonly lon: number;
}

interface Lugar {
  readonly id: number;
  readonly nombre: string;
  readonly tipo: TipoLugar;
  readonly ubicacion: Coordenada;
  readonly costoUsd: number;
  readonly favorito: boolean;
  readonly visitado: boolean;
}

// DTOs
interface NuevoLugarDto {
  readonly nombre: string;
  readonly tipo: TipoLugar;
  readonly lat: number;
  readonly lon: number;
  readonly costoUsd: number;
}

interface LugarListadoDto {
  readonly nombre: string;
  readonly tipo: TipoLugar;
  readonly distanciaKm: number;
  readonly marcas: string;
}

class ErrorTurismo extends Error {
  constructor(
    mensaje: string,
    readonly codigo: "VALIDACION" | "NO_EXISTE" | "DUPLICADO",
  ) {
    super(mensaje);
    this.name = "ErrorTurismo";
  }
}

// Distancia entre dos puntos de la Tierra (formula de haversine)
function distanciaKm(a: Coordenada, b: Coordenada): number {
  const rad = (grados: number): number => (grados * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

// --- Repositorio en memoria ---------------------------------------------------
class RepositorioLugares {
  private readonly lugares = new Map<number, Lugar>();
  private contador = 0;

  crear(dto: NuevoLugarDto): Lugar {
    const lugar: Lugar = { id: (this.contador += 1), nombre: dto.nombre.trim(), tipo: dto.tipo, ubicacion: { lat: dto.lat, lon: dto.lon }, costoUsd: dto.costoUsd, favorito: false, visitado: false };
    this.lugares.set(lugar.id, lugar);
    return lugar;
  }

  buscar(id: number): Lugar | undefined {
    return this.lugares.get(id);
  }

  actualizar(lugar: Lugar): void {
    this.lugares.set(lugar.id, lugar);
  }

  todos(): Lugar[] {
    return [...this.lugares.values()];
  }
}

// --- Servicio --------------------------------------------------------------------
class ServicioTurismo {
  constructor(
    private readonly repositorio: RepositorioLugares,
    private readonly hotel: Coordenada,
  ) {}

  registrar(dto: NuevoLugarDto): Lugar {
    const coordenadasValidas = dto.lat >= -90 && dto.lat <= 90 && dto.lon >= -180 && dto.lon <= 180;
    if (dto.nombre.trim() === "" || !coordenadasValidas || dto.costoUsd < 0) throw new ErrorTurismo("el lugar tiene datos invalidos", "VALIDACION");
    if (this.repositorio.todos().some((lugar) => lugar.nombre.toLowerCase() === dto.nombre.trim().toLowerCase())) throw new ErrorTurismo(`"${dto.nombre}" ya esta en la lista`, "DUPLICADO");
    return this.repositorio.crear(dto);
  }

  alternar(id: number, campo: "favorito" | "visitado"): Lugar {
    const lugar = this.repositorio.buscar(id);
    if (!lugar) throw new ErrorTurismo(`el lugar ${id} no existe`, "NO_EXISTE");
    const actualizado = { ...lugar, [campo]: !lugar[campo] };
    this.repositorio.actualizar(actualizado);
    return actualizado;
  }

  listar(filtros: { tipo?: TipoLugar; soloFavoritos?: boolean; pendientes?: boolean; radioKm?: number }): LugarListadoDto[] {
    return this.repositorio
      .todos()
      .map((lugar) => ({ lugar, distancia: distanciaKm(this.hotel, lugar.ubicacion) }))
      .filter(
        ({ lugar, distancia }) =>
          (filtros.tipo === undefined || lugar.tipo === filtros.tipo) &&
          (!filtros.soloFavoritos || lugar.favorito) &&
          (!filtros.pendientes || !lugar.visitado) &&
          (filtros.radioKm === undefined || distancia <= filtros.radioKm),
      )
      .sort((a, b) => a.distancia - b.distancia)
      .map(({ lugar, distancia }) => ({ nombre: lugar.nombre, tipo: lugar.tipo, distanciaKm: Math.round(distancia * 10) / 10, marcas: `${lugar.favorito ? "*" : " "}${lugar.visitado ? "v" : " "}` }));
  }

  // Ruta voraz: desde el hotel, siempre al lugar pendiente mas cercano
  rutaSugerida(): string[] {
    const pendientes = this.repositorio.todos().filter((lugar) => !lugar.visitado);
    const ruta: string[] = [];
    let actual = this.hotel;
    while (pendientes.length > 0) {
      pendientes.sort((a, b) => distanciaKm(actual, a.ubicacion) - distanciaKm(actual, b.ubicacion));
      const siguiente = pendientes.shift();
      if (!siguiente) break;
      ruta.push(`${siguiente.nombre} (${Math.round(distanciaKm(actual, siguiente.ubicacion) * 10) / 10} km)`);
      actual = siguiente.ubicacion;
    }
    return ruta;
  }

  reporte(): { total: number; visitados: number; favoritos: number; presupuestoPendienteUsd: number } {
    const lugares = this.repositorio.todos();
    return {
      total: lugares.length,
      visitados: lugares.filter((lugar) => lugar.visitado).length,
      favoritos: lugares.filter((lugar) => lugar.favorito).length,
      presupuestoPendienteUsd: lugares.filter((lugar) => !lugar.visitado).reduce((total, lugar) => total + lugar.costoUsd, 0),
    };
  }
}

function intentar<T>(descripcion: string, accion: () => T): void {
  try {
    accion();
    console.log(`OK    ${descripcion}`);
  } catch (error) {
    console.log(error instanceof ErrorTurismo ? `ERROR ${descripcion}: [${error.codigo}] ${error.message}` : `ERROR ${descripcion}: inesperado`);
  }
}

const servicio = new ServicioTurismo(new RepositorioLugares(), { lat: -13.5170, lon: -71.9785 });
const nuevos: readonly NuevoLugarDto[] = [
  { nombre: "Plaza de Armas", tipo: "historia", lat: -13.5164, lon: -71.9785, costoUsd: 0 },
  { nombre: "Qorikancha", tipo: "historia", lat: -13.5200, lon: -71.9756, costoUsd: 12 },
  { nombre: "Mercado de San Pedro", tipo: "gastronomia", lat: -13.5217, lon: -71.9814, costoUsd: 8 },
  { nombre: "Mirador de San Cristobal", tipo: "mirador", lat: -13.5128, lon: -71.9814, costoUsd: 0 },
  { nombre: "Sacsayhuaman", tipo: "historia", lat: -13.5088, lon: -71.9817, costoUsd: 20 },
  { nombre: "Museo Inka", tipo: "museo", lat: -13.5155, lon: -71.9791, costoUsd: 6 },
  { nombre: "Plaza de armas", tipo: "historia", lat: -13.5164, lon: -71.9785, costoUsd: 0 },
  { nombre: "Lugar en la luna", tipo: "naturaleza", lat: 95, lon: 10, costoUsd: 0 },
];
nuevos.forEach((dto) => intentar(`registrar ${dto.nombre}`, () => servicio.registrar(dto)));

servicio.alternar(2, "favorito");
servicio.alternar(5, "favorito");
servicio.alternar(1, "visitado");
intentar("marcar el lugar 99 como favorito", () => servicio.alternar(99, "favorito"));

function imprimir(titulo: string, lista: readonly LugarListadoDto[]): void {
  console.log(`=== ${titulo} ===`);
  if (lista.length === 0) console.log("Sin lugares para esos filtros");
  lista.forEach((lugar) => console.log(`[${lugar.marcas}] ${lugar.nombre.padEnd(26)} ${lugar.tipo.padEnd(12)} ${lugar.distanciaKm} km`));
}

imprimir("Todos, del mas cercano al mas lejano (* favorito, v visitado)", servicio.listar({}));
imprimir("Pendientes en 1 km a la redonda", servicio.listar({ pendientes: true, radioKm: 1 }));
imprimir("Favoritos", servicio.listar({ soloFavoritos: true }));
imprimir("Caso limite, naturaleza", servicio.listar({ tipo: "naturaleza" }));
console.log("=== Ruta sugerida para los pendientes ===");
servicio.rutaSugerida().forEach((parada, indice) => console.log(`${indice + 1}. ${parada}`));
console.log(`Reporte: ${JSON.stringify(servicio.reporte())}`);
