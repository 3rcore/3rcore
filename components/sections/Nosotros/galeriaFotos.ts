// Fotos de la galería de Nosotros (public/images/galeriaNosotros/<nombre>.webp).
// Lista explícita: se retiraron 02, 05, 07, 08, 09, 12 y 24 a pedido del cliente (08 y 24 eran la misma foto);
// 25, 26 y 27 son las del equipo agregadas en dic-2026 (van intercaladas: cada una abre una columna del carrusel).
// Para quitar o sumar una foto, basta con editar esta lista y borrar/agregar el archivo.
export const FOTOS_GALERIA = [
  '25', '01', '03', '04', '06', '10', '11',
  '26', '13', '14', '15', '16', '17', '18',
  '27', '19', '20', '21', '22', '23',
];

/**
 * Orden para el mosaico (v1, inglés/EE.UU.): ahí cada posición tiene un tamaño fijo, así que las fotos verticales
 * (25, 26, 27) van en casillas altas (posiciones 3, 4 y 13) y no en las anchas, donde quedarían recortadas.
 */
export const FOTOS_MOSAICO = [
  '01', '10', '03', '25', '26', '04', '06', '19', '11',
  '13', '14', '15', '16', '27', '21', '20', '17', '23', '18', '22',
].filter((f) => FOTOS_GALERIA.includes(f));

/**
 * Fotos para una columna del carrusel vertical (v2): `cantidad` fotos seguidas desde `desde`, dando la vuelta a
 * la lista. Cada columna necesita ~8 para cubrir su alto sin dejar hueco mientras se desplaza.
 */
export function fotosColumna(desde: number, cantidad = 8): string[] {
  return Array.from({ length: cantidad }, (_, i) => FOTOS_GALERIA[(desde + i) % FOTOS_GALERIA.length]);
}
