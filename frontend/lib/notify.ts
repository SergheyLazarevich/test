import { notifications } from "@mantine/notifications";

export function showError(id: string, title: string, message: string) {
  notifications.show({
    id,
    title,
    message,
    color: "red",
    autoClose: false,
    closeButtonProps: { "aria-label": "Dismiss message" },
  });
}

export const hideError = (id: string) => {
  notifications.hide(id);
};
