const calculateDiscount = (expiryDateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr);
  const daysLeft = Math.ceil((expiry - today) / 86400000);

  let discountPercent = 0;
  let tier = null;
  let urgencyLabel = null;

  if (daysLeft <= 0) {
    return { daysLeft, discountPercent: 0, tier: "expired", urgencyLabel: "Expired", listable: false };
  } else if (daysLeft <= 2) {
    discountPercent = 60;
    tier = "hot";
    urgencyLabel = "Flash Deal";
  } else if (daysLeft <= 5) {
    discountPercent = 35;
    tier = "warm";
    urgencyLabel = "Good Deal";
  } else if (daysLeft <= 10) {
    discountPercent = 20;
    tier = "safe";
    urgencyLabel = "Stock Up";
  } else {
    return { daysLeft, discountPercent: 0, tier: "none", urgencyLabel: "Not Eligible", listable: false };
  }

  return { daysLeft, discountPercent, tier, urgencyLabel, listable: true };
};

const applyDiscount = (originalPrice, discountPercent) => {
  return parseFloat((originalPrice * (1 - discountPercent / 100)).toFixed(2));
};

module.exports = { calculateDiscount, applyDiscount };