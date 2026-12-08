/** Device preference for friend chat toasts (set on /settings). On unless turned off. */
const KEY = "gp_chat_toasts";

export function chatToastsOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setChatToasts(on: boolean) {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "off");
  } catch {
    // Storage may be blocked; the toasts then stay on.
  }
}
