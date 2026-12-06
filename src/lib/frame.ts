/**
 * Ancho del marco de la app (ADR-037, ajusta ADR-034): columna de teléfono hasta
 * 430 px y más aire en pantallas grandes. La cabecera, las pestañas inferiores y
 * el contenido comparten esta misma clase para que queden alineados. Desde `lg` el marco es una
 * app de escritorio: navegación lateral fija y contenido a su derecha (ADR-057).
 */
export const FRAME = "mx-auto w-full max-w-[430px] md:max-w-[720px] lg:max-w-[1200px]";
