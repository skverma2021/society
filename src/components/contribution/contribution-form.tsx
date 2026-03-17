"use client";

import { useMemo, useState, type FormEvent } from "react";
import { z } from "zod";
import { createContributionAction } from "@/app/actions/contributions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export type UnitOption = { id: string; label: string };
export type ContributionHeadOption = { id: number; label: string };
export type IndividualOption = { id: string; label: string };
export type ContributionPeriodOption = { id: number; refMonth: number; refYear: number; label?: string };

export type ContributionOptionsPayload = {
  units: UnitOption[];
  contributionHeads: ContributionHeadOption[];
  individuals: IndividualOption[];
  periods: ContributionPeriodOption[];
};

type ContributionFormValues = {
  unitId: string;
  contributionHeadId: string;
  contributionPeriodIds: number[];
  transactionId: string;
  transactionDateTime: string;
  depositedBy: string;
};

type FormErrors = Partial<Record<keyof ContributionFormValues | "root", string>>;

const formSchema = z.object({
  unitId: z.string().uuid("Select a valid unit."),
  contributionHeadId: z
    .string()
    .min(1, "Select contribution head.")
    .transform((value: string) => Number(value))
    .pipe(z.number().int().positive("Select contribution head.")),
  contributionPeriodIds: z.array(z.number().int().positive()).min(1, "Select at least one period."),
  transactionId: z.string().trim().min(1, "Transaction ID is required.").max(100),
  transactionDateTime: z
    .string()
    .min(1, "Transaction date and time is required.")
    .transform((value: string) => new Date(value))
    .refine((value: Date) => !Number.isNaN(value.getTime()), "Provide a valid date and time."),
  depositedBy: z.string().uuid("Select a valid depositor."),
});

function periodText(period: ContributionPeriodOption): string {
  if (period.label) {
    return period.label;
  }

  if (period.refMonth === 0) {
    return `Year ${period.refYear}`;
  }

  return `${period.refYear}-${String(period.refMonth).padStart(2, "0")}`;
}

export function ContributionForm({ data }: { data: ContributionOptionsPayload }) {
  const [values, setValues] = useState<ContributionFormValues>({
    unitId: "",
    contributionHeadId: "",
    contributionPeriodIds: [],
    transactionId: "",
    transactionDateTime: "",
    depositedBy: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const groupedPeriods = useMemo(() => {
    return data.periods.reduce<Record<number, ContributionPeriodOption[]>>((acc, period) => {
      const key = period.refYear;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(period);
      return acc;
    }, {});
  }, [data.periods]);

  const yearKeys = useMemo(() => Object.keys(groupedPeriods).map(Number).sort((a, b) => a - b), [groupedPeriods]);

  function setField<K extends keyof ContributionFormValues>(field: K, value: ContributionFormValues[K]) {
    setValues((current: ContributionFormValues) => ({ ...current, [field]: value }));
    setErrors((current: FormErrors) => ({ ...current, [field]: undefined, root: undefined }));
  }

  function togglePeriod(periodId: number, checked: boolean) {
    setValues((current: ContributionFormValues) => {
      const next = new Set(current.contributionPeriodIds);
      if (checked) {
        next.add(periodId);
      } else {
        next.delete(periodId);
      }
      return { ...current, contributionPeriodIds: Array.from(next) };
    });
    setErrors((current: FormErrors) => ({ ...current, contributionPeriodIds: undefined, root: undefined }));
  }

  function validate() {
    const parsed = formSchema.safeParse(values);
    if (parsed.success) {
      setErrors({});
      return parsed.data;
    }

    const nextErrors: FormErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof ContributionFormValues | undefined;
      if (field && !nextErrors[field]) {
        nextErrors[field] = issue.message;
      }
    }

    nextErrors.root ??= "Please fix validation errors and try again.";
    setErrors(nextErrors);
    return null;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccessMessage(null);

    const payload = validate();
    if (!payload) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createContributionAction(payload);
      if (!result.ok) {
        setErrors((current: FormErrors) => ({
          ...current,
          root: result.error,
        }));
        return;
      }

      setSuccessMessage(`Contribution #${result.data.contributionId} created. Total amount: ${result.data.totalAmount}`);
      setValues({
        unitId: "",
        contributionHeadId: "",
        contributionPeriodIds: [],
        transactionId: "",
        transactionDateTime: "",
        depositedBy: "",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Contribution</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1">
            <Label htmlFor="unitId">Unit</Label>
            <Select id="unitId" value={values.unitId} onChange={(e) => setField("unitId", e.target.value)}>
              <option value="">Select unit</option>
              {data.units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.label}
                </option>
              ))}
            </Select>
            {errors.unitId ? <p className="text-sm text-destructive">{errors.unitId}</p> : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="contributionHeadId">Contribution Head</Label>
            <Select
              id="contributionHeadId"
              value={values.contributionHeadId}
              onChange={(e) => setField("contributionHeadId", e.target.value)}
            >
              <option value="">Select head</option>
              {data.contributionHeads.map((head) => (
                <option key={head.id} value={String(head.id)}>
                  {head.label}
                </option>
              ))}
            </Select>
            {errors.contributionHeadId ? <p className="text-sm text-destructive">{errors.contributionHeadId}</p> : null}
          </div>

          <div className="space-y-2">
            <Label>Contribution Periods</Label>
            <div className="max-h-64 space-y-3 overflow-auto rounded-md border p-3">
              {yearKeys.map((year) => (
                <fieldset key={year} className="space-y-2">
                  <legend className="text-sm font-semibold">{year}</legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(groupedPeriods[year] ?? []).map((period) => {
                      const checked = values.contributionPeriodIds.includes(period.id);
                      return (
                        <label key={period.id} className="flex items-center gap-2 text-sm">
                          <Checkbox checked={checked} onChange={(e) => togglePeriod(period.id, e.currentTarget.checked)} />
                          {periodText(period)}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
            {errors.contributionPeriodIds ? <p className="text-sm text-destructive">{errors.contributionPeriodIds}</p> : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="transactionId">Transaction ID</Label>
            <Input
              id="transactionId"
              value={values.transactionId}
              onChange={(e) => setField("transactionId", e.target.value)}
              placeholder="UPI / bank transfer reference"
            />
            {errors.transactionId ? <p className="text-sm text-destructive">{errors.transactionId}</p> : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="transactionDateTime">Transaction Date & Time</Label>
            <Input
              id="transactionDateTime"
              type="datetime-local"
              value={values.transactionDateTime}
              onChange={(e) => setField("transactionDateTime", e.target.value)}
            />
            {errors.transactionDateTime ? <p className="text-sm text-destructive">{errors.transactionDateTime}</p> : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor="depositedBy">Deposited By</Label>
            <Select
              id="depositedBy"
              value={values.depositedBy}
              onChange={(e) => setField("depositedBy", e.target.value)}
            >
              <option value="">Select individual</option>
              {data.individuals.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.label}
                </option>
              ))}
            </Select>
            {errors.depositedBy ? <p className="text-sm text-destructive">{errors.depositedBy}</p> : null}
          </div>

          {errors.root ? <Alert className="border-destructive text-destructive">{errors.root}</Alert> : null}
          {successMessage ? <Alert className="border-green-600 text-green-700">{successMessage}</Alert> : null}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Record Contribution"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
