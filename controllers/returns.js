import express from "express";
import ReturnModel from "../models/returnModel.js";
import SalesSchema from "../models/SalesModel.js";
import incomeHistorySchema from "../models/incomeHistoryModel.js";

const router = express.Router();

router.post('/create-return', async (req, res) => {
    try {
        const {
            orderId,
            userId,
            reason,
            name,
            bankName,
            accountNumber,
            ifscCode,
            mobileNumber,
            marquisName,
            agreeTerms,
        } = req.body;

        if (
            !orderId ||
            !userId ||
            !reason ||
            !name ||
            !bankName ||
            !accountNumber ||
            !ifscCode ||
            !mobileNumber ||
            !marquisName ||
            !agreeTerms 
        ) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const newReturn = new ReturnModel({
            orderId,
            userId,
            reason,
            status: 'Pending',
            returnDate: new Date(),
            name,
            bankName,
            marquisName,
            accountNumber,
            ifscCode,
            mobileNumber,
            agreeTerms,
        });

        await newReturn.save();

        res.status(201).json({
            success: true,
            message: 'Return request created successfully',
            return: newReturn,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
});

router.put('/accept-return', async (req, res) => {
    const { asid, returnId } = req.body;

    try {
        if (!asid) {
            return res.status(400).json({ success: false, message: "asid  is required" });
        }
        // Find the sales object related to the userId
        const userSales = await SalesSchema.findOne({ asid: asid }).populate('orderId');

        if (!userSales) {
            return res.status(404).json({ success: false, message: "No sales record found for this user" });
        }

        const orderDate = new Date(userSales.orderId.createdAt);
        const year = orderDate.getUTCFullYear();
        const month = orderDate.getUTCMonth(); // 0-indexed, Jan = 0
        const startOfMonth = new Date(Date.UTC(year, month, 1, 0, 0, 0));
        const endOfMonth = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59));

        const userIds = userSales.commissionDistribution.map(item => item.user);

        const incomeHistories = await incomeHistorySchema.find({
            userId: { $in: userIds },
            date: { $gte: startOfMonth, $lte: endOfMonth }
        }).populate("userId", "name asid rank");

        for (const commission of userSales.commissionDistribution) {
            const { user, amount } = commission;
            const history = incomeHistories.find(hist => hist.userId._id.toString() === user.toString());
            if (history) {
                history.return = (history.return || 0) + amount; // Add to return field
                await history.save();
            }
        }

        const returns = await ReturnModel.findOne({ _id: returnId });
        returns.status = "Accepted"
        await returns.save();

        return res.status(200).json({
            success: true,
            message: "Return accepted successfully",
            incomeHistories: incomeHistories,
            // filteredHistories
        });

    } catch (error) {
        console.error("Error in acceptReturn:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
})

// Get all returns
router.get('/get-return/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const returns = await ReturnModel.findOne({ userId: id });

        res.status(200).json({ success: true, data: returns });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
});


router.get('/all-returns', async (req, res) => {
    try {
        const returns = await ReturnModel.find().populate('orderId userId');
        res.status(200).json({ success: true, data: returns });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
});


export default router;
