"use client";

import { Button, Table } from "@mantine/core";
import type { Expense } from "@/lib/api";
import { formatAmount, formatDate } from "@/lib/format";

type Props = {
  expenses: Expense[];
  onDelete: (expense: Expense) => void;
};

export function ExpenseTable({ expenses, onDelete }: Props) {
  return (
    <Table.ScrollContainer minWidth={560}>
      <Table verticalSpacing="sm" highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Date</Table.Th>
            <Table.Th>Vendor</Table.Th>
            <Table.Th ta="right">Amount</Table.Th>
            <Table.Th>Note</Table.Th>
            <Table.Th aria-label="Actions" />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {expenses.map((expense) => (
            <Table.Tr key={expense.id}>
              <Table.Td>{formatDate(expense.date)}</Table.Td>
              <Table.Td style={{ overflowWrap: "anywhere" }}>{expense.vendor}</Table.Td>
              <Table.Td ta="right" style={{ fontVariantNumeric: "tabular-nums" }}>
                {formatAmount(expense.amount)}
              </Table.Td>
              <Table.Td style={{ overflowWrap: "anywhere" }}>{expense.note}</Table.Td>
              <Table.Td ta="right">
                <Button
                  size="compact-sm"
                  variant="subtle"
                  color="red"
                  onClick={() => onDelete(expense)}
                  aria-label={`Delete: ${expense.vendor}, ${formatDate(expense.date)}`}
                >
                  Delete
                </Button>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
