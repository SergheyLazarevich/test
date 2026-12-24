import { Container, Stack, Title } from "@mantine/core";
import { Suspense } from "react";
import { ExpensesPage } from "@/components/ExpensesPage";
import { Loading } from "@/components/states";

export default function Page() {
  return (
    <Container component="main" size="md" py="xl">
      <Stack gap="lg">
        <Title order={1}>Expense Tracker</Title>
        <Suspense fallback={<Loading />}>
          <ExpensesPage />
        </Suspense>
      </Stack>
    </Container>
  );
}
