import { Card } from "@/components/ui/Card";
import { UI_STRINGS } from "@/lib/i18n";

export function WhySection() {
  return (
    <section aria-labelledby="why-heading" className="space-y-3">
      <h2 id="why-heading" className="text-base font-semibold text-fg">
        {UI_STRINGS.home.whyHeading}
      </h2>
      <div className="grid gap-3 md:grid-cols-3">
        {UI_STRINGS.home.whyPoints.map((pt) => (
          <Card key={pt.title}>
            <h3 className="text-sm font-semibold text-fg">{pt.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-fg-muted">{pt.body}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
