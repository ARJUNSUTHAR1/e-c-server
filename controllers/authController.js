import userModel from "../models/userModel.js";
import orderModel from "../models/orderModel.js";
import walletModel from "../models/walletModel.js";
import { comparePassword, hashPassword } from "./../helpers/authHelper.js";
import JWT from "jsonwebtoken";
import crypto from "crypto";
import sendEmail from "../utils/sendEmail.js";
import tokenModel from "../models/tokenModel.js";
import multer from "multer";
import cloudinary from "../config/cloudinaryConfig.js";
import commissionModel from "../models/commissionModel.js";
import incomeHistoryModel from "../models/incomeHistoryModel.js";
import SalesModel from "../models/SalesModel.js";
import mongoose from "mongoose";

const storage = multer.memoryStorage();

const generateAsid = async () => {
  let asid = "";
  let asidExists = true;

  while (asidExists) {
    asid = Math.floor(100000 + Math.random() * 900000).toString();

    const existingUser = await userModel.findOne({ asid });
    if (!existingUser) {
      asidExists = false;
    }
  }
  return asid;
};

export const registerController = async (req, res) => {
  try {
    const { name, email, password, sponserAsid } = req.body;
    if (!name) {
      return res.send({ error: "Name is Required" });
    }
    if (!email) {
      return res.send({ message: "Email is Required" });
    }
    if (!password) {
      return res.send({ message: "Password is Required" });
    }
    if (!sponserAsid) {
      return res.send({ message: "Sponser Asid is Required" });
    }

    const asid = await generateAsid();

    const exisitingUser = await userModel.findOne({ email });
    if (exisitingUser) {
      return res.status(200).send({
        success: false,
        message: "Email already in use.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).send({ message: "Invalid email format" });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .send({ message: "Password must be at least 8 characters long" });
    }

    const hashedPassword = await hashPassword(password);
    const user = await new userModel({
      name,
      email,
      sponserAsid,
      password: hashedPassword,
      asid,
    }).save();

    const token = await new tokenModel({
      userId: user._id,
      token: crypto.randomBytes(32).toString("hex"),
    }).save();

    // await sendEmail(
    //   user.email,
    //   "Welcome to Our Platform",
    //   `
    //     <h2>Welcome, ${user.name}!</h2>
    //     <p>Your account has been successfully created.</p>
    //     <p><strong>Email:</strong> ${user.email}</p>
    //     <p><strong>Password:</strong> ${password}</p>
    //     <br/>
    //     <p>Use these credentials to log in and get started.</p>
    //   `
    // );

    res.status(201).send({
      success: true,
      message: "Kindly Login with your email",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in Registeration",
      error,
    });
  }
};

export const tokenController = async (req, res) => {
  try {
    const user = await userModel.findById(req.params.id);
    if (!user) return res.status(400).send({ message: "Invalid Link" });

    const token = await tokenModel.findOne({
      userId: user._id,
      token: req.params.token,
    });

    if (!token) return res.status(400).send({ message: "Invalid Link" });

    user.verified = true;
    await user.save();

    setTimeout(async () => {
      await tokenModel.deleteOne({ _id: token._id });
      console.log("Token removed after 5 seconds");
    }, 5000);
    res.status(200).send({ message: "Email Verified" });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in Verification",
      error,
    });
  }
};

export const loginController = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).send({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = await userModel.findOne({
      $or: [{ email: email }, { asid: email }],
    });

    if (!user) {
      return res.status(404).send({
        success: false,
        message: "Email is not registered",
      });
    }

    // if (!user.verified) {
    //   return res.status(400).send({
    //     success: false,
    //     message: "Please verify your email before logging in.",
    //   });
    // }

    if (user.isBlocked) {
      return res.status(403).send({
        success: false,
        message: "You are blocked from accessing this site.",
      });
    }

    const match = await comparePassword(password, user.password);
    if (!match) {
      return res.status(401).send({
        success: false,
        message: "Invalid Password",
      });
    }

    const sponsor = await userModel.findOne({ asid: user.sponserAsid });

    const token = await JWT.sign({ _id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(200).send({
      success: true,
      message: "Login successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        sponserAsid: user.sponserAsid,
        role: user.role,
        asid: user.asid,
        rank: user.rank,
        sponsorName: sponsor?.name,
        walletAmount: user.walletAmount,
        profileCompletion: user.profileCompletion,
        createdAt: user.createdAt,
        isFirstTime: user.isFirstTime,
        profileImage: user.profileImage,
        salesAmount: user.salesAmount,
        totalAllDownlineSales: user.totalAllDownlineSales,
        totalAllDownlineSalesGST: user.totalAllDownlineSalesGST,
      },
      token,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in login",
      error,
    });
  }
};

export const forgotPasswordController = async (req, res) => {
  try {
    const { email, answer, newPassword } = req.body;
    if (!email) {
      res.status(400).send({ message: "Email is required" });
    }
    if (!answer) {
      res.status(400).send({ message: "answer is required" });
    }
    if (!newPassword) {
      res.status(400).send({ message: "New Password is required" });
    }
    const user = await userModel.findOne({ email, answer });
    //validation
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "Wrong Email Or Answer",
      });
    }
    const hashed = await hashPassword(newPassword);
    await userModel.findByIdAndUpdate(user._id, { password: hashed });
    res.status(200).send({
      success: true,
      message: "Password Reset Successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Something went wrong",
      error,
    });
  }
};

//test controller
export const testController = (req, res) => {
  try {
    res.send("Protected Routes");
  } catch (error) {
    console.log(error);
    res.send({ error });
  }
};

//update prfole
export const updateProfileController = async (req, res) => {
  try {
    const { name, email, password, address, phone, agreementimg, agreementimg2 } = req.body;
    const user = await userModel.findById(req.user._id);
    //password
    if (password && password.length < 6) {
      return res.json({ error: "Passsword is required and 6 character long" });
    }
    const hashedPassword = password ? await hashPassword(password) : undefined;
    const updatedUser = await userModel.findByIdAndUpdate(
      req.user._id,
      {
        name: name || user.name,
        password: hashedPassword || user.password,
        phone: phone || user.phone,
        address: address || user.address,
        agreementimg: agreementimg || user.agreementimg,
        agreementimg2: agreementimg2 || user.agreementimg2,
      },
      { new: true }
    );
    res.status(200).send({
      success: true,
      message: "Profile Updated Successfully",
      updatedUser,
    });
  } catch (error) {
    console.log(error);
    res.status(400).send({
      success: false,
      message: "Error While Update profile",
      error,
    });
  }
};

export const getOrderByIdController = async (req, res) => {
  try {
    const { orderId } = req.params;

    // Fetch order by ID and populate required fields
    const order = await orderModel
      .findById(orderId)
      .populate("buyer", "name email phone"); // Populate buyer's details

    if (!order) {
      return res.status(404).send({
        success: false,
        message: "Order not found",
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Error fetching order by ID:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching order details",
      error: error.message,
    });
  }
};

//orders
export const getOrdersController = async (req, res) => {
  try {
    const orders = await orderModel
      .find({ buyer: req.user._id })
      .populate("buyer", "name"); // Populate buyer's name only

    res.json(orders);
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error While Getting Orders",
      error,
    });
  }
};

//orders
export const getAllOrdersController = async (req, res) => {
  try {
    // Extract start and end dates from query parameters
    const { start, end } = req.query;

    // Validate query parameters
    if (!start || !end) {
      return res.status(400).json({
        success: false,
        message: "Please provide both startDate and endDate in the query.",
      });
    }

    // Parse the start and end dates
    const startDate = new Date(start);
    const endDate = new Date(end);

    // Adjust end date to include the entire day
    endDate.setHours(23, 59, 59, 999);

    console.log(endDate)

    // Fetch orders within the date range
    const orders = await orderModel
      .find({
        createdAt: { $gte: startDate, $lte: endDate },
      })
      .populate("buyer", "name")
      .sort({ _id: -1 });

    res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error("Error in getOrdersByDateController:", error);
    res.status(500).send({
      success: false,
      message: "Error While Getting Orders",
      error: error.message,
    });
  }
};

export const getLatestOrderController = async (req, res) => {
  try {
    // Fetch the latest order
    const latestOrder = await orderModel
      .findOne() // Fetch a single document
      .sort({ createdAt: -1 }) // Sort by createdAt in descending order
      .populate("buyer", "name"); // Populate buyer with only the name field

    // Check if an order was found
    if (!latestOrder) {
      return res.status(404).json({
        success: false,
        message: "No orders found.",
      });
    }

    res.json({
      success: true,
      data: latestOrder,
    });
  } catch (error) {
    console.error("Error in getLatestOrderController:", error);
    res.status(500).send({
      success: false,
      message: "Error While Getting Latest Order",
      error: error.message,
    });
  }
};

//order status
export const orderStatusController = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    const orders = await orderModel.findByIdAndUpdate(
      orderId,
      { status },
      { new: true }
    );
    res.json(orders);
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error While Updating Order",
      error,
    });
  }
};

export const getChunksAllUsersController = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query; // Default to page 1 and 50 users per page
    const skip = (page - 1) * limit;

    const totalUsers = await userModel.countDocuments(); // Count total users
    const users = await userModel
      .find({})
      .sort({ createdAt: -1 }) // Sort by creation date
      .skip(skip) // Skip previous pages
      .limit(parseInt(limit)); // Limit to page size

    res.json({
      success: true,
      totalUsers,
      currentPage: page,
      totalPages: Math.ceil(totalUsers / limit),
      users,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({
      success: false,
      message: "Error While Getting Users",
      error,
    });
  }
};

export const getAllUsersController = async (req, res) => {
  try {
    const users = await userModel.find({}, "createdAt commissionAmountGenration agreementimg agreementimg2 kycDetails bankDocument name email rank asid sponserAsid totalAllDownlineSales commissionAmount panDetails bankDetails") // Fetch only required fields
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      users,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({
      success: false,
      message: "Error While Getting Users",
      error,
    });
  }
};


export const blockUserController = async (req, res) => {
  try {
    const { userId, block } = req.body;
    const user = await userModel.findByIdAndUpdate(
      userId,
      { isBlocked: block },
      { new: true }
    );

    res.status(200).send({
      success: true,
      message: `User has been ${block ? "blocked" : "unblocked"}`,
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error While Blocking User",
      error,
    });
  }
};

export const verifyUserController = async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await userModel.findByIdAndUpdate(
      userId,
      { verified: true },
      { new: true }
    );

    res.status(200).send({
      success: true,
      message: "User has been verified",
      user,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error While Verifying User",
      error,
    });
  }
};

const calculateProfileCompletion = (user) => {
  let filled = 0;
  let total = 25; // total fields

  const getField = (section, field) => user[section]?.[0]?.[field] ?? "";

  // KYC
  if (getField("kycDetails", "adharName")) filled++;
  if (getField("kycDetails", "adharNumber")) filled++;

  // PAN
  if (getField("panDetails", "panCardName")) filled++;
  if (getField("panDetails", "panCardNumber")) filled++;

  // BANK
  if (getField("bankDetails", "accountHolder")) filled++;
  if (getField("bankDetails", "accountNumber")) filled++;
  if (getField("bankDetails", "bank")) filled++;
  if (getField("bankDetails", "ifscCode")) filled++;
  if (getField("bankDetails", "branch")) filled++;

  // Address
  if (getField("addressDetails", "streetLine1")) filled++;
  if (getField("addressDetails", "streetLine2")) filled++;
  if (getField("addressDetails", "pinCode")) filled++;
  if (getField("addressDetails", "city")) filled++;
  if (getField("addressDetails", "district")) filled++;
  if (getField("addressDetails", "state")) filled++;

  // Contact
  if (getField("contactDetails", "phone")) filled++;
  if (getField("contactDetails", "phone2")) filled++;
  if (getField("contactDetails", "fatherName")) filled++;
  if (getField("contactDetails", "motherName")) filled++;
  if (getField("contactDetails", "DOB")) filled++;

  // Nominee
  if (getField("nominee", "firstName")) filled++;
  if (getField("nominee", "middleName")) filled++;
  if (getField("nominee", "lastName")) filled++;
  if (getField("nominee", "relation")) filled++;
  if (getField("nominee", "DOB")) filled++;

  return Math.round((filled / total) * 100); // percentage
};


export const profileCompletionController = async (req, res) => {
  try {
    const {
      kycDetails,
      panDetails,
      bankDetails,
      addressDetails,
      contactDetails,
      nominee,
    } = req.body;

    // Basic validation (optional)
    if (
      !kycDetails || !panDetails || !bankDetails || !addressDetails ||
      !contactDetails || !nominee
    ) {
      return res.status(400).json({
        success: false,
        message: "All required sections must be filled",
      });
    }

    const updateUser = await userModel.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          kycDetails,
          panDetails,
          bankDetails,
          addressDetails,
          contactDetails,
          nominee,
          profileCompletion: calculateProfileCompletion({
            kycDetails, panDetails, bankDetails, addressDetails, contactDetails, nominee
          }),
        },
      },
      { new: true }
    );

    if (!updateUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: updateUser,
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while updating the profile",
    });
  }
};

export const profileDocumentsUpload = async (req, res) => {
  try {
    const {
      kycDetails,
      panDetails,
      bankDocument,
      agreementimg,
      agreementimg2
    } = req.body;

    const updateUser = await userModel.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          kycDetails,
          panDetails,
          bankDocument,
          agreementimg,
          agreementimg2
        }
      },
      { new: true }
    );

    if (!updateUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.status(200).json({
      success: true,
      message: "Document images uploaded successfully",
      user: updateUser
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({
      success: false,
      message: "Something went wrong while uploading documents"
    });
  }
};


export const completionStatusController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id);

    let completion = 10;

    if (
      user.kycDetails[0]?.adharName &&
      user.kycDetails[0]?.adharNumber &&
      user.kycDetails[0]?.adharImage &&
      user.kycDetails[0]?.adharImageback
    ) {
      completion += 20;
    }

    if (
      user.panDetails[0]?.panCardName &&
      user.panDetails[0]?.panCardNumber &&
      user.panDetails[0]?.panImage
    ) {
      completion += 20;
    }

    if (user.bankDocument) {
      completion += 10;
    }

    if (
      user.bankDetails[0]?.accountHolder &&
      user.bankDetails[0]?.bank &&
      user.bankDetails[0]?.ifscCode &&
      user.bankDetails[0]?.branch &&
      user.bankDetails[0]?.accountNumber
    ) {
      completion += 10;
    }

    if (
      user.addressDetails[0]?.streetLine1 &&
      user.addressDetails[0]?.streetLine2 &&
      user.addressDetails[0]?.pinCode &&
      user.addressDetails[0]?.city &&
      user.addressDetails[0]?.district &&
      user.addressDetails[0]?.state
    ) {
      completion += 10;
    }

    if (
      user.contactDetails[0]?.phone &&
      user.contactDetails[0]?.fatherName &&
      user.contactDetails[0]?.motherName &&
      user.contactDetails[0]?.DOB
    ) {
      completion += 10;
    }

    if (
      user.nominee[0]?.firstName &&
      user.nominee[0]?.lastName &&
      user.nominee[0]?.middleName &&
      user.nominee[0]?.relation &&
      user.nominee[0]?.DOB
    ) {
      completion += 10;
    }

    completion = Math.min(completion, 100);

    user.profileCompletion = completion;
    await user.save();

    res.status(200).json({
      success: true,
      profileCompletion: completion,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error in calculating profile completion",
    });
  }
};

export const getProfileController = async (req, res) => {
  try {
    console.log("Current user asid:", req.user._id);
    const personalUser = await userModel.findById(req.user._id);
    res.status(200).send({
      success: true,
      message: "All users",
      personalUser,
    });
  } catch (error) {
    res.status(401).send({
      success: false,
      error,
      message: "Error in getting user information",
    });
  }
};

export const ProfilePhotoController = async (req, res) => {
  try {
    const userId = req.user._id; // Assuming the user ID is stored in the token
    if (!req.body.newImageLink) {
      return res.status(400).json({ message: "No link uploaded" });
    }
    // Check if the user exists
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    // Update user's profile photo in the database
    user.profileImage = req.body.newImageLink;
    await user.save(); // Save the updated user

    return res.status(200).json({
      message: "Profile photo updated successfully",
      profileImage: user.profileImage,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};

const getTeamTreeOptimized = async (asid) => {
  // Fetch all users in a single query
  const allUsers = await userModel.find({}).lean(); // Use `.lean()` for plain objects

  // Map users by their sponsorAsid for fast lookups
  const userMap = {};
  allUsers.forEach((user) => {
    userMap[user.asid] = { ...user, downline: [] };
  });

  // Build the tree structure
  const tree = [];
  allUsers.forEach((user) => {
    if (user.sponserAsid === asid) {
      tree.push(userMap[user.asid]); // Add direct downlines to the tree
    } else if (userMap[user.sponserAsid]) {
      userMap[user.sponserAsid].downline.push(userMap[user.asid]); // Add to parent's downline
    }
  });

  return tree;
};

const flattenDownlineWithPagination = (team, page, limit) => {
  const flatTeam = [];

  const flatten = (team) => {
    team.forEach((member) => {
      flatTeam.push({
        name: member.name,
        asid: member.asid,
        sponsorAsid: member.sponserAsid,
        rank: member.rank,
        createdAt: member.createdAt,
        salesAmount: member.salesAmount || 0,
        totalAllDownlineSales: member.totalAllDownlineSales || 0,
      });

      if (member.downline && member.downline.length > 0) {
        flatten(member.downline);
      }
    });
  };

  flatten(team);

  // Implement pagination
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  return flatTeam.slice(startIndex, endIndex);
};

// Backend Code
export const getFullDownline = async (req, res) => {
  try {
    const { userasid } = req.params;

    const user = await userModel.findOne({ asid: userasid });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Fetch the full downline tree
    const downlineTree = await getTeamTreeOptimized(userasid);


    return res.status(200).send({
      success: true,
      message: downlineTree.length ? "Your Team." : "No Team found",
      team: downlineTree, // Return paginated team directly
    });
  } catch (error) {
    console.error("Error fetching Team:", error);
    return res.status(500).send({
      success: false,
      message: "Error in getting Team",
    });
  }
};

export const getFullTeam = async (req, res) => {
  try {
    const { userasid } = req.params;

    // Check if the user exists
    const user = await userModel.findOne({ asid: userasid });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Use $graphLookup to fetch the entire downline hierarchy
    const pipeline = [
      {
        $match: { asid: userasid }, // Start with the specified user
      },
      {
        $graphLookup: {
          from: "users", // Collection name
          startWith: "$asid",
          connectFromField: "asid",
          connectToField: "sponserAsid",
          as: "downline", // Field to store the entire hierarchy
        },
      },
      {
        $project: {
          downline: 1, // Only return the downline field
        },
      },
    ];

    const result = await userModel.aggregate(pipeline);
    const downline = result[0]?.downline || [];

    // console.log(downline);
    // Flatten the downline for better readability
    const flatDownline = downline.map((member) => ({
      _id: member._id,
      name: member.name,
      asid: member.asid,
      sponsorAsid: member.sponserAsid,
      rank: member.rank,
      createdAt: member.createdAt,
      salesAmount: member.salesAmount || 0,
      totalAllDownlineSales: member.totalAllDownlineSales || 0,
      profileImage: member.profileImage || 0,
    }));

    return res.status(200).send({
      success: true,
      message: flatDownline.length ? "Your Team." : "No Team found",
      team: flatDownline,
      totalItems: flatDownline.length,
      teamLength: flatDownline.length,
    });

  } catch (error) {
    console.error("Error fetching Team:", error);
    return res.status(500).send({
      success: false,
      message: "Error in getting Team",
    });
  }
};

export const getDownlinebyid = async (req, res) => {
  try {
    const { userasid } = req.params;

    const downline = await userModel.find({ sponserAsid: userasid });
    return res.status(200).send({
      success: true,
      message: downline.length ? "Your downline." : "No downline found",
      downline,
    });
  } catch (error) {
    console.error("Error fetching Team:", error);
    return res.status(500).send({
      success: false,
      message: "Error in getting Team",
    });
  }
};

export const getDownlineController = async (req, res) => {
  try {
    const personalUser = await userModel.findById(req.user._id);

    if (!personalUser) {
      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }

    const downline = await userModel.find({ sponserAsid: personalUser.asid });
    const downlineWithFCRank = downline.filter((user) => user.rank === "FC");

    return res.status(200).send({
      success: true,
      message: downline.length ? "Your downline." : "No downline found",
      downline,
      downlineWithFCRank,
    });
  } catch (error) {
    console.error("Error fetching downline:", error);
    return res.status(500).send({
      success: false,
      message: "Error in getting downline",
    });
  }
};

export const CreateWalletController = async (req, res) => {
  try {
    const userId = req.user._id;
    const { amount, transactionId, receiptimg } = req.body;

    if (!amount) {
      return res.status(400).send({ message: "Amount is required." });
    }
    if (!transactionId) {
      return res.status(400).send({ message: "Transaction ID is required." });
    }
    if (!receiptimg) {
      return res.status(400).send({ message: "receiptimg  is required." });
    }

    const addWallet = await new walletModel({
      user: userId,
      amount,
      transactionId,
      receiptimg,
    }).save();

    res.status(201).send({
      success: true,
      message: "Money added to your wallet successfully.",
      addWallet,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "Error in adding money to your wallet.",
      error: error.message,
    });
  }
};

export const getWalletDetails = async (req, res) => {
  try {
    const userId = req.user._id;
    const wallet = await walletModel.find({ user: userId });

    if (!wallet) {
      return res.status(404).send({ error: "Error in fetching wallet" });
    }

    res.json(wallet);
  } catch (error) {
    success: false,
      res.status(500).send({ error: "Error fetching wallet details" });
  }
};

export const getAllWalletDetails = async (req, res) => {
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

    const wallet = await walletModel.find({
      createdAt: { $gte: startDate, $lte: endDate },
    });
    if (!wallet) {
      return res.status(404).send({ error: "Error in fetching wallet" });
    }
    res.json(wallet);
  } catch (error) {
    success: false,
      res
        .status(500)
        .send({ success: true, error: "Error fetching wallet details" });
  }
};

export const walletControllers = async (req, res) => {
  try {
    const { walletId } = req.params;
    const { status } = req.body;

    const wallet = await walletModel.findByIdAndUpdate(
      walletId,
      { status },
      { new: true }
    );
    if (!wallet)
      return res.status(404).json({ error: "Wallet transaction not found" });

    res.json(wallet);
  } catch (error) {
    console.log("Error in walletControllers:", error);
    res.status(500).send({ error: "Error updating wallet details" });
  }
};

export const addMoneyController = async (req, res) => {
  try {
    const wallet = await walletModel.findById(req.params.walletId);
    if (!wallet)
      return res.status(404).json({ error: "Wallet transaction not found" });

    if (wallet.status !== "Pending") {
      return res
        .status(400)
        .json({ error: "This transaction is already completed or failed" });
    }

    const user = await userModel.findById(wallet.user);
    if (!user) return res.status(404).json({ error: "User not found" });

    console.log("Before update:", user.walletAmount);
    user.walletAmount += wallet.amount;
    console.log("After update:", user.walletAmount);
    await user.save();

    wallet.status = "Completed";
    await wallet.save();

    res.status(200).json({
      success: true,
      message: "Transaction completed and amount added to user's wallet",
      user,
      wallet,
    });
  } catch (error) {
    console.log("Error in addMoneyController:", error);
    res.status(500).json({ error: "Server error" });
  }
};

export const useMoneyController = async (req, res) => {
  const session = await mongoose.startSession(); // Start a transaction session
  session.startTransaction();
  try {
    const user = await userModel.findById(req.user._id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const { newTotal, total, shippingcharge, shippedAddress, phoneinfo, fullname, orderno, marquisname, productDetails } = req.body;




    if (isNaN(Number(newTotal)) || isNaN(Number(total))) {
      return res.status(400).json({ error: "Invalid amount(s) provided" });
    }

    if (user.walletAmount < Number(newTotal)) {
      return res.status(400).json({ error: "Insufficient wallet balance" });
    }


    // Deduct wallet amount and create an order
    user.walletAmount -= Number(newTotal);


    const newOrder = new orderModel({
      buyer: req.user._id,
      asid: user.asid,
      productDetails: productDetails,
      totalAmountWithGst: Number(newTotal),
      shippingCharge: shippingcharge,
      totalWithoutGst: Number(total),
      shippedAddress: shippedAddress,
      phoneinfo: phoneinfo,
      fullname: fullname,
      orderno: orderno,
      marquisname: marquisname,
    });

    await newOrder.save({ session });

    // Update user's sales data
    user.salesAmount += Number(total);
    user.salesAmountGST += Number(newTotal);


    await user.save({ session });

    // Log the sale in the Sales model
    const newSale = new SalesModel({
      user: user._id,
      asid: user.asid,
      sponserAsid: user.sponserAsid,
      commissionDistribution: [], // Will populate after commission distribution
      currentrank: user.rank,
      saleAmount: Number(total),
      saleAmountGst: Number(newTotal),
      orderId: newOrder._id,
    });

    // Check rank and salesAmount for licenses
    let licensesToAdd = 0;
    if (user.rank === "Franchise") {
      if (user.salesAmount > 30000 && user.salesAmount < 100000) {
        licensesToAdd = 3;
      } else if (user.salesAmount >= 100000) {
        licensesToAdd = 9;
      }
    } else if (user.rank === "Bronze" && user.salesAmount >= 90000) {
      licensesToAdd = 6;
    }

    if (licensesToAdd > 0) {
      // Add licenses to the user's account
      user.licenses = (user.licenses || 0) + licensesToAdd;

      // Update license history
      user.licenseHistory = user.licenseHistory || [];
      user.licenseHistory.push({
        addedAt: new Date(),
        licensesAdded: licensesToAdd,
        rank: user.rank,
        salesAmount: user.salesAmount,
      });

      await user.save({ session });
    }



    const rankOrder = {
      FC: 0,
      Franchise: 20,
      Bronze: 30,
      Count: 40,
      Marquis: 42,
      Duke: 43,
    };

    let sponsor = await userModel.findOne({ asid: user.sponserAsid });
    let previousSponsorRank = rankOrder[user.rank];

    const commissionRules = {
      40: [0, 6, 4, 2, 1, 1, 0.5, 0.5, 0], // Generation percentages for rank 40
      42: [13, 7, 4, 2, 1, 0.5, 0.5, 0.2], // Rank 42 (1st is 13%)
      43: [5, 6, 4, 2, 1, 0.5, 0.5, 0], // Rank 43 (1st is 5%)
    };

    const plutoCounts = { 40: 0, 42: 0, 43: 0 };

    const calculateAndApplyCommission = async (sponsor, rank, generation, total) => {
      // **Skip Blocked Sponsors**
      if (sponsor.isBlocked) return;

      // Get commission percentage for the current generation
      const commissionPercentage = commissionRules[rank][generation] || 0;
      if (commissionPercentage > 0) {
        const commissionAmount = (commissionPercentage * total) / 100;
        sponsor.commissionAmountGenration = (sponsor.commissionAmountGenration || 0) + commissionAmount;

        // Record the commission
        await commissionModel.create({
          amount: commissionAmount,
          user: sponsor._id,
          sourceAsid: user.asid,
          saleAmount: total
        });

        // Update sales data
        newSale.commissionDistribution.push({
          user: sponsor._id,
          amount: commissionAmount,
          rank: sponsor.rank,
          generation,
        });

        sponsor.totalAllDownlineSales =
          (Number(sponsor.totalAllDownlineSales) || 0) +
          (Number(total) || 0);
        sponsor.totalAllDownlineSalesGST =
          (Number(sponsor.totalAllDownlineSalesGST) || 0) +
          (Number(newTotal) || 0);

        await sponsor.save();
      }
    };

    while (sponsor && sponsor.asid !== 0) {
      // **Skip Blocked Sponsors**
      if (sponsor.isBlocked) {
        sponsor = await userModel.findOne({ asid: sponsor.sponserAsid });
        continue; // Skip this sponsor and move to the next one
      }

      const topAsids = ["777777", "555555", "217773"];

      if (topAsids.includes(sponsor.asid)) {
        const topCommission = (10 * total) / 100;
        sponsor.commissionAmountGenration = (sponsor.commissionAmountGenration || 0) + topCommission;

        await commissionModel.create({
          amount: topCommission,
          user: sponsor._id,
          sourceAsid: user.asid,
          saleAmount: total,
        });

        newSale.commissionDistribution.push({
          user: sponsor._id,
          amount: topCommission,
          rank: sponsor.rank,
          generation: -1, // Use -1 or a special value to indicate it's a top-level direct commission
        });

        sponsor.totalAllDownlineSales =
          (Number(sponsor.totalAllDownlineSales) || 0) +
          (Number(total) || 0);
        sponsor.totalAllDownlineSalesGST =
          (Number(sponsor.totalAllDownlineSalesGST) || 0) +
          (Number(newTotal) || 0);

        await sponsor.save();

        // Continue to next sponsor after giving top commission
        sponsor = await userModel.findOne({ asid: sponsor.sponserAsid });
        continue;
      }

      // Continue normal rank/generation-based commission logic
      const currentSponsorRank = rankOrder[sponsor.rank];
      if (currentSponsorRank === 40) {
        const generation = plutoCounts[40];

        if (generation === 0) {
          // First user gets rank-based promotion commission
          const commissionAmount = ((currentSponsorRank - previousSponsorRank) * total) / 100;
          sponsor.commissionAmount = (sponsor.commissionAmount || 0) + commissionAmount;


          // Record the commission
          await commissionModel.create({
            amount: commissionAmount,
            user: sponsor._id,
            sourceAsid: user.asid,
            saleAmount: total
          });

          // Update sales data
          newSale.commissionDistribution.push({
            user: sponsor._id,
            amount: commissionAmount,
            rank: sponsor.rank,
            generation,
          });

          plutoCounts[40]++;
          sponsor.totalAllDownlineSales =
            (Number(sponsor.totalAllDownlineSales) || 0) +
            (Number(total) || 0);
          sponsor.totalAllDownlineSalesGST =
            (Number(sponsor.totalAllDownlineSalesGST) || 0) +
            (Number(newTotal) || 0);
          await sponsor.save();
          previousSponsorRank = currentSponsorRank;
        } else if (generation < 7) {
          // Handle generation-based commission for subsequent users
          await calculateAndApplyCommission(sponsor, currentSponsorRank, generation, total);
          plutoCounts[40]++;
          previousSponsorRank = currentSponsorRank;
        } else {
          const commissionAmount = 0;
          // No commission after the 7th generation
          newSale.commissionDistribution.push({
            user: sponsor._id,
            amount: commissionAmount,
            rank: sponsor.rank,
            generation,
          });
          previousSponsorRank = currentSponsorRank;
        }
      } else if (currentSponsorRank in plutoCounts && currentSponsorRank !== 40) {
        const generation = plutoCounts[currentSponsorRank];

        if (generation < 7) {
          // Handle commission for other ranks (42, 43)
          await calculateAndApplyCommission(sponsor, currentSponsorRank, generation, total);

          plutoCounts[currentSponsorRank]++;
          previousSponsorRank = currentSponsorRank;

        }
      } else if (currentSponsorRank > previousSponsorRank) {
        // Handle rank promotions surpassing previous rank
        const commissionAmount = ((currentSponsorRank - previousSponsorRank) * total) / 100;
        sponsor.commissionAmount = (sponsor.commissionAmount || 0) + commissionAmount;
        const generation = 0;
        await sponsor.save();

        // Record the commission
        await commissionModel.create({
          amount: commissionAmount,
          user: sponsor._id,
          sourceAsid: user.asid,
          saleAmount: total
        });

        newSale.commissionDistribution.push({
          user: sponsor._id,
          amount: commissionAmount,
          rank: sponsor.rank,
          generation,
        });
        previousSponsorRank = currentSponsorRank;
      } else {
        // Update sales data
        const commissionAmount = 0;
        const generation = 0;
        newSale.commissionDistribution.push({
          user: sponsor._id,
          amount: commissionAmount,
          rank: sponsor.rank,
          generation,
        });
      }

      sponsor.totalAllDownlineSales =
        (Number(sponsor.totalAllDownlineSales) || 0) +
        (Number(total) || 0);
      sponsor.totalAllDownlineSalesGST =
        (Number(sponsor.totalAllDownlineSalesGST) || 0) +
        (Number(newTotal) || 0);
      await sponsor.save();

      sponsor = await userModel.findOne({ asid: sponsor.sponserAsid });
    }

    // Save updated commission distribution
    await newSale.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message: "Transaction completed successfully",
      updatedWalletAmount: user.walletAmount,
      updatedSalesAmount: user.salesAmount,
      updatedSalesAmountGST: user.salesAmountGST,
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error("Server error:", error);
    return res.status(500).json({ error: "Server error" });
  }
};


// DownlineSalesCount

const calculateDownlineSalesAndGST = async (asid) => {
  const result = await userModel.aggregate([
    {
      $match: { asid }, // Start with the root user
    },
    {
      $graphLookup: {
        from: "users", // Collection name
        startWith: "$asid",
        connectFromField: "asid",
        connectToField: "sponserAsid",
        as: "downlines",
      },
    },
    {
      $project: {
        totalSales: {
          $sum: {
            $map: {
              input: "$downlines",
              as: "user",
              in: "$$user.salesAmount",
            },
          },
        },
        totalSalesGST: {
          $sum: {
            $map: {
              input: "$downlines",
              as: "user",
              in: "$$user.salesAmountGST",
            },
          },
        },
      },
    },
  ]);

  return result[0] || { totalSales: 0, totalSalesGST: 0 };
};

export const calculateAndUpdateDownlineSalesController = async (req, res) => {
  try {
    const personalUser = await userModel.findById(req.user._id);
    if (!personalUser) return res.status(404).json({ error: "User not found" });

    // Calculate the total downline sales and GST
    const { totalSales, totalSalesGST } = await calculateDownlineSalesAndGST(
      personalUser.asid
    );

    // Update the user's totals in the database
    personalUser.totalAllDownlineSales = totalSales;
    personalUser.totalAllDownlineSalesGST = totalSalesGST;
    await personalUser.save();

    res.status(200).json({
      message: "Downline sales and GST calculated successfully",
      totalSales,
      totalSalesGST,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Server error" });
  }
};

export const getAllDownlineDetailsController = async (req, res) => {
  try {
    const { asid } = req.query;

    // Get the actual user document
    const personalUser = await userModel.findOne({ asid: asid });
    if (!personalUser) return res.status(404).json({ error: "User not found" });

    // Calculate the total downline sales and GST
    const { totalSales, totalSalesGST } = await calculateDownlineSalesAndGST(asid);

    // Get direct downline users for additional details
    const downlineUsers = await userModel.find({
      sponserAsid: personalUser.asid,
    });

    // Update and save the user document
    personalUser.totalAllDownlineSales = totalSales;
    personalUser.totalAllDownlineSalesGST = totalSalesGST;
    await personalUser.save();

    res.status(200).json({
      message: "Downline details fetched successfully",
      totalSales,
      totalSalesGST,
      personalUser,
      downlineUsers,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Server error" });
  }
};


// HistorySales

const calculateDownlineSalesAndGSTHistory = async (asid) => {
  const result = await incomeHistoryModel.aggregate([
    {
      $match: { asid }, // Start with the root user's ASID
    },
    {
      $graphLookup: {
        from: "incomehistories", // Collection name
        startWith: "$asid",
        connectFromField: "asid",
        connectToField: "sponserAsid",
        as: "downlines", // Gather all downlines
      },
    },
    {
      $project: {
        downlines: 1, // Include the entire downlines array
        totalSales: {
          $sum: {
            $map: {
              input: "$downlines",
              as: "record",
              in: "$$record.salesAmount",
            },
          },
        },
        totalSalesGST: {
          $sum: {
            $map: {
              input: "$downlines",
              as: "record",
              in: "$$record.salesAmountGST",
            },
          },
        },
      },
    },
  ]);

  // If no result found, return default structure
  return result[0] || { downlines: [], totalSales: 0, totalSalesGST: 0 };
};

export const getAllDownlineDetailsHistoryController = async (req, res) => {
  try {
    const { asid } = req.body;
    if (!asid) return res.status(404).json({ error: "asid not found" });

    // Calculate the total downline sales and GST
    const data = await calculateDownlineSalesAndGSTHistory(
      asid
    );

    const length = data?.downlines?.length

    res.status(200).json({
      message: "Downlinehistory details fetched successfully",
      data,
      length
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Server error" });
  }
};

export const updateRankController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id);

    const ranksnumber = {
      "FC": 0,
      "Franchise": 20,
      "Bronze": 30,
      "Count": 40,
      "Marquis": 42,
      "Duke": 43,
    }


    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Get the user's immediate downline
    const downline = await userModel.find({ sponserAsid: user.asid });

    // Helper function to count "Bronze" users while skipping the downline of any "Bronze" or "Count" users
    const countBronzeInDownline = async (userId) => {
      const directDownline = await userModel.find({ sponserAsid: userId });
      let bronzeCount = 0;

      for (const downlineUser of directDownline) {
        if (downlineUser.rank === "Bronze") {
          bronzeCount++;
          // Skip this user's downline
          continue;
        }

        if (downlineUser.rank === "Count") {
          // Skip this user's downline without adding to bronzeCount
          continue;
        }

        // Recurse into the downline if the rank is neither "Bronze" nor "Count"
        bronzeCount += await countBronzeInDownline(downlineUser.asid);
      }

      return bronzeCount;
    };

    // Start with the user's current rank as the base
    let newRank = user.rank;

    // 1. Check if the user should be promoted to "Count" (new condition for "Franchise" rank)
    if (user.rank === "Franchise") {
      const bronzeDirectDownlineCount = downline.filter(
        (downlineUser) => downlineUser.rank === "Bronze"
      ).length;

      const franchiseDirectDownlineCount = downline.filter(
        (downlineUser) => downlineUser.rank === "Franchise"
      ).length;

      if (user.salesAmount >= 90000 && user.islicensesAdded || user.salesAmount >= 90000 || (bronzeDirectDownlineCount >= 2 && franchiseDirectDownlineCount >= 1)) {
        newRank = "Count";
      }
    }

    // 2. Check if the user should be promoted to "Count" (existing Bronze rank condition)
    if (user.rank === "Bronze" && newRank !== "Count") {
      const bronzeDownlineCount = await countBronzeInDownline(user.asid);
      if (user.salesAmount >= 90000 && user.islicensesAdded || user.salesAmount >= 100000 || bronzeDownlineCount >= 2) {
        newRank = "Count";
      }
    }

    // 3. Check if the user should be promoted to "Bronze"
    if (
      newRank !== "Count" && (user.rank === "Franchise")
    ) {
      const FranchiseUsers = downline.filter(
        (downlineUser) => ranksnumber[downlineUser.rank] >= ranksnumber["Franchise"]
      );
      // console.log(user.salesAmount, "Sale")
      // console.log(FranchiseUsers.length, "20 rank people")
      // console.log(user.islicensesAdded , "user.islicensesAdded ")
      if (user.salesAmount >= 30000 && user.islicensesAdded || FranchiseUsers.length >= 3 || user.salesAmount >= 30000) {
        newRank = "Bronze";
      }
    }

    // 4. Check if the user should be promoted to "Franchise"
    if (
      newRank !== "Count" &&
      newRank !== "Bronze" &&
      user.rank === "FC" &&
      user.salesAmount >= 10000
    ) {
      newRank = "Franchise";
    }

    // Update the user's rank if it has changed
    if (user.rank !== newRank) {
      user.rank = newRank;
      await user.save();

      console.log(`Rank updated to: ${newRank}`);
    } else {
      console.log("Rank remains the same:", user.rank);
    }

    console.log(user.rank)
    return res.status(200).json({ rank: user.rank });
  } catch (error) {
    console.error("Error updating rank:", error);
    return res.status(500).json({ message: "Error updating rank" });
  }
};

export const addCommissionSponserController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id);
    const { total } = req.body;

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const rankOrder = {
      FC: 0,
      Franchise: 20,
      Bronze: 30,
      Count: 40,
      Marquis: 42,
      Duke: 43,
    };

    let sponsor = await userModel.findOne({ asid: user.sponserAsid });
    let previousSponsorRank = rankOrder[user.rank];

    const commissionRules = {
      40: [0, 6, 4, 2, 1, 1, 0.5, 0.5, 0], // Generation percentages for rank 40
      42: [13, 7, 4, 2, 1, 0.5, 0.5, 0.2], // Rank 42 (1st is 13%)
      43: [5, 6, 4, 2, 1, 0.5, 0.5, 0], // Rank 43 (1st is 5%)
    };

    const plutoCounts = { 40: 0, 42: 0, 43: 0 };

    const calculateAndApplyCommission = async (sponsor, rank, generation, total) => {
      // Get commission percentage for the current generation
      const commissionPercentage = commissionRules[rank][generation] || 0;
      if (commissionPercentage > 0) {
        const commissionAmount = (commissionPercentage * total) / 100;
        sponsor.commissionAmount = (sponsor.commissionAmount || 0) + commissionAmount;
        await sponsor.save();

        // Record the commission
        await commissionModel.create({
          amount: commissionAmount,
          user: sponsor._id,
          sourceAsid: user.asid,
          saleAmount: total
        });
      }
    };

    while (sponsor && sponsor.asid !== 0) {
      const currentSponsorRank = rankOrder[sponsor.rank];
      if (currentSponsorRank === 40) {
        const generation = plutoCounts[40];

        if (generation === 0) {
          // First user gets rank-based promotion commission
          const commissionAmount = ((currentSponsorRank - previousSponsorRank) * total) / 100;
          sponsor.commissionAmount = (sponsor.commissionAmount || 0) + commissionAmount;
          await sponsor.save();

          // Record the commission
          await commissionModel.create({
            amount: commissionAmount,
            user: sponsor._id,
            sourceAsid: user.asid,
            saleAmount: total
          });

          plutoCounts[40]++;
          previousSponsorRank = currentSponsorRank;
        } else if (generation < 7) {
          // Handle generation-based commission for subsequent users
          await calculateAndApplyCommission(sponsor, currentSponsorRank, generation, total);
          plutoCounts[40]++;
          previousSponsorRank = currentSponsorRank;
        } else {
          // No commission after the 7th generation
          previousSponsorRank = currentSponsorRank;
          break;
        }
      } else if (currentSponsorRank in plutoCounts && currentSponsorRank !== 40) {
        const generation = plutoCounts[currentSponsorRank];

        if (generation < 7) {
          // Handle commission for other ranks (42, 43)
          await calculateAndApplyCommission(sponsor, currentSponsorRank, generation, total);
          plutoCounts[currentSponsorRank]++;
          previousSponsorRank = currentSponsorRank;
        }
      } else if (currentSponsorRank > previousSponsorRank) {
        // Handle rank promotions surpassing previous rank
        const commissionAmount = ((currentSponsorRank - previousSponsorRank) * total) / 100;
        sponsor.commissionAmount = (sponsor.commissionAmount || 0) + commissionAmount;
        await sponsor.save();

        // Record the commission
        await commissionModel.create({
          amount: commissionAmount,
          user: sponsor._id,
          sourceAsid: user.asid,
          saleAmount: total
        });

        previousSponsorRank = currentSponsorRank;
      }

      sponsor = await userModel.findOne({ asid: sponsor.sponserAsid });
    }

    return res.status(200).json({ message: "Commission distributed successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error distributing commission" });
  }
};

export const addLicenseController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user._id);

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const { rank, salesAmount } = user;

    let licensesToAdd = 0;

    // Determine licenses to add based on rank and salesAmount
    if (rank === "Franchise") {
      if (salesAmount > 30000 && salesAmount < 100000) {
        licensesToAdd = 3;
      } else if (salesAmount >= 100000) {
        licensesToAdd = 9;
      }
    } else if (rank === "Bronze" && salesAmount >= 100000) {
      licensesToAdd = 6;
    }

    // If licenses need to be added
    if (licensesToAdd > 0) {
      // Add licenses to the user's account
      user.licenses = (user.licenses || 0) + licensesToAdd;

      // Maintain history of license additions
      user.licenseHistory = user.licenseHistory || [];
      user.licenseHistory.push({
        addedAt: new Date(),
        licensesAdded: licensesToAdd,
        rank,
        salesAmount,
      });

      // Save the updated user
      await user.save();

      return res.status(200).json({
        success: true,
        message: `${licensesToAdd} licenses successfully added to the user`,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "No licenses added based on current rank and salesAmount",
      });
    }
  } catch (error) {
    console.error("Error adding license:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};


export const giveLicenseController = async (req, res) => {
  try {
    const { downlineUserId } = req.body;
    const user = await userModel.findById(req.user._id);

    // if (!user || user.licenses === 0) {
    //   return res
    //     .status(400)
    //     .json({ success: false, message: "No licenses available to give" });
    // }

    const downlineUser = await userModel.findById(downlineUserId);

    // if (!downlineUser
    //   || downlineUser.rank !== "FC"    //remove this comment later
    // )
    //   {
    //   return res.status(404).json({
    //     success: false,
    //     message: "Downline user not found or not eligible",
    //   });
    // }

    user.licenses -= 1;

    downlineUser.rank = "Franchise"; //remove
    downlineUser.islicensesAdded = true;

    await user.save();
    await downlineUser.save();
    return res.status(200).json({
      success: true,
      message:
        "License given successfully and downline user's rank updated to Franchise",
      licenses: user.licenses,
    });
  } catch (error) {
    console.error("Error giving license:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// Backend (Express Route Handler)
export const ForcedUpdateRank = async (req, res) => {
  try {
    const { rank } = req.body;
    const user = await userModel.findById(req.params.id);

    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (user.rank === rank) return res.status(400).json({ success: false, message: "Already Updated" });

    await userModel.findByIdAndUpdate(req.params.id, { rank }, { new: true });

    return res.json({ success: true, message: "Rank updated successfully" });
  } catch (error) {
    console.error("Error updating rank:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};


export const getCommissionController = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Log incoming query parameters for debugging
    console.log("Start Date:", startDate);
    console.log("End Date:", endDate);

    // Check if startDate and endDate are provided
    if (!startDate || !endDate) {
      console.error("Start date or end date is missing.");
      return res.status(400).json({ message: "Start date or end date is missing." });
    }

    // Parse the incoming startDate and endDate to ensure they are valid
    const start = new Date(startDate);
    const end = new Date(endDate);

    // If the dates are invalid, log and return an error
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      console.error("Invalid date format");
      return res.status(400).json({ message: "Invalid date format" });
    }

    // Set the end date to the end of the day (23:59:59.999)
    end.setHours(23, 59, 59, 999);

    console.log("Parsed Start Date (UTC):", start);
    console.log("Parsed End Date (UTC):", end);

    // Build the database query filter
    const filter = {
      createdAt: { $gte: start, $lte: end },
      user: req.user._id
    } // Filter by the current user's ID };
    console.log("Database Query Filter:", filter);

    // Fetch data from the database
    const commissions = await commissionModel.find(filter)
      .populate("user", "name asid profileImage rank")
      .sort({ createdAt: -1 });

    if (!commissions || commissions.length === 0) {
      console.log("No commissions found for the specified date range.");
      return res.status(200).json([]); // Return empty array if no data found
    }

    // Send the data as a response
    res.status(200).json(commissions);
  } catch (error) {
    // Detailed error logging
    console.error("Error fetching commission data:", error.message || error);
    res.status(500).json({ message: "Error fetching data", error: error.message || error });
  }
};



export const getAllCommissionController = async (req, res) => {
  try {
    const commissions = await commissionModel.find({}).sort({ createdAt: -1 });
    res.status(200).json(commissions);
  } catch (error) {
    console.error("Error fetching all commissions:", error);
    res.status(500).json({ message: "Error fetching commissions" });
  }
};
