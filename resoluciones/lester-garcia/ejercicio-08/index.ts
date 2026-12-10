// Ejercicio 8: Union Types
// Contexto: Vehiculos deportivos e hiperdeportivos

type Deportivo = {
  tipo: "deportivo";
  modelo: string;
  caballosFuerza: number;
  traccion: "trasera" | "delantera" | "total";
};

type Hiperdeportivo = {
  tipo: "hiperdeportivo";
  modelo: string;
  caballosFuerza: number;
  velocidadMaximaKmh: number;
  produccionLimitada: boolean;
};

// Reto extra
type ElectricoAltoRendimiento = {
  tipo: "electrico";
  modelo: string;
  autonomiaKm: number;
  aceleracion0a100: number;
};

type Vehiculo = Deportivo | Hiperdeportivo | ElectricoAltoRendimiento;

function describirVehiculo(vehiculo: Vehiculo): string {
  switch (vehiculo.tipo) {
    case "deportivo":
      return `${vehiculo.modelo}: deportivo de ${vehiculo.caballosFuerza} CV con traccion ${vehiculo.traccion}`;
    case "hiperdeportivo": {
      const serie = vehiculo.produccionLimitada ? "serie limitada" : "serie regular";
      return `${vehiculo.modelo}: hiperdeportivo de ${vehiculo.caballosFuerza} CV, ${vehiculo.velocidadMaximaKmh} km/h, ${serie}`;
    }
    case "electrico":
      return `${vehiculo.modelo}: electrico con ${vehiculo.autonomiaKm} km de autonomia y 0-100 en ${vehiculo.aceleracion0a100} s`;
  }
}

const garaje: Vehiculo[] = [
  { tipo: "deportivo", modelo: "Mustang GT", caballosFuerza: 480, traccion: "trasera" },
  { tipo: "hiperdeportivo", modelo: "Bugatti Chiron", caballosFuerza: 1500, velocidadMaximaKmh: 420, produccionLimitada: true },
  { tipo: "electrico", modelo: "Rimac Nevera", autonomiaKm: 550, aceleracion0a100: 1.85 },
];

console.log("=== Vehiculos ===");
garaje.forEach((vehiculo) => console.log(describirVehiculo(vehiculo)));
