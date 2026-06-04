require("dotenv").config();
const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const cookieParser = require("cookie-parser");
const products = require("./products");

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// ── Secrets ──────────────────────────────────────────────────────────────────
const ADMIN_PASSWORD   = process.env.ADMIN_PASSWORD   || "changeme";
const SESSION_SECRET   = process.env.SESSION_SECRET   || "dev-secret-change-in-production";
const SESSION_COOKIE   = "shb_admin_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 hours

// ── Session helpers ───────────────────────────────────────────────────────────
function signToken(payload) {
  const data = JSON.stringify(payload);
  const sig  = crypto.createHmac("sha256", SESSION_SECRET).update(data).digest("hex");
  return Buffer.from(data).toString("base64") + "." + sig;
}

function verifyToken(token) {
  if (!token) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  const data     = Buffer.from(b64, "base64").toString();
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(data).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const payload = JSON.parse(data);
  if (Date.now() > payload.exp) return null;
  return payload;
}

// ── Auth middleware ───────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  const token = req.cookies[SESSION_COOKIE];
  if (verifyToken(token)) return next();
  if (req.path.startsWith("/api/")) return res.status(401).json({ error: "Unauthorized" });
  res.redirect("/login.html");
}

// ── Admin routes ──────────────────────────────────────────────────────────────
app.post("/admin/login", (req, res) => {
  const { password } = req.body;
  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Incorrect password." });
  }
  const token = signToken({ role: "admin", exp: Date.now() + SESSION_DURATION });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    maxAge: SESSION_DURATION
  });
  res.json({ success: true });
});

app.post("/admin/logout", (req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.redirect("/login.html");
});

app.get("/admin", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "admin.html"));
});

// ── Protected API ─────────────────────────────────────────────────────────────
app.get("/api/inquiries", requireAuth, (req, res) => {
  res.json(loadInquiries());
});

// ── Public API ────────────────────────────────────────────────────────────────
const INQUIRIES_FILE = path.join(__dirname, "inquiries.json");
function loadInquiries() {
  if (!fs.existsSync(INQUIRIES_FILE)) return [];
  return JSON.parse(fs.readFileSync(INQUIRIES_FILE, "utf8"));
}
function saveInquiry(entry) {
  const list = loadInquiries();
  list.push(entry);
  fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(list, null, 2));
}

app.get("/api/products", (req, res) => {
  res.json(products);
});

app.post("/api/contact", (req, res) => {
  const { name, email, phone, type, date, message } = req.body;
  if (!name || !email || !type || !message) {
    return res.status(400).json({ error: "Please fill in all required fields." });
  }
  const entry = {
    id: Date.now(),
    submittedAt: new Date().toISOString(),
    name, email, phone, type, date, message
  };
  saveInquiry(entry);
  console.log(`New inquiry from ${name} (${type})`);
  res.json({ success: true });
});

const stripe = process.env.STRIPE_SECRET_KEY
  ? require("stripe")(process.env.STRIPE_SECRET_KEY)
  : null;

app.post("/api/checkout", async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: "Stripe is not configured. Please connect your Stripe account." });
  }
  const { items } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "No items provided." });
  }
  const productMap = Object.fromEntries(products.map(p => [p.id, p]));
  const lineItems = items.map(({ id, quantity }) => {
    const product = productMap[id];
    if (!product) throw new Error(`Unknown product: ${id}`);
    return {
      price_data: {
        currency: "usd",
        product_data: { name: product.name, description: product.description, images: [product.image] },
        unit_amount: product.price
      },
      quantity: quantity || 1
    };
  });
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${req.headers.origin}/success.html`,
      cancel_url: `${req.headers.origin}/#order`
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error("Stripe error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Sweet Hearth Bakery running on port ${PORT}`);
});
