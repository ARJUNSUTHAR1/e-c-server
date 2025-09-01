import mongoose from "mongoose";

const commissionSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
    },
    user: {
      type: mongoose.ObjectId,
      ref: "Users",
      required: true,
    },
    sourceAsid: {
      type: Number,
      required: true,
    },
    saleAmount: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Commission", commissionSchema);
