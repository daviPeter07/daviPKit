import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold">__NAME__</h1>
      <p className="text-muted-foreground">O projeto está no ar. Produtos é o módulo de exemplo: use como modelo e depois apague.</p>
      <Link href="/products" className={buttonVariants()}>
        Ver produtos
      </Link>
    </div>
  );
}
