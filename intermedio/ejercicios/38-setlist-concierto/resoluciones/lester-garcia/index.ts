export {};

// 38. Setlist de concierto
// Tematica: musica

type Energia = "baja" | "media" | "alta";
type MomentoShow = "apertura" | "desarrollo" | "cierre";

interface Cancion {
  readonly titulo: string;
  readonly duracionMin: number;
  readonly energia: Energia;
  readonly popularidad: number;
  readonly esBalada: boolean;
}

interface Slot {
  readonly momento: MomentoShow;
  readonly cancion: Cancion;
}

const DURACION_SHOW_MIN = 40;
const PESO_ENERGIA: Readonly<Record<Energia, number>> = { baja: 1, media: 2, alta: 3 };

// Energia ideal por momento del show
const ENERGIA_IDEAL: Readonly<Record<MomentoShow, Energia>> = { apertura: "alta", desarrollo: "media", cierre: "alta" };

function esCancionValida(cancion: Cancion): boolean {
  return cancion.titulo.trim() !== "" && cancion.duracionMin > 0 && cancion.popularidad >= 0 && cancion.popularidad <= 100;
}

function puntaje(cancion: Cancion, momento: MomentoShow): number {
  const bonusEnergia = cancion.energia === ENERGIA_IDEAL[momento] ? 20 : 0;
  return cancion.popularidad + bonusEnergia;
}

class Setlist {
  private readonly slots: Slot[] = [];

  constructor(readonly capacidadMin: number) {}

  get duracion(): number {
    return this.slots.reduce((total, slot) => total + slot.cancion.duracionMin, 0);
  }

  // reservaMin deja espacio libre para una cancion que se agregara despues (por ejemplo, el cierre)
  puedeAgregar(cancion: Cancion, reservaMin: number = 0): string | undefined {
    if (this.slots.some((slot) => slot.cancion.titulo === cancion.titulo)) return "ya esta en el setlist";
    if (this.duracion + cancion.duracionMin + reservaMin > this.capacidadMin) return "excede la duracion del show";
    const ultima = this.slots[this.slots.length - 1];
    if (ultima && ultima.cancion.esBalada && cancion.esBalada) return "no pueden ir dos baladas seguidas";
    return undefined;
  }

  agregar(momento: MomentoShow, cancion: Cancion): boolean {
    if (this.puedeAgregar(cancion) !== undefined) return false;
    this.slots.push({ momento, cancion });
    return true;
  }

  energiaPromedio(): number {
    if (this.slots.length === 0) return 0;
    return Math.round((this.slots.reduce((total, slot) => total + PESO_ENERGIA[slot.cancion.energia], 0) / this.slots.length) * 100) / 100;
  }

  lista(): readonly Slot[] {
    return this.slots;
  }
}

function elegirMejor(candidatas: readonly Cancion[], momento: MomentoShow, setlist: Setlist, reservaMin: number = 0): Cancion | undefined {
  return candidatas
    .filter((cancion) => setlist.puedeAgregar(cancion, reservaMin) === undefined)
    .sort((a, b) => puntaje(b, momento) - puntaje(a, momento) || a.titulo.localeCompare(b.titulo))[0];
}

// El cierre se elige antes de llenar el desarrollo para que siempre tenga lugar y energia alta
function armarSetlist(repertorio: readonly Cancion[]): Setlist {
  const setlist = new Setlist(DURACION_SHOW_MIN);
  const validas = repertorio.filter(esCancionValida);

  const apertura = elegirMejor(validas, "apertura", setlist);
  if (apertura) setlist.agregar("apertura", apertura);

  const cierre = elegirMejor(validas, "cierre", setlist);
  const reserva = cierre?.duracionMin ?? 0;

  const paraDesarrollo = validas.filter((cancion) => cancion.titulo !== cierre?.titulo);
  for (let i = 0; i < 4; i += 1) {
    const mejor = elegirMejor(paraDesarrollo, "desarrollo", setlist, reserva);
    if (mejor) setlist.agregar("desarrollo", mejor);
  }

  if (cierre && setlist.puedeAgregar(cierre) === undefined) setlist.agregar("cierre", cierre);
  return setlist;
}

const repertorio: readonly Cancion[] = [
  { titulo: "Fuego Lento", duracionMin: 4, energia: "alta", popularidad: 92, esBalada: false },
  { titulo: "Luz de Agosto", duracionMin: 5, energia: "baja", popularidad: 88, esBalada: true },
  { titulo: "Ciudad Dormida", duracionMin: 4, energia: "media", popularidad: 80, esBalada: false },
  { titulo: "Marea Alta", duracionMin: 6, energia: "media", popularidad: 76, esBalada: false },
  { titulo: "Tu Nombre", duracionMin: 5, energia: "baja", popularidad: 85, esBalada: true },
  { titulo: "Salto Mortal", duracionMin: 3, energia: "alta", popularidad: 90, esBalada: false },
  { titulo: "Ultimo Tren", duracionMin: 7, energia: "media", popularidad: 70, esBalada: false },
  { titulo: "Sin Duracion", duracionMin: 0, energia: "alta", popularidad: 99, esBalada: false },
  { titulo: "", duracionMin: 3, energia: "alta", popularidad: 50, esBalada: false },
];

const setlist = armarSetlist(repertorio);

console.log(`=== Setlist de ${DURACION_SHOW_MIN} minutos ===`);
setlist.lista().forEach((slot, indice) => {
  console.log(`${indice + 1}. [${slot.momento}] ${slot.cancion.titulo} (${slot.cancion.duracionMin} min, energia ${slot.cancion.energia})`);
});
console.log(`Duracion total: ${setlist.duracion} min | energia promedio ${setlist.energiaPromedio()}`);
console.log(`Canciones descartadas por datos invalidos: ${repertorio.filter((cancion) => !esCancionValida(cancion)).length}`);
const yaIncluida = repertorio.find((cancion) => cancion.titulo === "Fuego Lento");
console.log(`Intentar repetir una cancion: ${yaIncluida ? setlist.puedeAgregar(yaIncluida) ?? "permitido" : "no existe"}`);
console.log(`Caso limite, setlist sin canciones: energia ${new Setlist(10).energiaPromedio()}`);
