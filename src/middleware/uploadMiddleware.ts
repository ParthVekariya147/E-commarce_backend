import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Setup storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Ensure 'uploads' directory exists
        const uploadDir = 'uploads/';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Unique filename: fieldname-timestamp.ext
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// File filter (Images only)
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
        cb(null, true);
    } else {
        cb(null, false);
        // You can arguably pass an error here: cb(new Error("Only images are allowed"))
    }
};

export const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// --- Suggestion for Cloudinary Integration ---
/*
  To integrate Cloudinary:
  1. Install: npm install cloudinary multer-storage-cloudinary
  2. Configure Cloudinary with API keys.
  3. Use 'multer-storage-cloudinary' to create a storage engine.
  
  Example:
  const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: 'ecommerce_products',
      allowed_formats: ['jpg', 'png'],
    },
  });
  
  export const upload = multer({ storage: storage });
*/
