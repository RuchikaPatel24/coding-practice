/**
 * contact.js — Handles the special orders / contact form submission.
 */

document.getElementById("contact-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const btn = document.getElementById("contact-submit");
  btn.setAttribute("aria-busy", "true");
  btn.textContent = "Sending…";

  const form = e.target;
  const payload = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    phone: form.phone.value.trim(),
    type: form.type.value,
    date: form.date.value,
    message: form.message.value.trim()
  };

  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      form.style.display = "none";
      document.getElementById("contact-success").style.display = "block";
    } else {
      const data = await res.json();
      alert(data.error || "Something went wrong. Please try again.");
      btn.removeAttribute("aria-busy");
      btn.textContent = "Send Request";
    }
  } catch (err) {
    alert("Network error. Please try again.");
    btn.removeAttribute("aria-busy");
    btn.textContent = "Send Request";
  }
});
