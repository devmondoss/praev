import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t pb-24">
      <div className="flex flex-col gap-3 px-4 py-5 text-[11px] leading-5 text-muted-foreground">
        <p>
          praev no es una casa de apuestas ni reemplaza comunicados oficiales. <strong className="font-bold text-foreground">DEMO</strong>{" "}
          es información de prueba. Funciona en Stellar Testnet.
        </p>
        <nav aria-label="Pie de página">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            <li>
              <Link href="/methodology#fuentes" className="underline underline-offset-4 hover:text-foreground">
                Fuentes
              </Link>
            </li>
            <li>
              <a href="https://github.com/devmondoss/praev" className="underline underline-offset-4 hover:text-foreground">
                Repositorio
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
