/**
 * cart.js — Client-side cart & product rendering logic.
 * Edit products in products.js on the server side.
 */

let cart = {};
let products = [];

async function loadProducts() {
  const res = await fetch("/api/products");
  products = await res.json();
  renderProducts();
}

function formatPrice(cents) {
  return (cents / 100).toFixed(2);
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  grid.innerHTML = products.map(p => `
    <div class="product-card">
      <img src="${p.image}" alt="${p.name}" loading="lazy" />
      <div class="product-card-body">
        <h4>${p.name}</h4>
        <p>${p.description}</p>
        <div class="product-price">$${formatPrice(p.price)}</div>
        <div class="qty-row">
          <button class="outline secondary" onclick="changeQty('${p.id}', -1)">−</button>
          <span class="qty-display" id="qty-${p.id}">0</span>
          <button onclick="changeQty('${p.id}', 1)">+</button>
        </div>
      </div>
    </div>
  `).join("");
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  updateQtyDisplay(id);
  updateCart();
}

function updateQtyDisplay(id) {
  const el = document.getElementById(`qty-${id}`);
  if (el) el.textContent = cart[id] || 0;
}

function updateCart() {
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  document.getElementById("cart-count").textContent = count;

  const cartSection = document.getElementById("cart-section");
  if (count === 0) {
    cartSection.style.display = "none";
    return;
  }
  cartSection.style.display = "block";

  const productMap = Object.fromEntries(products.map(p => [p.id, p]));
  let total = 0;
  const itemsHtml = Object.entries(cart).map(([id, qty]) => {
    const p = productMap[id];
    const subtotal = p.price * qty;
    total += subtotal;
    return `
      <div class="cart-item">
        <span>${p.name} × ${qty}</span>
        <span>$${formatPrice(subtotal)}</span>
      </div>
    `;
  }).join("");

  document.getElementById("cart-items").innerHTML = itemsHtml;
  document.getElementById("cart-total").textContent = formatPrice(total);
}

function clearCart() {
  cart = {};
  products.forEach(p => updateQtyDisplay(p.id));
  updateCart();
}

document.getElementById("checkout-btn").addEventListener("click", async () => {
  const items = Object.entries(cart).map(([id, quantity]) => ({ id, quantity }));
  if (items.length === 0) return;

  const btn = document.getElementById("checkout-btn");
  btn.setAttribute("aria-busy", "true");
  btn.textContent = "Redirecting to Stripe…";

  try {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items })
    });
    const data = await res.json();
    if (data.url) {
      window.location.href = data.url;
    } else {
      alert(data.error || "Something went wrong. Please try again.");
      btn.removeAttribute("aria-busy");
      btn.textContent = "Checkout with Stripe";
    }
  } catch (err) {
    alert("Network error. Please try again.");
    btn.removeAttribute("aria-busy");
    btn.textContent = "Checkout with Stripe";
  }
});

loadProducts();
