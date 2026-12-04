import { Card } from "./Card";
import { PageHeader } from "./PageHeader";

export function ModulePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card className="grid place-items-center py-20 text-center">
        <p className="text-sm text-fg">Módulo en preparación</p>
        <p className="mt-1 text-xs text-muted">Se desarrollará en una próxima entrega.</p>
      </Card>
    </>
  );
}
