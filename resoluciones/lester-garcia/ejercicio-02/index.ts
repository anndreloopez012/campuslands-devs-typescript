// Ejercicio 2: Tipos primitivos
// Contexto: Motos

const LIMITE_MANTENIMIENTO_KM: number = 3000;

const marca: string = "Yamaha";
const cilindradaCc: number = 689;
const estaEncendida: boolean = false;
const kilometraje: number = 3250;
// null: la moto aun no tiene fecha programada de manera intencional
const proximoMantenimiento: string | null = null;
// undefined: el color todavia no se ha asignado
let colorCarenado: string | undefined;

function necesitaMantenimiento(km: number): boolean {
  return km > LIMITE_MANTENIMIENTO_KM;
}

console.log("=== Ficha tecnica ===");
console.log(`Marca: ${marca}`);
console.log(`Cilindrada: ${cilindradaCc} cc`);
console.log(`Encendida: ${estaEncendida ? "si" : "no"}`);
console.log(`Kilometraje: ${kilometraje} km`);
console.log(`Proximo mantenimiento: ${proximoMantenimiento ?? "sin programar"}`);
console.log(`Color del carenado: ${colorCarenado ?? "sin definir"}`);

if (necesitaMantenimiento(kilometraje)) {
  console.log(`Aviso: supera ${LIMITE_MANTENIMIENTO_KM} km, requiere mantenimiento.`);
} else {
  console.log("Aviso: la moto no requiere mantenimiento todavia.");
}

colorCarenado = "azul";
console.log(`Color asignado despues: ${colorCarenado}`);
