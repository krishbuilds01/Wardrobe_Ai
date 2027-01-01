const multer = require("multer");

// Images are stored in MongoDB (ClothingItem.imageData), no external storage account needed.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith("image/")),
});

module.exports = upload;
