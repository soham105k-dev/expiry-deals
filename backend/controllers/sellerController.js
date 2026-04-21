const supabase = require("../config/supabase");

exports.getSellerProfile = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", req.user.id)
      .single();

    if (error) return res.status(404).json({ error: "Profile not found" });
    res.json({ profile: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateSellerProfile = async (req, res) => {
  try {
    const { full_name, phone, address } = req.body;

    const { data, error } = await supabase
      .from("profiles")
      .upsert({ id: req.user.id, full_name, phone, address, role: "seller" })
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.json({ profile: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};