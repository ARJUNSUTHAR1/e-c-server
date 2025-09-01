import mongoose from "mongoose";

const incomeHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },
    asid: {
      type: String,
      required: true,
    },
    sponserAsid: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    income: {
      type: Number,
      required: true,
    },
    incomegenration: {
      type: Number,
      default:0,
    },
    netpayble: {
      type: Number,
      default:0,
    },
    tds: {
      type: Number,
      default:0
    },
    nogpg: {
      type: Boolean,
      default: false
    },
    ods: {
      type: Number,
      default:0
    },
    return: {
      type: Number,
      default:0
    },
    isincomerecived: {
      type: Boolean,
      default: false
    },
    salesAmount: {
      type: Number,
      required: true,
    },
    salesAmountGST: {
      type: Number,
      required: true,
    },
    totalAllDownlineSales: {
      type: Number,
      required: true,
    },
    totalAllDownlineSalesGST: {
      type: Number,
      required: true,
    },
    commissionAmount: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("IncomeHistory", incomeHistorySchema);
