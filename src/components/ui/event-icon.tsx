import { eventStyle, TONE_CLASS } from "@/lib/category-style";
import { cn } from "@/lib/utils";

/**
 * Icono del evento en un recuadro del color de su tema: lo primero que se ve de una
 * pregunta. Es decorativo (la etiqueta de al lado ya nombra el tema).
 */
export function EventIcon({
  category,
  subcategory,
  className,
}: {
  category: string;
  subcategory?: string;
  className?: string;
}) {
  const { tone, icon: Icon } = eventStyle(category, subcategory);
  return (
    <span aria-hidden="true" className={cn("flex size-12 shrink-0 items-center justify-center", TONE_CLASS[tone], className)}>
      <Icon className="size-6" strokeWidth={1.75} />
    </span>
  );
}
