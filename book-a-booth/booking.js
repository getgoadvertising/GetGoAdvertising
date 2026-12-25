// Booking settings. Change these when a booth is booked or the price changes.
window.BOOKING = {
  whatsapp: '971562804526',      // GetGo's WhatsApp number, digits only with country code
  price: '9,650',                // AED for a standard booth
  premiumPrice: '12,150',        // AED for a premium booth
  premiumBooths: [5, 6, 13, 14, 21, 22, 29, 30, 37, 38, 45, 46],   // on the central walkway
  priceNote: 'for the full 10-day event, before VAT',
  booked: []                     // booth numbers that are already booked, e.g. [4, 18]
};
