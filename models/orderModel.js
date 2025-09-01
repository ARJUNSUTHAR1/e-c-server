import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },
    asid: {
      type: String,
    },
    shippingCharge: {
      type: String,
    },
    orderno: {
      type: String,
    },
    marquisname: {
      type: String,
    },
    totalWithoutGst: {
      type: String,
    },
    totalAmountWithGst: {
      type: String,
    },
    shippedAddress: {
      type: String,
    },
    fullname: {
      type: String,
    },
    phoneinfo: {
      type: String,
    },
    productDetails: [
      {
        name: { type: String, required: true }, // Product name
        price: { type: String, required: true }, // Product price
        size: { type: String },
        color: { type: String },
        quantity: { type: String },
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product", // Matches your Product model export name
        },
      },
    ],
    status: {
      type: String,
      default: "Not Process",
      enum: ["Not Process", "Processing", "Shipped", "Delivered", "Cancel"],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
