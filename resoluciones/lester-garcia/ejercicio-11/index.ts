// Ejercicio 11: Clases
// Contexto: Sistema de motocicletas

class Motocicleta {
  private kilometraje: number;
  private encendida: boolean = false;

  constructor(
    public readonly marca: string,
    public readonly modelo: string,
    kilometrajeInicial: number = 0,
  ) {
    if (kilometrajeInicial < 0) {
      throw new Error("El kilometraje inicial no puede ser negativo");
    }
    this.kilometraje = kilometrajeInicial;
  }

  get kilometrajeActual(): number {
    return this.kilometraje;
  }

  encender(): void {
    this.encendida = true;
  }

  apagar(): void {
    this.encendida = false;
  }

  recorrer(kilometros: number): void {
    if (!this.encendida) {
      throw new Error("Debes encender la moto antes de recorrer kilometros");
    }
    if (kilometros <= 0) {
      throw new Error("Los kilometros recorridos deben ser mayores a cero");
    }
    this.kilometraje += kilometros;
  }

  obtenerEstado(): string {
    const estado = this.encendida ? "encendida" : "apagada";
    return `${this.marca} ${this.modelo}: ${estado}, ${this.kilometraje} km`;
  }
}

const moto = new Motocicleta("Kawasaki", "Ninja 400", 1200);
console.log(moto.obtenerEstado());

moto.encender();
moto.recorrer(85);
console.log(moto.obtenerEstado());
console.log(`Kilometraje consultado con getter: ${moto.kilometrajeActual}`);

// moto.kilometraje = 0; // Error de TypeScript: kilometraje es private

moto.apagar();
try {
  moto.recorrer(10);
} catch (error) {
  console.log(`Error controlado: ${error instanceof Error ? error.message : "desconocido"}`);
}
