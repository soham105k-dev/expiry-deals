const supabase = require("../config/supabase");
const { calculateDiscount, applyDiscount } = require("../utils/discountEngine");
const { uploadProductImage } = require("../utils/imageUpload");

const enrichProduct = (product) => {
  const discount = calculateDiscount(product.expiry_date);
  return {
    ...product,
    days_until_expiry: discount.daysLeft,
    discount_percent: discount.discountPercent,
    discounted_price: applyDiscount(product.original_price, discount.discountPercent),
    tier: discount.tier,
    urgency_label: discount.urgencyLabel,
  };
};

exports.getProducts = async (req, res) => {
  try {
    const { category, sort } = req.query;

    let query = supabase
      .from("products")
      .select(`*`)
      .eq("is_active", true)
      .gt("quantity_available", 0);

    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let enriched = data
      .map(enrichProduct)
      .filter((p) => p.listable !== false && p.days_until_expiry > 0);

    if (sort === "discount") {
      enriched.sort((a, b) => b.discount_percent - a.discount_percent);
    } else if (sort === "expiry") {
      enriched.sort((a, b) => a.days_until_expiry - b.days_until_expiry);
    } else if (sort === "price_asc") {
      enriched.sort((a, b) => a.discounted_price - b.discounted_price);
    }

    res.json({ products: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getProduct = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("products")
      .select(`*, profiles(full_name, phone, address)`)
      .eq("id", req.params.id)
      .single();

    if (error) return res.status(404).json({ error: "Product not found" });
    res.json({ product: enrichProduct(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const { name, description, category, original_price, expiry_date, quantity_available } = req.body;

    if (!name || !category || !original_price || !expiry_date || !quantity_available) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // ✅ Ensure user profile exists (auto-create if missing)
    const { data: profile, error: profileFetchError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", req.user.id)
      .single();

    if (profileFetchError || !profile) {
      // Profile doesn't exist - create it automatically
      const { data: newProfile, error: profileCreateError } = await supabase
        .from("profiles")
        .insert([{
          id: req.user.id,
          email: req.user.email,
          role: "seller",
        }])
        .select()
        .single();

      if (profileCreateError) {
        console.error("Profile creation error:", profileCreateError);
        return res.status(500).json({ 
          error: "Failed to create seller profile. Please try again." 
        });
      }
    }

    const discountInfo = calculateDiscount(expiry_date);
    if (!discountInfo.listable) {
      return res.status(400).json({ error: `Product with expiry in ${discountInfo.daysLeft} days is not eligible for listing. Must expire within 10 days.` });
    }

    let image_url = null;
    if (req.file) {
      image_url = await uploadProductImage(req.file.buffer, req.file.mimetype, req.user.id);
    }

    const { data, error } = await supabase
      .from("products")
      .insert([{
        seller_id: req.user.id,
        name,
        description,
        category,
        original_price: parseFloat(original_price),
        expiry_date,
        quantity_available: parseInt(quantity_available),
        image_url,
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json({ product: enrichProduct(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const { name, description, quantity_available, is_active } = req.body;

    // ✅ Verify user owns this product
    const { data: product, error: fetchError } = await supabase
      .from("products")
      .select("id")
      .eq("id", req.params.id)
      .eq("seller_id", req.user.id)
      .single();

    if (fetchError || !product) {
      return res.status(404).json({ error: "Product not found or you don't have permission to edit it" });
    }

    const { data, error } = await supabase
      .from("products")
      .update({ name, description, quantity_available, is_active, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .eq("seller_id", req.user.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.json({ product: enrichProduct(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", req.params.id)
      .eq("seller_id", req.user.id);

    if (error) throw new Error(error.message);
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSellerProducts = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("seller_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.json({ products: data.map(enrichProduct) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};