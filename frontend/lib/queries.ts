import {
  useIsMutating,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createExpense,
  deleteExpense,
  getAccounts,
  getExpenses,
  type ApiError,
  type Expense,
  type ExpenseInput,
} from "@/lib/api";
import { formatAmount } from "@/lib/format";
import { hideError, showError } from "@/lib/notify";
import { hasErrors } from "@/lib/validation";

const expensesKey = (accountId: number) => ["expenses", accountId];
const createKey = (accountId: number) => ["createExpense", accountId];
const deleteKey = (accountId: number) => ["deleteExpense", accountId];

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: ({ signal }) => getAccounts(signal),
  });
}

export function useExpenses(accountId: number) {
  return useQuery({
    queryKey: expensesKey(accountId),
    queryFn: ({ signal }) => getExpenses(accountId, signal),
  });
}

export function useCreateExpense(accountId: number, onCreated: () => void) {
  const queryClient = useQueryClient();
  const mutationKey = createKey(accountId);
  const errorId = mutationKey.join("-");

  const { mutate } = useMutation<Expense, ApiError, ExpenseInput>({
    mutationKey,
    mutationFn: (data) => createExpense(accountId, data),
    onMutate: () => hideError(errorId),
    onSuccess: () => {
      onCreated();
      return queryClient.invalidateQueries({ queryKey: expensesKey(accountId) });
    },
    onError: (error, data) => {
      if (!hasErrors(error.fieldErrors)) {
        showError(errorId, "Expense not added", `${data.vendor}. ${error.message}`);
      }
    },
  });

  return {
    isPending: useIsMutating({ mutationKey }) > 0,
    create(data: ExpenseInput, onError: (error: ApiError) => void) {
      if (queryClient.isMutating({ mutationKey }) > 0) return;
      mutate(data, { onError });
    },
  };
}

export function useDeleteExpense(accountId: number) {
  const queryClient = useQueryClient();
  const queryKey = expensesKey(accountId);
  const errorId = (id: number) => `deleteExpense-${id}`;

  return useMutation<void, ApiError, Expense>({
    mutationKey: deleteKey(accountId),
    mutationFn: ({ id }) => deleteExpense(accountId, id),
    onMutate: ({ id }) => hideError(errorId(id)),
    onSuccess: (_result, { id }) => {
      queryClient.setQueryData<Expense[]>(queryKey, (list) =>
        list?.filter((expense) => expense.id !== id),
      );
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: (error, { id, vendor, amount }) =>
      showError(
        errorId(id),
        "Expense not deleted",
        `${vendor}, ${formatAmount(amount)}. ${error.message}`,
      ),
  });
}

export function useDeletingIds(accountId: number): number[] {
  return useMutationState({
    filters: { mutationKey: deleteKey(accountId), status: "pending" },
    select: (mutation) => (mutation.state.variables as Expense).id,
  });
}
