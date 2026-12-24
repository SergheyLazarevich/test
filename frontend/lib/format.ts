const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatAmount = (amount: string) => usd.format(Number(amount));

const usDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export const formatDate = (date: string) => usDate.format(new Date(date));

export function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
