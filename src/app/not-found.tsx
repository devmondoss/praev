import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageIntro } from "@/components/ui/page-intro";

export default function NotFound() {
  return (
    <>
      <PageIntro title="No encontramos esta página" lead="El enlace está mal o la pregunta no existe." />
      <Button asChild className="w-fit">
        <Link href="/">Volver al Radar</Link>
      </Button>
    </>
  );
}
