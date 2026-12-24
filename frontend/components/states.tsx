"use client";

import { Alert, Button, Center, Loader, Stack, Text } from "@mantine/core";

export function Loading() {
  return (
    <Center py="xl" role="status" aria-label="Loading">
      <Loader />
    </Center>
  );
}

export function Empty() {
  return (
    <Text c="dimmed" ta="center" py="xl">
      No expenses yet. Add the first one using the form above.
    </Text>
  );
}

type ErrorMessageProps = { title: string; text: string; onRetry?: () => void };

export function ErrorMessage({ title, text, onRetry }: ErrorMessageProps) {
  return (
    <Alert color="red" title={title} role="alert">
      <Stack gap="sm" align="flex-start">
        {text}
        {onRetry && (
          <Button size="xs" color="red" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        )}
      </Stack>
    </Alert>
  );
}
