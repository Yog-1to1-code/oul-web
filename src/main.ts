import "./main.css";

/**
 * oul-web — no trackers, no analytics, no external requests.
 * To receive form submissions, set each form's `data-endpoint`
 * attribute in the HTML to a Forms endpoint (e.g. a Cloudflare
 * Worker / Pages Function) that accepts a JSON POST. Until then,
 * submissions show a calm on-page confirmation only (nothing is sent).
 */

// Footer year.
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

// Mood dial preview (Home): decorative mirror of the in-app Room dial.
const dial = document.querySelector<HTMLInputElement>("[data-mood-dial]");
const dialOut = document.querySelector<HTMLOutputElement>("[data-mood-output]");
if (dial && dialOut) {
  const render = () => {
    const v = Number(dial.value);
    const label = v < 34 ? "LOW" : v < 67 ? "NEUTRAL" : "RADIANT";
    dialOut.textContent = `${label} · ${v}%`;
  };
  dial.addEventListener("input", render);
  render();
}

// Tab preview (Home): switch the four sanctuary tabs.
const tabButtons = document.querySelectorAll<HTMLButtonElement>("[data-tab-target]");
const tabPanels = document.querySelectorAll<HTMLElement>("[data-tab-panel]");
tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.tabTarget;
    tabButtons.forEach((b) => b.setAttribute("aria-selected", String(b === button)));
    tabPanels.forEach((panel) => {
      panel.hidden = panel.dataset.tabPanel !== id;
    });
  });
});

// ±3s pin toggle (phone mock on Home).
document.querySelectorAll<HTMLButtonElement>("[data-pin]").forEach((btn) => {
  btn.addEventListener("click", () => {
    btn.setAttribute("aria-pressed", String(btn.getAttribute("aria-pressed") !== "true"));
  });
});

// Forms (Artists invite request, Spaces enquiry).
document
  .querySelectorAll<HTMLFormElement>("form[data-form]")
  .forEach((form) => {
    const status = form.querySelector<HTMLElement>(".form-status");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const endpoint = form.dataset.endpoint?.trim();
      const success =
        form.dataset.success ??
        "Thank you. We read every note slowly, and we will reply.";
      if (endpoint) {
        const body = Object.fromEntries(new FormData(form).entries());
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          if (!res.ok) throw new Error(String(res.status));
        } catch {
          if (status) {
            status.textContent =
              "Something interrupted that just now. Please try again in a moment.";
          }
          return;
        }
      }
      if (status) status.textContent = success;
      form.reset();
    });
  });
