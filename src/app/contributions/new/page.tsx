"use client";

import { useQuery } from "@tanstack/react-query";
import { ContributionForm, type ContributionOptionsPayload } from "@/components/contribution/contribution-form";

async function getContributionOptions(): Promise<ContributionOptionsPayload> {
  const response = await fetch("/api/contribution-options", {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to load contribution options.");
  }

  return response.json() as Promise<ContributionOptionsPayload>;
}

export default function CreateContributionPage() {
  const query = useQuery({
    queryKey: ["contribution-options"],
    queryFn: getContributionOptions,
  });

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="text-2xl font-semibold">Contributions</h1>
      <p className="text-sm text-muted-foreground">Create a payment transaction and map it to one or more periods.</p>

      {query.isLoading ? <p>Loading options...</p> : null}
      {query.isError ? <p className="text-destructive">Failed to load form options.</p> : null}
      {query.data ? <ContributionForm data={query.data} /> : null}
    </main>
  );
}
