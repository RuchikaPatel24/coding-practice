/**
 * admin.js — Loads and renders special order inquiries from the server.
 */

const TYPE_LABELS = {
  "custom-cake": "Custom Cake",
  "bulk-order":  "Bulk / Catering",
  "allergy":     "Allergy / Dietary",
  "other":       "Other"
};

const TYPE_COLORS = {
  "custom-cake": "var(--color-cake)",
  "bulk-order":  "var(--color-bulk)",
  "allergy":     "var(--color-allergy)",
  "other":       "var(--color-other)"
};

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function formatRequiredBy(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr + "T00:00:00").toLocaleDateString(undefined, { dateStyle: "medium" });
}

async function loadInquiries() {
  const list = document.getElementById("inquiry-list");
  const count = document.getElementById("inquiry-count");
  list.innerHTML = "<p>Loading…</p>";

  try {
    const res = await fetch("/api/inquiries");
    const data = await res.json();

    if (data.length === 0) {
      count.textContent = "No inquiries yet.";
      list.innerHTML = `
        <div class="empty-state">
          <p>No special order requests have been submitted yet.</p>
        </div>`;
      return;
    }

    const sorted = [...data].reverse();
    count.textContent = `${data.length} inquiry${data.length !== 1 ? "ies" : "y"} received`;

    list.innerHTML = sorted.map(item => `
      <div class="inquiry-card">
        <div class="inquiry-card-header">
          <div>
            <strong>${escHtml(item.name)}</strong>
            <span class="type-badge" style="background:${TYPE_COLORS[item.type] || "#999"}">
              ${TYPE_LABELS[item.type] || item.type}
            </span>
          </div>
          <span class="muted">${formatDate(item.submittedAt)}</span>
        </div>
        <div class="inquiry-card-body">
          <div class="inquiry-meta">
            <span><strong>Email:</strong> <a href="mailto:${escHtml(item.email)}">${escHtml(item.email)}</a></span>
            ${item.phone ? `<span><strong>Phone:</strong> ${escHtml(item.phone)}</span>` : ""}
            ${item.date ? `<span><strong>Required by:</strong> ${formatRequiredBy(item.date)}</span>` : ""}
          </div>
          <div class="inquiry-message">
            <strong>Message:</strong>
            <p>${escHtml(item.message)}</p>
          </div>
        </div>
      </div>
    `).join("");
  } catch (err) {
    if (err.status === 401) {
      window.location.href = "/login.html";
      return;
    }
    count.textContent = "Error loading inquiries.";
    list.innerHTML = `<p style="color:red;">Failed to load inquiries: ${err.message}</p>`;
  }
}

function escHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

loadInquiries();
