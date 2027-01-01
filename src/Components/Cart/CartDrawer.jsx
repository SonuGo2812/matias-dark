import React from "react";
import { XLg, Trash, Plus, Dash, Bag, Whatsapp, EnvelopeCheck } from "react-bootstrap-icons";
import { useCart } from "../../context/CartContext";
import { Link } from "react-router-dom";
import {
  formatPrice,
  openGmail,
  openWhatsApp,
  periodLabel,
} from "../../Utlits/orderLinks";

const CartDrawer = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateQuantity,
    cartCount,
    monthlyTotal,
    yearlyTotal,
  } = useCart();

  // Monthly and yearly amounts are never added together
  const totals = [
    { billing: "monthly", amount: monthlyTotal },
    { billing: "yearly", amount: yearlyTotal },
  ].filter(({ amount }) => amount > 0);

  const totalText = totals
    .map(({ billing, amount }) => `${formatPrice(amount)} ${periodLabel(billing)}`)
    .join(" + ");

  const handleWhatsAppCheckout = () => {
    if (cart.length === 0) return;

    const lines = cart.map(
      (item, index) =>
        `${index + 1}. *${item.name}*\n   - Plan: ${item.tierName}\n   - Price: ${formatPrice(item.price)} ${periodLabel(item.billing)}\n   - Qty: ${item.quantity}\n`
    );

    openWhatsApp(
      [
        "*New Tool Subscription Order from Nexa Studio Website*",
        "",
        ...lines,
        `*Total Amount:* ${totalText}`,
        "",
        "*Please share payment link / license key instructions.*",
      ].join("\n")
    );
  };

  const handleEmailCheckout = () => {
    if (cart.length === 0) return;

    const lines = cart.map(
      (item, index) =>
        `${index + 1}. ${item.name} (${item.tierName}) x ${item.quantity} = ${formatPrice(item.price * item.quantity)} ${periodLabel(item.billing)}`
    );

    openGmail(
      `Subscription Inquiry: ${cart.map((i) => i.name).join(", ")}`,
      [
        "Hello Sonu,",
        "",
        "I would like to subscribe to the following tools from Nexa Studio:",
        "",
        ...lines,
        "",
        `Total: ${totalText}`,
        "",
        "Please send the official invoice and payment/activation details.",
        "",
        "Client Details:",
        "- Full Name:",
        "- Website/Company URL:",
        "- WhatsApp/Phone:",
      ].join("\n")
    );
  };

  return (
    <>
      <div
        className={`cart__drawer-overlay ${isCartOpen ? "open" : ""}`}
        onClick={() => setIsCartOpen(false)}
      />

      <div className={`cart__drawer ${isCartOpen ? "open" : ""}`}>
        <div className="cart__header">
          <h3>
            <Bag className="fz-20" /> Your Cart <span className="count">{cartCount}</span>
          </h3>
          <button
            className="close-btn"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close Cart"
          >
            <XLg />
          </button>
        </div>

        <div className="cart__items-wrap">
          {cart.length === 0 ? (
            <div className="cart-empty">
              <Bag />
              <h4>Your cart is empty</h4>
              <p>Explore our autonomous AI tools and WordPress co-pilots.</p>
              <Link
                to="/tools"
                className="cmn--btn fw-500 d-inline-flex align-items-center gap-2"
                onClick={() => setIsCartOpen(false)}
              >
                Browse Tools
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.cartItemId} className="cart__item">
                <div className="item-thumb">
                  <img src={item.image} alt={item.name} />
                </div>
                <div className="item-info">
                  <div className="item-name">{item.name}</div>
                  <div className="item-tier">{item.tierName}</div>
                  <div className="item-bottom">
                    <div className="item-price">{formatPrice(item.price * item.quantity)} {item.billing === "yearly" ? "/ yr" : "/ mo"}</div>
                    <div className="qty-controls">
                      <button
                        onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                      >
                        <Dash />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus />
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  className="item-remove"
                  onClick={() => removeFromCart(item.cartItemId)}
                  title="Remove item"
                  aria-label="Remove item"
                >
                  <Trash />
                </button>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart__footer">
            {totals.map(({ billing, amount }) => (
              <div key={billing} className="cart__summary">
                <span className="total-label">Subtotal:</span>
                <span className="total-amount">
                  {formatPrice(amount)}
                  <span style={{ fontSize: "14px", fontWeight: "normal", color: "var(--pra)", marginLeft: "4px" }}>
                    {periodLabel(billing)}
                  </span>
                </span>
              </div>
            ))}

            <div className="checkout-btns">
              <button
                className="btn-whatsapp-order"
                onClick={handleWhatsAppCheckout}
              >
                <Whatsapp className="fz-18" /> Order & Instant License via WhatsApp
              </button>
              <button
                className="btn-email-order"
                onClick={handleEmailCheckout}
              >
                <EnvelopeCheck className="fz-18" /> Checkout via Email / Invoice
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default CartDrawer;
