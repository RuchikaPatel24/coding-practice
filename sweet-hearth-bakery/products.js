/**
 * PRODUCT CATALOG — Edit this file to customize your menu items.
 *
 * Each product needs:
 *   id          — unique slug (no spaces)
 *   name        — display name
 *   description — short description shown on the card
 *   price       — price in cents (e.g. 1500 = $15.00)
 *   image       — URL to product image
 */

const products = [
  {
    id: "butter-croissant",
    name: "Butter Croissant",
    description: "Flaky layers of buttery, golden pastry baked fresh every morning.",
    price: 1500,
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&q=80"
  },
  {
    id: "classic-bagel",
    name: "Classic Bagel",
    description: "Chewy, hand-rolled bagel with a perfectly golden crust.",
    price: 1500,
    image: "https://images.unsplash.com/photo-1564706891896-9bc4fb5fa3a1?w=400&q=80"
  },
  {
    id: "glazed-donut",
    name: "Glazed Donut",
    description: "Light, airy donut coated in a smooth vanilla glaze.",
    price: 1500,
    image: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80"
  }
];

module.exports = products;
