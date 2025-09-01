import mongoose from "mongoose";

const { model, models, Schema } = mongoose;

const ProductSchema = new Schema(
  {
    productName: {
      type: String,
      required: true,
    },
    mainDescription: {
      type: String,
      required: true,
    },
    hsncode: {
      type: String,
    },
    main_category: {
      type: Schema.Types.ObjectId,
      ref: "TotalCategory",
      required: true,
    },
    regularPrice: {
      type: String,
      required: true,
    },
    salePrice: {
      type: String,
      required: true,
    },
    shopCategory: {
      type: String,
      required: true,
      default: "",
    },
    product_images: [
      {
        color: { type: String },
        src: { type: String },
      },
    ],
    colors: {
      type: [String], // Array of strings for color options
      default: [],
    },
    sizes: {
      type: [String], // Array of strings for size options
      default: [],
    },
    stock: {
      type: String, // Single value for total stock quantity
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Product = models.Product || model("Product", ProductSchema);

export default Product;
