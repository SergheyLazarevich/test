"use client";

import { Select, Stack } from "@mantine/core";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountExpenses } from "@/components/AccountExpenses";
import { ExpenseForm } from "@/components/ExpenseForm";
import { ErrorMessage, Loading } from "@/components/states";
import { today } from "@/lib/format";
import { useAccounts } from "@/lib/queries";
import type { FormValues } from "@/lib/validation";

const urlFor = (accountId: number | string) => `/?account=${accountId}`;

const emptyForm = (): FormValues => ({ date: today(), vendor: "", amount: "", note: "" });

export function ExpensesPage() {
  const param = useSearchParams().get("account");
  const accounts = useAccounts();
  const firstId = accounts.data?.[0]?.id;

  const [drafts, setDrafts] = useState<Record<number, FormValues | undefined>>({});

  function changeDraft(accountId: number, change: Partial<FormValues>) {
    setDrafts((current) => ({
      ...current,
      [accountId]: { ...(current[accountId] ?? emptyForm()), ...change },
    }));
  }

  useEffect(() => {
    if (param === null && firstId !== undefined) {
      window.history.replaceState(null, "", urlFor(firstId));
    }
  }, [param, firstId]);

  if (accounts.isPending) return <Loading />;
  if (accounts.isError) {
    return (
      <ErrorMessage
        title="Could not load accounts"
        text={accounts.error.message}
        onRetry={() => accounts.refetch()}
      />
    );
  }

  const selectedId = param ?? String(firstId);
  const account = accounts.data.find(({ id }) => String(id) === selectedId);

  return (
    <Stack gap="lg">
      <Select
        label="Account"
        placeholder="Select an account"
        data={accounts.data.map(({ id, name }) => ({ value: String(id), label: name }))}
        value={account ? String(account.id) : null}
        onChange={(id) => {
          if (id && id !== param) window.history.pushState(null, "", urlFor(id));
        }}
        allowDeselect={false}
        maw={320}
      />
      {account ? (
        <Stack key={account.id} gap="lg">
          <ExpenseForm
            accountId={account.id}
            values={drafts[account.id] ?? emptyForm()}
            onChange={(change) => changeDraft(account.id, change)}
            onReset={() => setDrafts((current) => ({ ...current, [account.id]: undefined }))}
          />
          <AccountExpenses accountId={account.id} />
        </Stack>
      ) : (
        <ErrorMessage
          title="Account not found"
          text={`Account "${selectedId}" from the page address does not exist. Choose another one from the list above.`}
        />
      )}
    </Stack>
  );
}
