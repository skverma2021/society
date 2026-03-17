import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-start justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold">MSH Society App</h1>
      <p className="text-sm text-muted-foreground">
        Next.js App Router application with Prisma, OAuth, Zod, shadcn/ui, TanStack Query, and React-PDF.
      </p>
      <div className="flex gap-3">
        <Link href="/contributions/new">
          <Button>Go to Contribution Form</Button>
        </Link>
        <Link href="/signin">
          <Button variant="outline">Sign In</Button>
        </Link>
      </div>
    </main>
  );
}
