const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const authRequired = require("../middleware/authRequired");
const axios = require("axios");
const ClothingItem = require("../models/ClothingItem");
const upload = require("../middleware/upload");

function uploadErrorHandler(err, _req, res, next) {
  if (!err) return next();
  console.error("Multer/Upload error:", err);
  return res.status(400).json({ error: err.message || "Upload error" });
}

router.get("/", authRequired, async (req, res) => {
  try {
    const items = await ClothingItem.find({ userId: req.user.id });
    res.json(items);
  } catch (error) {
    console.error("Get clothes error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Public so <img> tags and the CLIP service can load the image.
router.get("/image/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
    const item = await ClothingItem.findById(req.params.id).select("imageData imageType");
    if (!item?.imageData) return res.status(404).end();
    res.set("Content-Type", item.imageType || "image/jpeg");
    res.set("Cache-Control", "public, max-age=86400");
    return res.send(item.imageData);
  } catch (error) {
    console.error("Get image error:", error);
    return res.status(500).end();
  }
});

router.post(
  "/upload",
  authRequired,
  upload.single("image"),
  uploadErrorHandler,
  async (req, res) => {
    try {
      if (!req.file?.buffer) {
        return res.status(400).json({ error: "Image upload failed (no file received)" });
      }

      const id = new mongoose.Types.ObjectId();
      const imageUrl = `/api/clothes/image/${id}`;

      const clothing = new ClothingItem({
        _id: id,
        userId: req.user.id,
        imageUrl,
        imageData: req.file.buffer,
        imageType: req.file.mimetype,
        category: { main: "top", sub: "other" },
        color: ["unknown"],
        style: [],
        season: [],
        embedding: [],
      });
      await clothing.save();

      // Call Vision AI safely (do not fail upload if AI is down).
      // It fetches the image back from our public image route.
      try {
        const visionUrl = `${process.env.VISION_SERVICE_URL || "http://127.0.0.1:8000"}/analyze`;
        const publicImageUrl = `${req.protocol}://${req.get("host")}${imageUrl}`;
        const visionResponse = await axios.post(visionUrl, {
          image_url: publicImageUrl,
          imageUrl: publicImageUrl,
        }, { timeout: 45000 });
        const aiData = visionResponse.data;

        const allowedMains = ["top", "bottom", "footwear", "outerwear", "accessory"];
        const sub =
          typeof aiData?.category?.sub === "string" && aiData.category.sub.trim()
            ? aiData.category.sub.trim().toLowerCase()
            : "other";
        let main = allowedMains.includes(aiData?.category?.main) ? aiData.category.main : "top";
        if (["jacket", "coat"].includes(sub)) main = "outerwear";

        clothing.category = { main, sub };
        clothing.color =
          Array.isArray(aiData?.color) && aiData.color.length
            ? aiData.color.map((c) => String(c).toLowerCase())
            : ["unknown"];
        clothing.style = Array.isArray(aiData?.style) ? aiData.style.map(String) : [];
        clothing.season = Array.isArray(aiData?.season) ? aiData.season.map(String) : [];
        clothing.embedding = Array.isArray(aiData?.embedding)
          ? aiData.embedding.map((n) => Number(n)).filter((n) => Number.isFinite(n))
          : [];
        await clothing.save();
      } catch (e) {
        console.error("Vision service failed:", e?.message);
      }

      const result = clothing.toObject();
      delete result.imageData;
      return res.json(result);
    } catch (error) {
      console.error("Upload error:", error?.message);
      if (error?.name === "ValidationError") {
        return res.status(400).json({ error: error.message, details: error.errors });
      }
      return res.status(500).json({ error: error?.message || "Upload failed" });
    }
  }
);

router.patch("/:id", authRequired, async (req, res) => {
  try {
    const { category, color, style, season } = req.body;

    const item = await ClothingItem.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!item) {
      return res.status(404).json({ error: "Item not found or unauthorized" });
    }

    const allowedMains = ["top", "bottom", "footwear", "outerwear", "accessory"];
    if (category) {
      if (!allowedMains.includes(category.main) || !String(category.sub || "").trim())
        return res.status(400).json({ error: "Invalid category" });
      item.category = { main: category.main, sub: String(category.sub).trim().toLowerCase() };
    }
    for (const [key, value] of [["color", color], ["style", style], ["season", season]]) {
      if (value !== undefined) {
        if (!Array.isArray(value)) return res.status(400).json({ error: `${key} must be an array` });
        item[key] = value.map(String);
      }
    }

    await item.save();
    res.json(item);
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id", authRequired, async (req, res) => {
  try {
    const item = await ClothingItem.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!item) {
      return res.status(404).json({ error: "Item not found or unauthorized" });
    }

    await ClothingItem.deleteOne({ _id: req.params.id, userId: req.user.id });
    return res.json({ message: "Item deleted successfully", id: req.params.id });
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json({ error: error.message || "Delete failed" });
  }
});

module.exports = router;