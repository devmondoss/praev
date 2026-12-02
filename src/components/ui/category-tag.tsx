import { categoryLabel } from "@/lib/radar";
import { categoryStyle, subcategoryShort, TONE_CLASS } from "@/lib/category-style";
import { cn } from "@/lib/utils";

/**
 * Etiqueta de color del tema: icono + nombre corto («Clima · Lluvia»). El color
 * nunca es la única señal: el texto dice la categoría.
 */
export function CategoryTag({
  category,
  subcategory,
  className,
}: {
  category: string;
  subcategory?: string;
  className?: string;
}) {
  const { short, tone, icon: Icon } = categoryStyle(category, categoryLabel(category));
  const topic = subcategory ? subcategoryShort(subcategory) : null;
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit items-center gap-1 rounded-sm px-1.5 text-[11px] font-semibold uppercase tracking-wide",
        TONE_CLASS[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3" />
      {short}
      {topic ? <span className="font-normal normal-case tracking-normal opacity-90">· {topic}</span> : null}
    </span>
  );
}
