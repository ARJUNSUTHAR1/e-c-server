import mongoose from "mongoose";

const SalesSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.ObjectId,
            ref: "Users",
            required: true,
        },
        asid: {
            type: Number,
            required: true,
        },
        sponserAsid: {
            type: Number,
            required: true,
        },
        commissionDistribution: [
            {
                user: { type: mongoose.ObjectId, ref: "Users" },
                amount: { type: Number },
                rank: { type: String },
                generation: { type: Number },
            },
        ],
        currentrank: {
            type: String,
            required: true,
        },
        saleAmount: {
            type: Number,
            required: true,
        },
        saleAmountGst: {
            type: Number,
            required: true,
        },
        orderId: {
            type: mongoose.ObjectId,
            ref: "Order",
        },
    },
    { timestamps: true }
);

export default mongoose.model("Sales", SalesSchema);
