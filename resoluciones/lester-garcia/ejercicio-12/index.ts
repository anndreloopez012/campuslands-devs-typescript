// Ejercicio 12: Herencia
// Contexto: Personajes de videojuegos MOBA

class HeroeMOBA {
  constructor(
    public readonly nombre: string,
    protected vida: number,
    protected ataque: number,
  ) {}

  get vidaActual(): number {
    return this.vida;
  }

  recibirDano(dano: number): void {
    this.vida = Math.max(0, this.vida - dano);
  }

  habilidadEspecial(): string {
    return `${this.nombre} usa un ataque basico de ${this.ataque} de dano`;
  }
}

class Tanque extends HeroeMOBA {
  constructor(
    nombre: string,
    vida: number,
    ataque: number,
    private readonly armadura: number,
  ) {
    super(nombre, vida, ataque);
  }

  override recibirDano(dano: number): void {
    super.recibirDano(Math.max(0, dano - this.armadura));
  }

  override habilidadEspecial(): string {
    return `${this.nombre} levanta su escudo y reduce ${this.armadura} de dano por golpe`;
  }
}

class Asesino extends HeroeMOBA {
  constructor(
    nombre: string,
    vida: number,
    ataque: number,
    private readonly probabilidadCritico: number,
  ) {
    super(nombre, vida, ataque);
  }

  override habilidadEspecial(): string {
    const critico = this.ataque * 2;
    return `${this.nombre} ataca por la espalda: ${critico} de dano critico (${this.probabilidadCritico}% de probabilidad)`;
  }
}

// Reto extra
class Soporte extends HeroeMOBA {
  constructor(
    nombre: string,
    vida: number,
    ataque: number,
    private readonly curacion: number,
  ) {
    super(nombre, vida, ataque);
  }

  curar(aliado: HeroeMOBA): string {
    return `${this.nombre} cura ${this.curacion} de vida a ${aliado.nombre}`;
  }

  override habilidadEspecial(): string {
    return `${this.nombre} lanza una aura que restaura ${this.curacion} de vida al equipo`;
  }
}

const equipo: HeroeMOBA[] = [
  new Tanque("Bastion", 1200, 60, 25),
  new Asesino("Sombra", 650, 110, 40),
  new Soporte("Aurora", 700, 45, 80),
];

console.log("=== Habilidades especiales ===");
equipo.forEach((heroe) => console.log(heroe.habilidadEspecial()));

const tanque = equipo[0];
if (tanque) {
  tanque.recibirDano(100);
  console.log(`${tanque.nombre} queda con ${tanque.vidaActual} de vida tras recibir 100 de dano`);
}
