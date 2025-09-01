import Product from "../models/Product.js";
import express from "express";
import upload from "../middlewares/multer.js";
import cloudinary from "../config/cloudinaryConfig.js";
import Category from "../models/Category.js";

const router = express.Router();
// create product
router.post("/create-product", async (req, res, next) => {
  try {
    const category = await Category.findOne({ name: req.body.main_category });

    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Category not found",
      });
    }

    req.body.main_category = category._id;

    const newProduct = await Product.create(req.body);

    res.status(200).send({
      success: true,
      message: "Product has been added successfully",
      newProduct,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// get all products of a shop
router.get("/get-all-products", async (req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.status(201).json({
      success: true,
      products,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: error.message,
    });
  }
});

// get all products of a shop
router.get("/get-product-by-id/:id", async (req, res, next) => {
  try {
    const unitProducts = await Product.findById(req.params.id);
    res.status(201).json({
      success: true,
      data: unitProducts,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: error.message,
    });
  }
});


// delete product of a shop
router.delete("/delete-product/:id", async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    res.status(201).json({
      success: true,
      message: product.productName + " product deleted successfully!",
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: error.message,
    });
  }
});

router.post("/upload", upload.single("product_images"), function (req, res) {
  cloudinary.uploader.upload(
    req.file.path,
    {
      folder: "cms-images",
    },
    function (err, result) {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "Error in cloud",
        });
      }

      res.status(200).json({
        success: true,
        message: "Your Image Uploaded Successfully!",
        url: result.secure_url,
      });
    }
  );
});

// update for a product
router.put("/update-product/:id", async (req, res, next) => {
  try {
    const productId = req.params.id;
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(400).json({
        success: false,
        error: "Product Id is invalid!",
      });
    } else {
      // Update the produc
      const updateProductDoc = await Product.findByIdAndUpdate(
        productId,
        req.body
      );

      res.status(201).json({
        success: true,
        message: `${product.productName} has been edited successfully`,
      });
    }
  } catch (error) {
    return res.status(404).json({
      success: false,
      error: error.message,
    });
  }
});

router.get("/product-category/:slug", async (req, res) => {
  try {
    const category = await Category.findOne({ name: req.params.slug });
    const products = await Product.find({ main_category: category }).populate(
      "main_category"
    );
    res.status(200).send({
      success: true,
      category,
      products,
    });
  } catch (error) {
    console.log(error);
    res.status(400).send({
      success: false,
      error,
      message: "Error While Getting products",
    });
  }
});

router.post("/product-filters" , async (req, res) => {
  try {
    const { size, radio } = req.body;
    let args = {};
    if (size.length > 0) args.main_category = size;
    if (radio.length) args.salePrice = { $gte: radio[0], $lte: radio[1] };
    const products = await Product.find(args);
    res.status(200).send({
      success: true,
      products,
    });
  } catch (error) {
    console.log(error);
    res.status(400).send({
      success: false,
      message: "Error While Filtering Products",
      error,
    });
  }
});

router.get("/related-product/:pid/:cid", async (req, res) => {
  try {
    const { pid, cid } = req.params;
    const products = await Product
      .find({
        main_category: cid,
        _id: { $ne: pid },
      })
      .populate("main_category");
    res.status(200).send({
      success: true,
      products,
    });
  } catch (error) {
    console.log(error);
    res.status(400).send({
      success: false,
      message: "error while geting related product",
      error,
    });
  }
});

export default router;
