// import client from '../config/twilloconfig.js'; // Adjust the path as necessary
import userModel from "../models/userModel.js";

// Generate OTP and send SMS
export const sendOtp = async (req, res) => {
    try {
        const otp = Math.floor(100000 + Math.random() * 900000).toString(); // Generate a 6-digit OTP
        const phoneNumber = req.body.phoneNumber;

        // Save OTP and phoneNumber to the database for later verification
        await userModel.updateOne({ phoneNumber }, { otp });

        const message = await client.messages.create({
            body: `Your verification code is ${otp}`,
            from: process.env.TWILIO_PHONE_NUMBER || "",
            to: phoneNumber
        });

        res.status(200).json({ message: 'OTP sent successfully', sid: message.sid });
    } catch (error) {
        res.status(500).json({ message: 'Error sending OTP', error });
    }
};

// Verify OTP
export const verifyOtp = async (req, res) => {
    try {
        const { phoneNumber, otp } = req.body;
        const user = await userModel.findOne({ phoneNumber, otp });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        // OTP is valid; proceed with registration/login
        await userModel.updateOne({ phoneNumber }, { otp: null, verified: true });
        res.status(200).json({ message: 'OTP verified successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error verifying OTP', error });
    }
};
