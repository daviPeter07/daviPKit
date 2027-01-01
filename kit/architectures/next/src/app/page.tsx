import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold">__NAME__</h1>
      <p className="text-muted-foreground">O projeto está no ar. Produtos é o módulo de exemplo: use como modelo e depois apague.</p>
      <Link href="/products" className={buttonVariants()}>
        Ver produtos
      </Link>
    </main>
  );
}
