"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";

export default function SignInPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Sign In</h1>
      <p className="text-sm text-muted-foreground">Use your OAuth provider to access the society management app.</p>
      <Button onClick={() => signIn("google", { callbackUrl: "/contributions/new" })}>Continue with Google</Button>
    </main>
  );
}
