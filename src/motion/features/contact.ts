/**
 * The contact form: an accessible custom select for the project type, prefill from the résumé deck's
 * "Add to brief", and submission as a pre-filled email draft (the site is static: no server).
 */
import { all } from "../dom";
import type { Scope } from "../scope";

/** Fallback only: the form carries the editor's address in data-recipient. */
const FALLBACK_RECIPIENT = "leonardlawani@gmail.com";

export function setupContactForm(scope: Scope): void {
  const form = document.querySelector<HTMLFormElement>("[data-project-form]");
  if (!form) return;
  const recipient = form.dataset.recipient?.trim() || FALLBACK_RECIPIENT;
  const status = form.querySelector("[data-form-status]");
  const honeypot = form.querySelector<HTMLInputElement>('input[name="website"]');
  const reasonSelect = form.querySelector<HTMLSelectElement>('select[name="reason"]');
  const select = form.querySelector<HTMLElement>("[data-contact-select]");
  const trigger = select?.querySelector<HTMLElement>("[data-select-trigger]") ?? null;
  const value = select?.querySelector<HTMLElement>("[data-select-value]") ?? null;
  const menu = select?.querySelector<HTMLElement>('[role="listbox"]') ?? null;
  const options = select ? all("[data-select-option]", select) : [];

  const selectedIndex = () => options.findIndex((option) => option.getAttribute("aria-selected") === "true");
  const markSelected = (choice: string) => options.forEach((option) => option.setAttribute("aria-selected", String(option.getAttribute("data-select-option") === choice)));
  const closeSelect = (returnFocus: boolean) => {
    if (!menu || !trigger) return;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (returnFocus) trigger.focus();
  };
  const focusOption = (index: number) => options.length && options[(index + options.length) % options.length].focus();
  const openSelect = (index: number) => {
    if (!menu || !trigger) return;
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    focusOption(index >= 0 ? index : Math.max(selectedIndex(), 0));
  };
  const choose = (choice: string) => {
    if (!reasonSelect || !value || !trigger) return;
    reasonSelect.value = choice;
    value.textContent = choice;
    value.removeAttribute("data-empty");
    trigger.removeAttribute("data-invalid");
    markSelected(choice);
    reasonSelect.dispatchEvent(new Event("change", { bubbles: true }));
    if (status) status.textContent = "";
    closeSelect(true);
  };

  if (select && trigger && menu && value) {
    value.setAttribute("data-empty", "true");
    scope.on(trigger, "click", () => (menu.hidden ? openSelect(selectedIndex()) : closeSelect(false)));
    scope.on(trigger, "keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      openSelect(selectedIndex() + (event.key === "ArrowDown" ? 1 : 0));
    });
    options.forEach((option, index) => {
      scope.on(option, "click", () => choose(option.getAttribute("data-select-option") ?? ""));
      scope.on(option, "keydown", (event) => {
        const keys: Record<string, () => void> = {
          ArrowDown: () => focusOption(index + 1),
          ArrowUp: () => focusOption(index - 1),
          Home: () => focusOption(0),
          End: () => focusOption(options.length - 1),
          Escape: () => closeSelect(true),
        };
        if (keys[event.key]) {
          event.preventDefault();
          keys[event.key]();
        } else if (event.key === "Tab") closeSelect(false);
      });
    });
    scope.on(document, "pointerdown", (event) => {
      if (!select.contains(event.target as Node)) closeSelect(false);
    });
  }

  // Arriving from the deck's "Add to brief" (?reason=…&brief=…): the project type is chosen and the
  // message prompt names the engagement. Nothing is typed for the visitor.
  const params = new URLSearchParams(location.search);
  const reason = params.get("reason");
  if (reason && reasonSelect && value && options.some((option) => option.getAttribute("data-select-option") === reason)) {
    reasonSelect.value = reason;
    value.textContent = reason;
    value.removeAttribute("data-empty");
    markSelected(reason);
  }
  const brief = (params.get("brief") || "").trim().slice(0, 60);
  const message = form.querySelector('textarea[name="message"]');
  if (brief && message) message.setAttribute("placeholder", `A few words about the ${brief.toLowerCase()}`);

  scope.on(form, "submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity() || honeypot?.value.trim()) return;
    if (reasonSelect && !reasonSelect.value) {
      trigger?.setAttribute("data-invalid", "true");
      trigger?.focus();
      if (status) status.textContent = "PLEASE CHOOSE A PROJECT TYPE.";
      return;
    }
    const data = new FormData(form);
    const chosen = String(data.get("reason") || "Project inquiry");
    const body = [
      `NAME: ${data.get("name") || ""}`,
      `EMAIL: ${data.get("email") || ""}`,
      `PHONE: ${data.get("phone") || "Not provided"}`,
      `REASON: ${chosen}`,
      `MESSAGE:\n${data.get("message") || ""}`,
    ].join("\n\n");
    if (status) status.textContent = "Opening a new email draft…";
    location.assign(`mailto:${recipient}?subject=${encodeURIComponent(`Project inquiry — ${chosen}`)}&body=${encodeURIComponent(body)}`);
  });
}
