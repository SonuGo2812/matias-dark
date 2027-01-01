const WHATSAPP_NUMBER = "919610342763";
const ORDER_EMAIL = "goswamisonu2812@gmail.com";

export const formatPrice = (amount) => `₹${amount.toLocaleString("en-IN")}`;

export const periodLabel = (billing) =>
  billing === "yearly" ? "/ year" : "/ month";

// Text is encoded once, as a whole, so "&", "+" and "#" in plan names survive
export const openWhatsApp = (text) => {
  window.open(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
    "_blank",
    "noopener,noreferrer"
  );
};

export const openGmail = (subject, body) => {
  window.open(
    `https://mail.google.com/mail/?view=cm&fs=1&to=${ORDER_EMAIL}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    "_blank",
    "noopener,noreferrer"
  );
};
