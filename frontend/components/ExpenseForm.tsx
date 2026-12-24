"use client";

import { Button, Paper, SimpleGrid, Stack, TextInput, Title } from "@mantine/core";
import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { useCreateExpense } from "@/lib/queries";
import {
  FIELDS,
  hasErrors,
  toExpenseInput,
  validate,
  type FieldErrors,
  type FormValues,
} from "@/lib/validation";

type Props = {
  accountId: number;
  values: FormValues;
  onChange: (change: Partial<FormValues>) => void;
  onReset: () => void;
};

export function ExpenseForm({ accountId, values, onChange, onReset }: Props) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const { create, isPending } = useCreateExpense(accountId, onReset);

  const field = (name: keyof FormValues) => ({
    name,
    value: values[name],
    error: errors[name],
    readOnly: isPending,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      onChange({ [name]: event.currentTarget.value });
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;

    function showErrors(newErrors: FieldErrors) {
      setErrors(newErrors);
      const first = FIELDS.find((name) => newErrors[name]);
      if (first) (form.elements.namedItem(first) as HTMLInputElement).focus();
    }

    const browserErrors = validate(values);
    showErrors(browserErrors);
    if (hasErrors(browserErrors)) return;

    create(toExpenseInput(values), (error) => showErrors(error.fieldErrors));
  }

  return (
    <Paper component="section" withBorder p="md" radius="md">
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="md">
          <Title order={2} size="h4">
            New expense
          </Title>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput label="Date" type="date" required {...field("date")} />
            <TextInput label="Vendor" required {...field("vendor")} />
            <TextInput
              label="Amount, USD"
              inputMode="decimal"
              placeholder="0.00"
              required
              {...field("amount")}
            />
            <TextInput label="Note" {...field("note")} />
          </SimpleGrid>
          <Button type="submit" loading={isPending} style={{ alignSelf: "start" }}>
            Add
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}
