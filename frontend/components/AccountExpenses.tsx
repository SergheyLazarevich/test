"use client";

import { ExpenseTable } from "@/components/ExpenseTable";
import { Empty, ErrorMessage, Loading } from "@/components/states";
import { useDeleteExpense, useDeletingIds, useExpenses } from "@/lib/queries";

export function AccountExpenses({ accountId }: { accountId: number }) {
  const expenses = useExpenses(accountId);
  const deletion = useDeleteExpense(accountId);
  const deletingIds = useDeletingIds(accountId);

  if (expenses.isPending) return <Loading />;
  if (expenses.isError) {
    return (
      <ErrorMessage
        title="Could not load expenses"
        text={expenses.error.message}
        onRetry={() => expenses.refetch()}
      />
    );
  }

  const visible = expenses.data.filter(({ id }) => !deletingIds.includes(id));
  if (visible.length === 0) return <Empty />;
  return <ExpenseTable expenses={visible} onDelete={(expense) => deletion.mutate(expense)} />;
}
