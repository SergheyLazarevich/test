import { fieldErrorsFromApi, type FieldErrors } from "@/lib/validation";

export type Account = { id: number; name: string };

export type ExpenseInput = {
  date: string;
  vendor: string;
  amount: string;
  note: string | null;
};

export type Expense = ExpenseInput & { id: number; account_id: number };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
  }
}

function messageFor(status: number): string {
  switch (status) {
    case 401:
      return "The server could not find this account. Choose another one.";
    case 404:
      return "Expense not found. It may have already been deleted.";
    case 422:
      return "The server rejected the data. Check the form fields.";
    default:
      return "The server is not responding. Please try again.";
  }
}

type Options = {
  method?: "POST" | "DELETE";
  accountId?: number;
  body?: ExpenseInput;
  signal?: AbortSignal;
};

async function request(path: string, options: Options = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.accountId !== undefined) {
    headers["X-Account-Id"] = String(options.accountId);
  }
  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method,
      headers,
      body: options.body && JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(0, "Could not reach the server. Please try again.");
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      messageFor(response.status),
      response.status === 422 ? fieldErrorsFromApi(body) : {},
    );
  }
  return response;
}

export async function getAccounts(signal: AbortSignal): Promise<Account[]> {
  return (await request("/accounts", { signal })).json();
}

export async function getExpenses(
  accountId: number,
  signal: AbortSignal,
): Promise<Expense[]> {
  return (await request("/expenses", { accountId, signal })).json();
}

export async function createExpense(
  accountId: number,
  body: ExpenseInput,
): Promise<Expense> {
  return (await request("/expenses", { method: "POST", accountId, body })).json();
}

export async function deleteExpense(accountId: number, id: number): Promise<void> {
  await request(`/expenses/${id}`, { method: "DELETE", accountId });
}
