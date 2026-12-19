export {};

// 34. Subasta de autos de lujo
// Tematica: autos, autos de lujo y vehiculos hiperdeportivos

type EstadoSubasta = "abierta" | "cerrada" | "desierta";

interface Auto {
  readonly marca: string;
  readonly modelo: string;
  readonly anio: number;
}

interface Puja {
  readonly postor: string;
  readonly monto: number;
}

type ResultadoPuja = { readonly aceptada: true } | { readonly aceptada: false; readonly motivo: string };

function esMontoValido(monto: number): boolean {
  return Number.isFinite(monto) && monto > 0;
}

class Subasta<T extends Auto> {
  private readonly pujas: Puja[] = [];
  private estadoActual: EstadoSubasta = "abierta";

  constructor(
    readonly lote: T,
    readonly precioBase: number,
    readonly incrementoMinimo: number,
    readonly precioReserva: number,
  ) {
    if (precioBase <= 0 || incrementoMinimo <= 0 || precioReserva < precioBase) {
      throw new Error("Configuracion de subasta invalida");
    }
  }

  get estado(): EstadoSubasta {
    return this.estadoActual;
  }

  get mejorPuja(): Puja | undefined {
    return this.pujas[this.pujas.length - 1];
  }

  pujar(puja: Puja): ResultadoPuja {
    if (this.estadoActual !== "abierta") return { aceptada: false, motivo: "la subasta no esta abierta" };
    if (puja.postor.trim() === "" || !esMontoValido(puja.monto)) return { aceptada: false, motivo: "datos de puja invalidos" };
    const minimo = this.mejorPuja ? this.mejorPuja.monto + this.incrementoMinimo : this.precioBase;
    if (puja.monto < minimo) return { aceptada: false, motivo: `la puja minima es ${minimo}` };
    if (this.mejorPuja?.postor === puja.postor) return { aceptada: false, motivo: "ya tienes la mejor puja" };
    this.pujas.push(puja);
    return { aceptada: true };
  }

  cerrar(): string {
    const ganadora = this.mejorPuja;
    if (!ganadora || ganadora.monto < this.precioReserva) {
      this.estadoActual = "desierta";
      return `${this.lote.marca} ${this.lote.modelo}: desierta (no se alcanzo la reserva de USD ${this.precioReserva})`;
    }
    this.estadoActual = "cerrada";
    return `${this.lote.marca} ${this.lote.modelo}: vendido a ${ganadora.postor} por USD ${ganadora.monto}`;
  }

  totalPujas(): number {
    return this.pujas.length;
  }
}

interface Hiperdeportivo extends Auto {
  readonly caballosFuerza: number;
}

const subasta1 = new Subasta<Hiperdeportivo>({ marca: "Ferrari", modelo: "SF90", anio: 2021, caballosFuerza: 986 }, 400000, 10000, 450000);
const subasta2 = new Subasta<Auto>({ marca: "Rolls-Royce", modelo: "Phantom", anio: 2015 }, 150000, 5000, 220000);

const intentos: ReadonlyArray<readonly [Subasta<Auto>, Puja]> = [
  [subasta1, { postor: "Lucia", monto: 400000 }],
  [subasta1, { postor: "Omar", monto: 405000 }],
  [subasta1, { postor: "Omar", monto: 420000 }],
  [subasta1, { postor: "Paula", monto: 420000 }],
  [subasta1, { postor: "Paula", monto: 455000 }],
  [subasta1, { postor: "", monto: 500000 }],
  [subasta2, { postor: "Lucia", monto: 160000 }],
  [subasta2, { postor: "Omar", monto: -1 }],
];

console.log("=== Pujas ===");
intentos.forEach(([subasta, puja]) => {
  const resultado = subasta.pujar(puja);
  const texto = resultado.aceptada ? "aceptada" : `rechazada (${resultado.motivo})`;
  console.log(`${subasta.lote.modelo}: ${puja.postor || "(sin nombre)"} ofrece USD ${puja.monto} -> ${texto}`);
});

console.log("=== Cierre ===");
console.log(subasta1.cerrar());
console.log(subasta2.cerrar());
console.log(`Pujas aceptadas: ${subasta1.totalPujas()} y ${subasta2.totalPujas()}`);
console.log(`Despues de cerrar: ${JSON.stringify(subasta1.pujar({ postor: "Tarde", monto: 999999 }))}`);

try {
  new Subasta<Auto>({ marca: "X", modelo: "Y", anio: 2020 }, 1000, 0, 500);
} catch (error) {
  console.log(`Caso limite, error controlado: ${error instanceof Error ? error.message : "desconocido"}`);
}
