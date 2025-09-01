import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.ObjectId,
      ref: "Users",
      required: true, 
    },
    amount: { 
      type: Number, 
      required: true,
    },
    transactionId: {
      type: String,
      required: true,
    },
    receiptimg: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      default: "Pending",
      enum: ["Pending", "Completed", "Failed"],
    },
  },
  { timestamps: true }
);


export default mongoose.model("Wallet", walletSchema);