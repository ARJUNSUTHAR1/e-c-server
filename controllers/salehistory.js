import express from "express";
import { requireSignIn } from "../middlewares/authMiddleware.js";
import SalesSchema from "../models/SalesModel.js";

const router = express.Router();

// Get all sales history
router.get(
  "/get-all-history",
  async (req, res, next) => {
    try {
      const AllSalesHistory = await SalesSchema.find({});
      res.status(201).json({
        success: true,
        AllSalesHistory,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: error.message,
      });
    }
  }
);

// Get sales history by date range
router.get(
  "/get-sales-by-date",
  async (req, res, next) => {
    try {
      const { start, end } = req.query;

      // Ensure both start and end dates are provided
      if (!start || !end) {
        return res.status(400).json({
          success: false,
          message: "Start and end dates are required.",
        });
      }

      // Parse the start and end dates
      const startDate = new Date(start);
      const endDate = new Date(end);

      // Adjust end date to include the entire day
      endDate.setHours(23, 59, 59, 999);


      // Fetch sales within the date range
      const salesHistory = await SalesSchema.find({
        createdAt: { $gte: startDate, $lte: endDate },
      }).populate("user", "name asid profileImage rank") 
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        salesHistory,
      });
    } catch (error) {
      console.error("Error fetching sales by date:", error);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

export default router;
