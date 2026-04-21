const supabase = require("../config/supabase");
const { calculateDiscount, applyDiscount } = require("../utils/discountEngine");

exports.createOrder = async (req, res) => {
  try {
    const { product_id, quantity } = req.body;

    if (!product_id || !quantity || quantity < 1) {
      return res.status(400).json({ error: "product_id and quantity are required" });
    }

    // ✅ Ensure buyer profile exists (auto-create if missing)
    const { data: buyerProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", req.user.id)
      .single();

    if (!buyerProfile) {
      await supabase
        .from("profiles")
        .insert([{
          id: req.user.id,
          email: req.user.email,
          role: "buyer",
        }])
        .select()
        .single();
    }

    const { data: product, error: prodError } = await supabase
      .from("products")
      .select("*")
      .eq("id", product_id)
      .eq("is_active", true)
      .single();

    if (prodError || !product) {
      return res.status(404).json({ error: "Product not found or no longer available" });
    }

    if (product.quantity_available < quantity) {
      return res.status(400).json({ error: `Only ${product.quantity_available} units available` });
    }

    const discountInfo = calculateDiscount(product.expiry_date);
    if (!discountInfo.listable) {
      return res.status(400).json({ error: "Product is no longer eligible for purchase" });
    }

    const discountedPrice = applyDiscount(product.original_price, discountInfo.discountPercent);
    const totalAmount = parseFloat((discountedPrice * quantity).toFixed(2));

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert([{
        buyer_id: req.user.id,
        product_id,
        seller_id: product.seller_id,
        quantity,
        original_price: product.original_price,
        discount_percent: discountInfo.discountPercent,
        discounted_price: discountedPrice,
        total_amount: totalAmount,
        days_until_expiry: discountInfo.daysLeft,
        status: "pending",
      }])
      .select()
      .single();

    if (orderError) throw new Error(orderError.message);

    await supabase
      .from("products")
      .update({ quantity_available: product.quantity_available - quantity })
      .eq("id", product_id);

    res.status(201).json({ order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBuyerOrders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select(`*, products(name, image_url, category), profiles!orders_seller_id_fkey(full_name, phone, address)`)
      .eq("buyer_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.json({ orders: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSellerOrders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select(`*, products(name, image_url), profiles!orders_buyer_id_fkey(full_name, phone)`)
      .eq("seller_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.json({ orders: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["confirmed", "picked_up", "cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status. Must be: confirmed, picked_up, or cancelled" });
    }

    const { data, error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", req.params.id)
      .eq("seller_id", req.user.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.json({ order: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};