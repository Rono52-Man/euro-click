(() => {
  const form = document.querySelector("#leadForm");
  if (!(form instanceof HTMLFormElement)) return;
  const status = document.querySelector("#leadStatus");
  const interest = form.dataset.interest || "פנייה מהאתר";
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const button = form.querySelector('button[type="submit"]');
    if (!(button instanceof HTMLButtonElement)) return;
    const previous = button.textContent;
    button.disabled = true;
    button.textContent = "שולחים…";
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customerName: data.get("name"),
          phone: data.get("phone"),
          routeType: "lead",
          interest,
          source: window.ecSource?.() || {},
        }),
      });
      if (!response.ok) throw new Error("lead failed");
      form.reset();
      if (status) {
        status.hidden = false;
        status.textContent = "קיבלנו את הפרטים. נחזור אליכם. בשלב הזה לא מעלים מסמכים.";
      }
    } catch {
      if (status) {
        status.hidden = false;
        status.textContent = "לא הצלחנו לשמור כרגע. אפשר לפנות גם בעמוד יצירת הקשר.";
      }
    } finally {
      button.disabled = false;
      button.textContent = previous;
    }
  });
})();
