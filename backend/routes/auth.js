const express = require("express");
const router = express.Router();
const supabase = require("../config/supabase");

router.post("/verify", async (req, res) => {
  const { token } = req.body;
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: "Invalid token" });
    res.json({ id: user.id, email: user.email });
  } catch (err) {
    res.status(401).json({ error: "Verification failed" });
  }
});

module.exports = router;