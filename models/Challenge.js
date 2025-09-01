import mongoose from "mongoose";

const challengeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },
    targetRank: {
      type: String,
      default: "Marquis",
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    totalSalesDuringPeriod: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["Pending", "Passed", "Failed"],
      default: "Pending",
    },
    name: {
      type: String,
    },
    marquisName: {
      type: String,
    },
    number: {
      type: String,
    },
    gmail: {
      type: String,
    },
    countPeople: [
      {
        name: String,
        asid: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Challenge", challengeSchema);
