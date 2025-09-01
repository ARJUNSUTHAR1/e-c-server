import express from "express";
import { requireSignIn } from "../middlewares/authMiddleware.js";
import incomeHistorySchema from "../models/incomeHistoryModel.js";


const router = express.Router();

router.get("/get-all-history", async (req, res, next) => {
    const { date } = req.query;

    if (!date) {
        return res.status(400).json({
            success: false,
            message: "Date is required.",
        });
    }

    try {
        // Parse the provided date
        const targetDate = new Date(date);
        if (isNaN(targetDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid date format. Use YYYY-MM-DD.",
            });
        }

        // Calculate the start and end of the day (UTC)
        const startOfDay = new Date(targetDate.setUTCHours(0, 0, 0, 0));
        const endOfDay = new Date(targetDate.setUTCHours(23, 59, 59, 999));

        // Query to find records within the specified date range and filter totalAllDownlineSales > 0
        const AllincomeHistory = await incomeHistorySchema
            .find({
                date: {
                    $gte: startOfDay,
                    $lte: endOfDay,
                },
                totalAllDownlineSales: { $gt: 0 }, // Ensure sales are greater than 0
            }).populate("userId", "name asid rank panDetails contactDetails activenes ").sort({ incomegenration: -1 }); // Sort by income in descending order
            

        res.status(200).json({
            success: true,
            AllincomeHistory,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error while fetching income history.",
            error: error.message,
        });
    }
});

router.get(
    "/get-id-history",
    requireSignIn,
    async (req, res, next) => {
        try {
            const { month, year } = req.query;

            // Convert month/year to a date range
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0);

            const incomeHistory = await incomeHistorySchema.find({
                userId: req.user._id,
            }).populate("userId", "name asid rank profileImage");

            res.status(200).json({ success: true, incomeHistorybyId: incomeHistory });
        } catch (error) {
            console.error("Error fetching income history:", error);
            res.status(500).json({ success: false, message: error.message });
        }
    })

// Update Income History API
router.put("/update-history/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Find and update the income history
        const updatedIncomeHistory = await incomeHistorySchema.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true }
        );

        if (!updatedIncomeHistory) {
            return res.status(404).json({ success: false, message: "Record not found" });
        }

        res.status(200).json({ success: true, message: "Updated successfully", data: updatedIncomeHistory });
    } catch (error) {
        console.error("Error updating income history:", error);
        res.status(500).json({ success: false, message: "Error updating data" });
    }
});

// delete parentCategory of a shop
router.delete("/delete-parentCategory/:id", async (req, res, next) => {
    try {
        const parentCategoryId = req.params.id;

        const parentCategory = await ParentCategory.findByIdAndDelete(parentCategoryId);

        if (!parentCategory) {
            return res.status(400).json({
                success: false,
                error: "parentCategory is not found with this id",
            });
        }

        res.status(201).json({
            success: true,
            message: "parentCategory deleted successfully!",
            parentCategory,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            error: error.message,
        });
    }
});

// Update parentCategory of a shop
router.put(
    "/update-parentCategory/:id",
    async (req, res, next) => {
        try {
            const parentCategoryId = req.params.id;

            const { name } = req.body;

            const parentCategory = await ParentCategory.findById(parentCategoryId);

            if (!parentCategory) {
                return res.status(400).json({
                    success: false,
                    error: "parentCategory is not found with this id",
                });
            }

            // Update parentCategory
            parentCategory.name = name;
            await parentCategory.save();

            res.status(200).json({
                success: true,
                message: "parentCategory updated successfully!",
                parentCategory,
            });
        } catch (error) {
            return res.status(400).json({
                success: false,
                error: error.message,
            });
        }
    }
);



export default router;
