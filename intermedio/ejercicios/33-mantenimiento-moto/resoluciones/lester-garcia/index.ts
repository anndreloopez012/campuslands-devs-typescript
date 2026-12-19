export {};

// 33. Plan de mantenimiento moto
// Tematica: motos y mecanica de motos

type TipoServicio = "aceite" | "cadena" | "frenos" | "llantas" | "valvulas";
type EstadoServicio = "al-dia" | "proximo" | "vencido";

interface ReglaServicio {
  readonly tipo: TipoServicio;
  readonly cadaKm: number;
  readonly costoUsd: number;
}

interface RegistroServicio {
  readonly tipo: TipoServicio;
  readonly kmUltimoServicio: number;
}

interface EstadoPlan {
  readonly tipo: TipoServicio;
  readonly estado: EstadoServicio;
  readonly kmRestantes: number;
}

const UMBRAL_PROXIMO_KM = 300;

const REGLAS: ReadonlyMap<TipoServicio, ReglaServicio> = new Map<TipoServicio, ReglaServicio>([
  ["aceite", { tipo: "aceite", cadaKm: 4000, costoUsd: 45 }],
  ["cadena", { tipo: "cadena", cadaKm: 8000, costoUsd: 60 }],
  ["frenos", { tipo: "frenos", cadaKm: 12000, costoUsd: 90 }],
  ["llantas", { tipo: "llantas", cadaKm: 20000, costoUsd: 220 }],
  ["valvulas", { tipo: "valvulas", cadaKm: 24000, costoUsd: 180 }],
]);

function esServicioValido(valor: string): valor is TipoServicio {
  return REGLAS.has(valor as TipoServicio);
}

class Moto {
  private readonly historial = new Map<TipoServicio, number>();
  private kilometraje: number;

  constructor(
    readonly modelo: string,
    kilometrajeInicial: number,
  ) {
    if (kilometrajeInicial < 0) throw new Error("El kilometraje inicial no puede ser negativo");
    this.kilometraje = kilometrajeInicial;
  }

  get km(): number {
    return this.kilometraje;
  }

  recorrer(kilometros: number): void {
    if (kilometros <= 0) throw new Error("Los kilometros recorridos deben ser positivos");
    this.kilometraje += kilometros;
  }

  registrarServicio(tipo: string): boolean {
    if (!esServicioValido(tipo)) return false;
    this.historial.set(tipo, this.kilometraje);
    return true;
  }

  cargarHistorial(registros: readonly RegistroServicio[]): void {
    registros.forEach((registro) => this.historial.set(registro.tipo, registro.kmUltimoServicio));
  }

  estadoDe(tipo: TipoServicio): EstadoPlan {
    const regla = REGLAS.get(tipo);
    if (!regla) throw new Error(`Servicio desconocido: ${tipo}`);
    const ultimo = this.historial.get(tipo) ?? 0;
    const kmRestantes = ultimo + regla.cadaKm - this.kilometraje;
    const estado: EstadoServicio = kmRestantes < 0 ? "vencido" : kmRestantes <= UMBRAL_PROXIMO_KM ? "proximo" : "al-dia";
    return { tipo, estado, kmRestantes };
  }

  plan(): EstadoPlan[] {
    return [...REGLAS.keys()].map((tipo) => this.estadoDe(tipo));
  }

  costoPendiente(): number {
    return this.plan()
      .filter((item) => item.estado !== "al-dia")
      .reduce((total, item) => total + (REGLAS.get(item.tipo)?.costoUsd ?? 0), 0);
  }
}

const moto = new Moto("Yamaha MT-09", 15200);
moto.cargarHistorial([
  { tipo: "aceite", kmUltimoServicio: 11000 },
  { tipo: "cadena", kmUltimoServicio: 8000 },
  { tipo: "frenos", kmUltimoServicio: 3500 },
  { tipo: "llantas", kmUltimoServicio: 0 },
]);

function imprimirPlan(titulo: string): void {
  console.log(`=== ${titulo} (${moto.km} km) ===`);
  moto.plan().forEach((item) => {
    const detalle = item.kmRestantes >= 0 ? `faltan ${item.kmRestantes} km` : `vencido hace ${-item.kmRestantes} km`;
    console.log(`${item.tipo.padEnd(9)} ${item.estado.padEnd(8)} ${detalle}`);
  });
  console.log(`Costo de los servicios pendientes: USD ${moto.costoPendiente()}`);
}

imprimirPlan("Plan de mantenimiento");
console.log(`Registrar 'aceite': ${moto.registrarServicio("aceite")} | registrar 'turbo': ${moto.registrarServicio("turbo")}`);
moto.recorrer(250);
imprimirPlan("Plan despues del servicio y 250 km");

try {
  moto.recorrer(-5);
} catch (error) {
  console.log(`Caso limite, error controlado: ${error instanceof Error ? error.message : "desconocido"}`);
}
