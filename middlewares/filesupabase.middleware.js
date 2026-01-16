const multer = require("multer");
const path = require("path");
const supabase = require("../config/supabase.config");

// Supabase Storage bucket name
const BUCKET_NAME = "uploads";

//set storage engine
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1000000 }, //1mb
  fileFilter: (req, file, cb) => {
    console.log(file);
    checkFileType(file, cb);
  },
}).single("file");

function checkFileType(file, cb) {
  const fileTypes = /jpeg|jpg|png|gif|webp/;
  const extName = fileTypes.test(
    path.extname(file.originalname).toLocaleLowerCase()
  );
  const mimetype = fileTypes.test(file.mimetype);
  if (mimetype && extName) {
    console.log("file accepted");
    return cb(null, true);
  } else {
    cb("Error image only!!");
  }
}

//upload to supabase storage
async function uploadToSupabase(req, res, next) {
  if (!req.file) {
    console.log("No file to upload");
    next();
    return;
  }

  try {
    // Generate unique file name
    const fileName = `${Date.now()}-${req.file.originalname}`;
    const filePath = `uploads/${fileName}`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (error) {
      throw new Error(error.message);
    }

    // Get public URL
    const { data: publicData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    req.file.supabaseUrl = publicData.publicUrl;
    console.log(req.file.supabaseUrl);
    next();
  } catch (error) {
    res.status(500).json({
      message:
        error.message || "Something went wrong while uploading to supabase",
    });
  }
}

module.exports = { upload, uploadToSupabase };
