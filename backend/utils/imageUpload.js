const supabase = require("../config/supabase");
const { v4: uuidv4 } = require("uuid");

const uploadProductImage = async (buffer, mimetype, sellerId) => {
  const ext = mimetype === "image/png" ? "png" : "jpg";
  const fileName = `${sellerId}/${uuidv4()}.${ext}`;

  const { data, error } = await supabase.storage
    .from("product-images")
    .upload(fileName, buffer, { contentType: mimetype, upsert: false });

  if (error) throw new Error(`Image upload failed: ${error.message}`);

  const { data: urlData } = supabase.storage
    .from("product-images")
    .getPublicUrl(fileName);

  return urlData.publicUrl;
};

module.exports = { uploadProductImage };