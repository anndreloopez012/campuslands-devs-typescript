export {};

// 06. Telemetria de motos deportivas
// Tematica: motos y mecanica de motos

type EstadoSensor = "normal" | "alerta" | "critico";

interface LecturaTelemetria {
  readonly id: number;
  readonly moto: string;
  readonly velocidadKmh: number;
  readonly rpm: number;
  readonly temperaturaMotorC: number;
  readonly presionLlantaPsi: number;
}

interface ReporteMoto {
  readonly moto: string;
  readonly lecturas: number;
  readonly velocidadPromedio: number;
  readonly temperaturaMaxima: number;
  readonly estado: EstadoSensor;
}

const TEMPERATURA_ALERTA_C = 105;
const TEMPERATURA_CRITICA_C = 120;
const PRESION_MINIMA_PSI = 28;
const RPM_MAXIMAS = 14000;

function esLecturaValida(lectura: LecturaTelemetria): boolean {
  const valores = [lectura.velocidadKmh, lectura.rpm, lectura.temperaturaMotorC, lectura.presionLlantaPsi];
  return lectura.moto.trim() !== "" && valores.every((valor) => Number.isFinite(valor) && valor >= 0);
}

function evaluarLectura(lectura: LecturaTelemetria): EstadoSensor {
  if (lectura.temperaturaMotorC >= TEMPERATURA_CRITICA_C || lectura.rpm > RPM_MAXIMAS) return "critico";
  if (lectura.temperaturaMotorC >= TEMPERATURA_ALERTA_C || lectura.presionLlantaPsi < PRESION_MINIMA_PSI) return "alerta";
  return "normal";
}

const SEVERIDAD: Readonly<Record<EstadoSensor, number>> = { normal: 0, alerta: 1, critico: 2 };

function peorEstado(estados: readonly EstadoSensor[]): EstadoSensor {
  return estados.reduce<EstadoSensor>((peor, actual) => (SEVERIDAD[actual] > SEVERIDAD[peor] ? actual : peor), "normal");
}

function agruparPorMoto(lecturas: readonly LecturaTelemetria[]): Map<string, LecturaTelemetria[]> {
  const grupos = new Map<string, LecturaTelemetria[]>();
  lecturas.forEach((lectura) => {
    grupos.set(lectura.moto, [...(grupos.get(lectura.moto) ?? []), lectura]);
  });
  return grupos;
}

function construirReporte(moto: string, lecturas: readonly LecturaTelemetria[]): ReporteMoto {
  const suma = lecturas.reduce((total, lectura) => total + lectura.velocidadKmh, 0);
  return {
    moto,
    lecturas: lecturas.length,
    velocidadPromedio: Math.round((suma / lecturas.length) * 10) / 10,
    temperaturaMaxima: Math.max(...lecturas.map((lectura) => lectura.temperaturaMotorC)),
    estado: peorEstado(lecturas.map(evaluarLectura)),
  };
}

function rankingPorSeveridad(reportes: readonly ReporteMoto[]): ReporteMoto[] {
  return [...reportes].sort(
    (a, b) => SEVERIDAD[b.estado] - SEVERIDAD[a.estado] || b.temperaturaMaxima - a.temperaturaMaxima,
  );
}

const lecturas: readonly LecturaTelemetria[] = [
  { id: 1, moto: "Panigale V4", velocidadKmh: 182, rpm: 11800, temperaturaMotorC: 96, presionLlantaPsi: 32 },
  { id: 2, moto: "Panigale V4", velocidadKmh: 210, rpm: 13200, temperaturaMotorC: 108, presionLlantaPsi: 31 },
  { id: 3, moto: "R6", velocidadKmh: 160, rpm: 12000, temperaturaMotorC: 92, presionLlantaPsi: 33 },
  { id: 4, moto: "R6", velocidadKmh: 175, rpm: 12400, temperaturaMotorC: 95, presionLlantaPsi: 26 },
  { id: 5, moto: "Ninja ZX-10R", velocidadKmh: 240, rpm: 14500, temperaturaMotorC: 123, presionLlantaPsi: 30 },
  { id: 6, moto: "", velocidadKmh: 100, rpm: 8000, temperaturaMotorC: 80, presionLlantaPsi: 32 },
  { id: 7, moto: "Sensor roto", velocidadKmh: -5, rpm: 9000, temperaturaMotorC: 85, presionLlantaPsi: 32 },
];

const validas = lecturas.filter(esLecturaValida);
const reportes = [...agruparPorMoto(validas)].map(([moto, grupo]) => construirReporte(moto, grupo));

console.log("=== Telemetria por moto (de mayor a menor severidad) ===");
rankingPorSeveridad(reportes).forEach((reporte) => {
  console.log(
    `${reporte.moto}: ${reporte.estado.toUpperCase()} | ${reporte.lecturas} lecturas | vel. promedio ${reporte.velocidadPromedio} km/h | temp. max ${reporte.temperaturaMaxima} C`,
  );
});
console.log(`Lecturas descartadas por datos invalidos: ${lecturas.length - validas.length}`);
console.log(`Caso limite, sin lecturas validas: ${agruparPorMoto([]).size} motos`);
