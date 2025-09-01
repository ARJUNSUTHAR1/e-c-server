import express from "express";
import ChallengeModel from "../models/Challenge.js";

const router = express.Router();

// POST /api/v1/challenge/create
router.post("/create", async (req, res) => {
  try {
    const {
      userId,
      name,
      marquisName,
      number,
      gmail,
      countPeople, // should be array of objects with {name, asid}
    } = req.body;

    if (!userId) return res.status(400).json({ message: "User ID required" });

    const existingChallenge = await ChallengeModel.findOne({
      userId,
      status: "Pending",
    });
    if (existingChallenge)
      return res
        .status(400)
        .json({ message: "You already have an active challenge" });

    const expiryDate = new Date();
    expiryDate.setMonth(expiryDate.getMonth() + 4);

    const newChallenge = new ChallengeModel({
      userId,
      name,
      marquisName,
      number,
      gmail,
      countPeople,
      expiryDate,
    });

    await newChallenge.save();

    res.status(201).json({
      success: true,
      message: "Challenge created successfully",
      challenge: newChallenge,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});



router.get('/all-challenges', async (req, res) => {
  try {
    const challenges = await ChallengeModel.find().populate('userId');
    res.status(200).json({ success: true, data: challenges });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});
router.get('/your-challenges/:id', async (req, res) => {
  try {
    const userId = req.params.id;

    const challenges = await ChallengeModel.find({ userId }).populate('userId');

    res.status(200).json({ success: true, data: challenges });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});
export default router;
