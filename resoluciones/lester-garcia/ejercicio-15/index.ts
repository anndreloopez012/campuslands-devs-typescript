import personajesIniciales from "./datos.json" with { type: "json" };

// Ejercicio 15: Proyecto Final Integrador
// Contexto: Gestor de personajes RPG con TypeScript

type Rareza = "comun" | "raro" | "epico" | "legendario";

interface Equipo {
  nombre: string;
  rareza: Rareza;
  poder: number;
}

interface Personaje {
  id: string;
  nombre: string;
  clase: string;
  nivel: number;
  puntosVida: number;
  inventario?: Equipo[];
}

const BONUS_RAREZA: Record<Rareza, number> = {
  comun: 1,
  raro: 2,
  epico: 4,
  legendario: 8,
};

function buscarPor<T, K extends keyof T>(elementos: T[], campo: K, valor: T[K]): T[] {
  return elementos.filter((elemento) => elemento[campo] === valor);
}

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

class GestorPersonajes {
  private personajes: Personaje[] = [];

  async cargarDatosIniciales(datos: Personaje[]): Promise<void> {
    await esperar(200);
    datos.forEach((personaje) => this.registrar(personaje));
  }

  registrar(personaje: Personaje): void {
    if (personaje.nivel < 0) {
      throw new Error(`El nivel de ${personaje.nombre} no puede ser negativo`);
    }
    if (this.personajes.some((existente) => existente.id === personaje.id)) {
      throw new Error(`Ya existe un personaje con id ${personaje.id}`);
    }
    this.personajes.push({ ...personaje });
  }

  listar(): Personaje[] {
    return [...this.personajes];
  }

  listarPorClase(clase: string): Personaje[] {
    return buscarPor(this.personajes, "clase", clase);
  }

  subirNivel(id: string, niveles: number = 1): Personaje {
    if (niveles <= 0) {
      throw new Error("Los niveles a subir deben ser mayores a cero");
    }
    const personaje = buscarPor(this.personajes, "id", id)[0];
    if (!personaje) {
      throw new Error(`No existe el personaje ${id}`);
    }
    personaje.nivel += niveles;
    return personaje;
  }

  equipar(id: string, equipo: Equipo): void {
    const personaje = buscarPor(this.personajes, "id", id)[0];
    if (!personaje) {
      throw new Error(`No existe el personaje ${id}`);
    }
    personaje.inventario = [...(personaje.inventario ?? []), equipo];
  }

  calcularPoderTotal(personaje: Personaje): number {
    const poderEquipo = (personaje.inventario ?? []).reduce(
      (total, pieza) => total + pieza.poder * BONUS_RAREZA[pieza.rareza],
      0,
    );
    return personaje.nivel * 10 + poderEquipo;
  }
}

function describir(gestor: GestorPersonajes, personaje: Personaje): string {
  return `${personaje.nombre} (${personaje.clase}) nivel ${personaje.nivel} - poder ${gestor.calcularPoderTotal(personaje)}`;
}

async function main(): Promise<void> {
  const gestor = new GestorPersonajes();
  await gestor.cargarDatosIniciales(personajesIniciales);

  gestor.registrar({ id: "P-04", nombre: "Kael", clase: "Guerrero", nivel: 3, puntosVida: 120 });
  gestor.subirNivel("P-01", 2);
  gestor.equipar("P-02", { nombre: "Espada de alba", rareza: "epico", poder: 12 });

  console.log("=== Personajes ===");
  gestor.listar().forEach((personaje) => console.log(describir(gestor, personaje)));

  console.log("=== Guerreros ===");
  gestor.listarPorClase("Guerrero").forEach((personaje) => console.log(describir(gestor, personaje)));

  const casosInvalidos: Array<() => void> = [
    () => gestor.registrar({ id: "P-05", nombre: "Fallo", clase: "Maga", nivel: -1, puntosVida: 10 }),
    () => gestor.registrar({ id: "P-01", nombre: "Repetido", clase: "Maga", nivel: 1, puntosVida: 10 }),
    () => gestor.subirNivel("P-99"),
  ];
  casosInvalidos.forEach((caso) => {
    try {
      caso();
    } catch (error) {
      console.log(`Error controlado: ${error instanceof Error ? error.message : "desconocido"}`);
    }
  });

  console.log(`Total registrados: ${gestor.listar().length}`);
}

await main();
