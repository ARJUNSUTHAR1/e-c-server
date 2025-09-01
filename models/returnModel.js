import mongoose from "mongoose";

const returnSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      default: "Pending",
    },
    returnDate: {
      type: Date,
      default: Date.now,
    },
    name: {
      type: String,
      required: true,
    },
    agreeTerms: {
      type: Boolean,
      default: false,
    },
    signatureImg: {
      type: String,
    },
    bankName: {
      type: String,
      required: true,
    },
    marquisName: {
      type: String,
      required: true,
    },
    accountNumber: {
      type: String,
      required: true,
    },
    ifscCode: {
      type: String,
      required: true,
    },
    mobileNumber: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

// ✅ Fix here
export default mongoose.models.Return || mongoose.model("Return", returnSchema);