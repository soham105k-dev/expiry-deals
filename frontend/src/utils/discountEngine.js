export const calculateDiscount = (expiryDateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr);
  const daysLeft = Math.ceil((expiry - today) / 86400000);

  if (daysLeft <= 0) return { daysLeft, discountPercent: 0, tier: "expired", urgencyLabel: "Expired", listable: false };
  if (daysLeft <= 2) return { daysLeft, discountPercent: 60, tier: "hot", urgencyLabel: "Flash Deal", listable: true };
  if (daysLeft <= 5) return { daysLeft, discountPercent: 35, tier: "warm", urgencyLabel: "Good Deal", listable: true };
  if (daysLeft <= 10) return { daysLeft, discountPercent: 20, tier: "safe", urgencyLabel: "Stock Up", listable: true };
  return { daysLeft, discountPercent: 0, tier: "none", urgencyLabel: "No Discount", listable: false };
};

export const applyDiscount = (originalPrice, discountPercent) => {
  return parseFloat((originalPrice * (1 - discountPercent / 100)).toFixed(2));
};

export const tierColors = {
  hot: { bg: "#FCEBEB", text: "#791F1F", badge: "#E24B4A", badgeText: "white" },
  warm: { bg: "#FAEEDA", text: "#633806", badge: "#EF9F27", badgeText: "#412402" },
  safe: { bg: "#EAF3DE", text: "#27500A", badge: "#639922", badgeText: "white" },
};