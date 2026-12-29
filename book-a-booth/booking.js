// Booking settings. Change these when a table is booked, the price changes or booking opens.
window.BOOKING = {
  whatsapp: '',                  // empty = booking paused. To open, use '971562804526'
  price: '1,500',                // AED for one table
  adPrice: '300',                // AED for one 10-second ad on the LED screen
  priceNote: 'for all 3 days, before VAT', // change after the VAT decision
  notice: 'The dates are not confirmed yet. Please don’t pay until GetGo Advertising sends you the confirmed dates and booking terms.', // set to '' after the mall and permit answers arrive
  booked: []                     // table numbers that are already booked, e.g. [4, 18]
};
