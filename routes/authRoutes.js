import express from "express";
import {
  registerController,
  loginController,
  testController,
  forgotPasswordController,
  updateProfileController,
  getOrdersController,
  getAllOrdersController,
  orderStatusController,
  getAllUsersController,
  blockUserController,
  profileCompletionController,
  profileDocumentsUpload,
  getProfileController,
  getDownlineController,
  getWalletDetails,
  getAllWalletDetails,
  walletControllers,
  CreateWalletController,
  addMoneyController,
  useMoneyController,
  completionStatusController,
  updateRankController,
  addCommissionSponserController,
  getLatestOrderController,
  ProfilePhotoController,
  tokenController,
  addLicenseController,
  giveLicenseController,
  getAllCommissionController,
  getChunksAllUsersController,
  getCommissionController,
  ForcedUpdateRank,
  verifyUserController,
  getAllDownlineDetailsController,
  getAllDownlineDetailsHistoryController,
  calculateAndUpdateDownlineSalesController,
  getFullDownline,
  getOrderByIdController,
  getDownlinebyid,
  getFullTeam
} from "../controllers/authController.js";
import { requireSignIn } from "../middlewares/authMiddleware.js";
import multer from "multer";
import userModel from "../models/userModel.js";

const storage = multer.diskStorage({});
const upload = multer({ storage });

//router object
const router = express.Router();

//routing
//REGISTER || METHOD POST
router.post("/register", registerController);

router.get("/users/:id/verify/:token", tokenController);

//LOGIN || POST
router.post("/login", loginController);

router.get("/validate-asid", async (req, res) => {
  const { asid } = req.query;
  const user = await userModel.findOne({ asid });
  console.log("hello");

  if (user) {
    res.json({ exists: true });
  } else {
    res.json({ exists: false });
  }
});

//Forgot Password || POST
router.post("/forgot-password", forgotPasswordController);

//test routes
router.get("/test", testController);

//protected User route auth
router.get("/user-auth", requireSignIn, async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id).select("isFirstTime");
    if (!user) {
      return res.status(404).send({ ok: false, message: "User not found" });
    }
    res.status(200).send({ ok: true, isFirstTime: user.isFirstTime });
  } catch (error) {
    console.error("Error in user-auth route:", error);
    res.status(500).send({ ok: false, message: "Server error" });
  }
});

router.get("/profile-complete", requireSignIn, async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id);
    if (!user) {
      return res.status(404).send({ ok: false, message: "User not found" });
    }

    if (user.profileCompletion === 100) {
      return res.status(200).send({ ok: true });
    }

    return res.status(204).end();
  } catch (error) {
    console.error("Error in profile-complete route:", error);
    res.status(500).send({ ok: false, message: "Server error" });
  }
});

router.put("/update-first-time", requireSignIn, async (req, res) => {
  try {
    const userId = req.user._id;
    const updatedUser = await userModel.findByIdAndUpdate(
      userId,
      { isFirstTime: false },
      { new: true }
    );

    if (!updatedUser) {
      return res
        .status(404)
        .send({ success: false, message: "User not found" });
    }

    res
      .status(200)
      .send({ success: true, message: "isFirstTime updated successfully" });
  } catch (error) {
    console.error("Error updating isFirstTime:", error);
    res.status(500).send({ success: false, message: "Server error" });
  }
});
//protected Admin route auth
router.get("/admin-auth", (req, res) => {
  res.status(200).send({ ok: true });
});

//update profile
router.put("/profile", requireSignIn, updateProfileController);

router.get("/invoice/:orderId", getOrderByIdController);

//orders
router.get("/orders", requireSignIn, getOrdersController);

//all orders
router.get("/all-orders", getAllOrdersController);


router.get('/latest-order', getLatestOrderController);


// order status update
router.put("/order-status/:orderId", orderStatusController);

router.get("/all-users-chunks", getChunksAllUsersController);
router.get("/all-users", getAllUsersController);

router.put("/block-user", blockUserController);

router.put("/verify-user", verifyUserController); //routes

router.put("/profile-completion", requireSignIn, profileCompletionController);
router.put("/profile-documents", requireSignIn, profileDocumentsUpload);


router.get("/completion-status", requireSignIn, completionStatusController);

router.get("/get-profile", requireSignIn, getProfileController);

router.post(
  "/profile-photo",
  requireSignIn,
  upload.single("profilePhoto"),
  ProfilePhotoController
);

router.get("/get-downline-by-id/:userasid", getDownlinebyid);
router.get("/get-downline", requireSignIn, getDownlineController);

router.get("/get-team/:userasid", getFullDownline);
router.get("/getFullTeam/:userasid", getFullTeam);

router.post("/wallet", requireSignIn, CreateWalletController);

router.get("/get-wallet", requireSignIn, getWalletDetails);

router.get("/admin-wallet", getAllWalletDetails);

router.put("/admin-wallet/:walletId", walletControllers);

router.put("/add-money/:walletId", addMoneyController);

router.put("/checkout", requireSignIn, useMoneyController);

router.get("/downline-sales", getAllDownlineDetailsController);
router.post("/downline-historysales", getAllDownlineDetailsHistoryController);

router.put("/all-downline-sales", requireSignIn, calculateAndUpdateDownlineSalesController);

router.get("/update-rank", requireSignIn, updateRankController);

router.put(
  "/add-sponser-commission",
  requireSignIn,
  addCommissionSponserController
);

router.get("/add-license", requireSignIn, addLicenseController);

router.put("/give-license", requireSignIn, giveLicenseController);

router.get("/commission", requireSignIn, getCommissionController);

router.put("/force-update/:id", ForcedUpdateRank);

//all commission for admin panel
router.get("/all-commission", getAllCommissionController);

router.post("/save-signature", requireSignIn, async (req, res) => {
  const { signature } = req.body;
  const userId = req.user._id;

  if (!signature) return res.status(400).json({ message: "No signature data" });

  try {
    // Find the existing user by ID and update the signatureData field
    const user = await userModel.findByIdAndUpdate(
      userId,
      { signatureData: signature },
      { new: true } // Returns the updated document
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "Signature saved successfully", user });
  } catch (error) {
    console.error("Error saving signature:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
