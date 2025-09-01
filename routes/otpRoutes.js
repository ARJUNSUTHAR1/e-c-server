import express from "express";
import {
    sendOtp,
    verifyOtp
} from "../controllers/sendSms.js";

//router object
const router = express.Router();

//Otp Send 
router.post("/sendOtp", sendOtp);


export default router;