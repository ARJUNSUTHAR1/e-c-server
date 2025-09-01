import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import AdminModel from "../models/adminModel.js";
import express from "express";
import adminMiddleware from "../middlewares/adminMiddleware.js";
import userModel from "../models/userModel.js";
import IncomeHistory from "../models/incomeHistoryModel.js";
import commissionModel from "../models/commissionModel.js";
import mongoose from "mongoose";
import orderModel from "../models/orderModel.js";
import moment from "moment"; // Import moment.js for date manipulation
import incomeHistoryModel from "../models/incomeHistoryModel.js";
import incomeHistorySchema from "../models/incomeHistoryModel.js";

const router = express.Router();

router.post('/admin-register', async (req, res) => {
    try {
        const { username, email } = req.body;
        const existuser = await AdminModel.findOne({ username });
        const existemail = await AdminModel.findOne({ email });
        if (existuser || existemail) {
            throw new Error("user is already exist")
        }
        const salt = await bcrypt.genSalt(10);
        const hashedpassword = await bcrypt.hash(req.body.password, salt);
        req.body.password = hashedpassword;

        const newUser = new AdminModel(req.body);
        await newUser.save();

        res.send({
            success: true,
            message: "Admin registered sucessfully"
        })

    } catch (error) {
        res.send({
            success: false,
            message: error.message,
        }
        )
    }
})

// router.get("/update-activenes", async (req, res) => {
//     try {
//         const result = await userModel.updateMany(
//             { activenes: { $exists: false } },
//             { $set: { activenes: false } }
//         );
//         res.json({ updated: result.modifiedCount });
//     } catch (err) {
//         res.status(500).json({ error: "Failed to update users" });
//     }
// });


router.put("/update-activenes-user", async (req, res) => {
    try {
        const { userId, activenes } = req.body;

        if (!userId || typeof activenes !== "boolean") {
            return res.status(400).json({ error: "Invalid data" });
        }

        const user = await userModel.findByIdAndUpdate(
            userId,
            { activenes },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ message: "Activenes updated", user });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});


// PUT API to update sponserAsid in a specific document by asid
router.put("/set-sponser", async (req, res) => {
    try {
        const { asid, sponserAsid } = req.body;
        // Validate input
        if (!asid || !sponserAsid) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        // Find the document by asid
        const incomeHistory = await IncomeHistory.findOne({ asid });

        if (!incomeHistory) {
            return res.status(404).json({ error: "Income history not found" });
        }

        // Update sponserAsid in the found document
        incomeHistory.sponserAsid = sponserAsid;

        // Save the updated document
        const updatedIncomeHistory = await incomeHistory.save();

        res.status(200).json({
            message: "SponserAsid updated successfully",
            data: updatedIncomeHistory,
        });
    } catch (error) {
        console.error("Error updating sponserAsid:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

router.post('/admin-login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await AdminModel.findOne({ email });

        if (user) {
            const validPassword = await bcrypt.compare(password, user.password)
            if (!validPassword) {
                throw new Error("invalid Email or password");
            }
        }
        else {
            throw new Error("user not found");
        }
        const token = jwt.sign({ userId: user._id, email: user.email }, `${process.env.SECRET}`, { expiresIn: "2h" });

        res.status(200).json({
            success: true,
            message: "login sucessfully",
            user,
            token
        })

    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        })
    }
})

router.get('/get-current-user', adminMiddleware, async (req, res) => {
    try {
        const user = await AdminModel.findById(req.body.userId);
        res.send({
            success: true,
            message: "User Fetched Successfully",
            data: user,
        })
    } catch (error) {
        res.send({
            success: false,
            message: error.message,
        })
    }
})
router.get('/direct-members/:companyAsid', async (req, res) => {
    try {
        const { companyAsid } = req.params;

        const downline = await userModel.find({ sponserAsid: companyAsid });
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
})

// GET /api/v1/team-directs/:asid
router.get('/team-directs/:asid', async (req, res) => {
    try {
        const { asid } = req.params;
        const directMembers = await userModel.find({ sponserAsid: asid });

        const cleaned = directMembers.map(member => ({
            name: member.name,
            asid: member.asid,
            sponserAsid: member.sponserAsid,
            rank: member.rank,
            salesAmount: member.salesAmount || 0,
            totalAllDownlineSales: member.totalAllDownlineSales, // init 0
            totalAllDownlineSalesGST: member.totalAllDownlineSales, // init 0
            downline: [], // initially empty
        }));

        res.status(200).json({ success: true, data: cleaned });
    } catch (err) {
        res.status(500).json({ success: false, message: "Server error" });
    }
});


router.get('/all-agreement-users', async (req, res) => {
    try {
        const users = await userModel.find({
            isagreementaccept: false,
            agreementimg: { $ne: "" }
        }).sort({ updatedAt: -1 });

        res.send({
            success: true,
            message: "Users Fetched Successfully",
            data: users,
        });
    } catch (error) {
        res.send({
            success: false,
            message: error.message,
        });
    }
});

router.get("/commission/:id", async (req, res) => {
    try {
        const userId = req.params.id;
        const { start, end } = req.query;

        if (!start || !end) {
            return res.status(400).json({
                success: false,
                message: "Start and end dates are required",
            });
        }

        const commissions = await commissionModel.find({
            user: userId,
            createdAt: {
                $gte: new Date(start),
                $lte: new Date(end),
            },
        }).sort({ createdAt: -1 });

        // Calculate total sum of commission amounts
        const totalSumOfCommission = commissions.reduce((sum, c) => sum + (c.amount || 0), 0);
        const totalSumOfBusiness = commissions.reduce((sum, c) => sum + (c.saleAmount || 0), 0);

        res.json({
            success: true,
            message: "Commission data fetched successfully",
            salesHistory: commissions,
            totalSumOfCommission,
            totalSumOfBusiness
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
});


router.put('/accept-agreement', async (req, res) => {
    try {
        const { userId } = req.body; // Get userId from the request body

        // Update the isagreementaccept field to true
        const user = await userModel.findByIdAndUpdate(
            userId,
            { isagreementaccept: true },
            { new: true } // Return the updated document
        );

        if (!user) {
            return res.status(404).send({
                success: false,
                message: "User not found",
            });
        }

        res.status(200).send({
            success: true,
            message: "User agreement accepted successfully",
            user,
        });
    } catch (error) {
        console.error(error);
        res.status(500).send({
            success: false,
            message: "Error while updating agreement status",
            error,
        });
    }
});
router.put('/reject-agreement', async (req, res) => {
    try {
        const { userId } = req.body; // Get userId from the request body

        // Update the isagreementaccept field to true
        const user = await userModel.findByIdAndUpdate(
            userId,
            {
                isagreementaccept: false,
                agreementimg: '',
                agreementimg2: '',
            },
            { new: true } // Return the updated document
        );

        if (!user) {
            return res.status(404).send({
                success: false,
                message: "User not found",
            });
        }

        res.status(200).send({
            success: true,
            message: "User agreement reject successfully",
            user,
        });
    } catch (error) {
        console.error(error);
        res.status(500).send({
            success: false,
            message: "Error while updating agreement status",
            error,
        });
    }
});


router.get('/get-user-by-id/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const user = await userModel.findById(userId);
        res.send({
            success: true,
            message: "User Fetched Successfully",
            data: user,
        })
    } catch (error) {
        res.send({
            success: false,
            message: error.message,
        })
    }
})
router.post('/genrateIncome', async (req, res) => {
    const session = await userModel.startSession(); // Start a transaction session
    session.startTransaction();

    try {
        // Fetch only users with totalAllDownlineSales > 0
        const users = await userModel.find({
            $or: [
                { totalAllDownlineSales: { $gt: 0 } },
                { salesAmount: { $gt: 0 } }
            ]
        }).session(session);

        if (users.length === 0) {
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({ success: true, message: "No users qualified for income generation." });
        }

        // Prepare bulk operations for users
        const userBulkOperations = [];
        const incomeHistoryRecords = users.map((user) => {
            userBulkOperations.push({
                updateOne: {
                    filter: { _id: user._id },
                    update: {
                        $set: {
                            monthIncome: user.commissionAmount + user.commissionAmountGenration || 0,
                            commissionAmount: 0,
                            commissionAmountGenration: 0,
                            salesAmount: 0,
                            salesAmountGST: 0,
                            totalAllDownlineSales: 0,
                            totalAllDownlineSalesGST: 0,
                        },
                    },
                },
            });

            // Return the income history record
            return {
                userId: user._id,
                asid: user.asid,
                sponserAsid: user.sponserAsid,
                income: user.commissionAmount || 0,
                incomegenration: user.commissionAmountGenration || 0,
                salesAmount: user.salesAmount || 0,
                salesAmountGST: user.salesAmountGST || 0,
                totalAllDownlineSales: user.totalAllDownlineSales || 0,
                totalAllDownlineSalesGST: user.totalAllDownlineSalesGST || 0,
                commissionAmount: user.commissionAmount || 0,
                dateGenerated: new Date(), // Add timestamp for reference
            };
        });

        // Execute bulk operations for user updates
        if (userBulkOperations.length > 0) {
            await userModel.bulkWrite(userBulkOperations, { session });
        }

        // Insert income history records in bulk
        if (incomeHistoryRecords.length > 0) {
            await IncomeHistory.insertMany(incomeHistoryRecords, { session });
        }

        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        res.status(200).json({
            success: true,
            message: "Income history generated successfully for all users.",
        });
    } catch (error) {
        // Rollback the transaction
        await session.abortTransaction();
        session.endSession();

        console.error("Error generating income history:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});
router.get('/zerobusiness', async (req, res) => {
    const session = await userModel.startSession(); // Start a transaction session
    session.startTransaction();

    try {
        // Fetch only users with totalAllDownlineSales > 0
        const users = await userModel.find({ totalAllDownlineSales: { $gt: 0 } }).session(session);

        if (users.length === 0) {
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({ success: true, message: "No users qualified for update." });
        }

        // Prepare bulk operations for users
        const userBulkOperations = users.map(user => ({
            updateOne: {
                filter: { _id: user._id },
                update: {
                    $set: {
                        totalAllDownlineSales: 0,
                        totalAllDownlineSalesGST: 0,
                        salesAmount: 0,
                        salesAmountGST: 0,
                    },
                },
            },
        }));

        // Execute bulk operations for user updates
        await userModel.bulkWrite(userBulkOperations, { session });

        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        res.status(200).json({
            success: true,
            message: "Total downline sales reset successfully for all users with sales.",
        });
    } catch (error) {
        // Rollback the transaction
        await session.abortTransaction();
        session.endSession();

        console.error("Error resetting total downline sales:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});
router.get('/zerosalesamount', async (req, res) => {
    const session = await userModel.startSession(); // Start a transaction session
    session.startTransaction();

    try {
        // Fetch only users with salesAmount > 0
        const users = await userModel.find({ salesAmount: { $gt: 0 } }).session(session);

        if (users.length === 0) {
            await session.commitTransaction();
            session.endSession();
            return res.status(200).json({ success: true, message: "No users have salesAmount greater than 0." });
        }

        // Prepare bulk operations to reset salesAmount and salesAmountGST
        const userBulkOperations = users.map(user => ({
            updateOne: {
                filter: { _id: user._id },
                update: {
                    $set: {
                        salesAmount: 0,
                        salesAmountGST: 0,
                    },
                },
            },
        }));

        // Execute bulk operations
        await userModel.bulkWrite(userBulkOperations, { session });

        // Commit the transaction
        await session.commitTransaction();
        session.endSession();

        res.status(200).json({
            success: true,
            message: "salesAmount and salesAmountGST reset successfully for all applicable users.",
        });
    } catch (error) {
        // Rollback the transaction
        await session.abortTransaction();
        session.endSession();

        console.error("Error resetting sales amounts:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});


router.get('/zero-sales-of-users', async (req, res) => {
    try {
        const { start, end } = req.query;

        if (!start || !end) {
            return res.status(400).json({
                success: false,
                message: "Please provide both start and end date in query parameters.",
            });
        }

        const startDate = new Date(start);
        const endDate = new Date(end);
        endDate.setHours(23, 59, 59, 999);

        // Get all orders in date range
        const orders = await orderModel.find({
            createdAt: { $gte: startDate, $lte: endDate },
        });



        // Extract unique buyer IDs from those orders
        const buyerIds = [...new Set(orders.map(order => order.asid.toString()))];

        console.log(orders.length);
        console.log(buyerIds.length);
        // // Update each buyer's salesAmount and salesAmountgst to 0
        // await userModel.updateMany(
        //     { asid: { $in: buyerIds } },
        //     { $set: { salesAmount: 0, salesAmountGST: 0 } }
        // );

        res.json({
            success: true,
            message: "Sales amounts reset successfully for buyers with sales in the given period.",
            updatedUsers: buyerIds.length
        });
    } catch (error) {
        // Rollback the transaction
        await session.abortTransaction();
        session.endSession();

        console.error("Error resetting total downline sales:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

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


router.get('/set-salesfor-user', async (req, res) => {
    try {
        const { asid } = req.query;

        const personalUser = await userModel.findOne({ asid }); // Use findOne to get a single user
        if (!personalUser) return res.status(404).json({ error: "User not found" });

        console.log(asid);
        // Calculate the total downline sales and GST
        const { totalSales, totalSalesGST } = await calculateDownlineSalesAndGST(asid);

        // Save the values to the user and update in DB
        personalUser.totalAllDownlineSales = totalSales;
        personalUser.totalAllDownlineSalesGST = totalSalesGST;
        await personalUser.save(); // Don't forget to save

        res.status(200).json({
            message: "Downline details fetched successfully",
            totalSales,
            totalSalesGST,
            personalUser,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

router.put('/incomehistory-update', async (req, res) => {
    try {
        // 1. Update all `incomeHistory.isincomerecived` fields where they are false
        const incomeHistoryUpdateResult = await incomeHistorySchema.updateMany(
            { isincomerecived: false }, // Filter for objects with isincomerecived = false
            { $set: { isincomerecived: true } } // Update to set isincomerecived = true
        );

        // 2. Set `monthIncome` to 0 only for users with `monthIncome > 0`
        const userUpdateResult = await userModel.updateMany(
            { monthIncome: { $gt: 0 } }, // Filter for users with monthIncome > 0
            { $set: { monthIncome: 0 } } // Update to set monthIncome = 0
        );

        res.status(200).json({
            success: true,
            message: 'All updates completed successfully',
            incomeHistoryUpdated: incomeHistoryUpdateResult.modifiedCount, // Number of updated incomeHistory records
            usersUpdated: userUpdateResult.modifiedCount, // Number of updated user records
        });
    } catch (error) {
        // Handle server errors
        res.status(500).json({
            success: false,
            message: 'Server error while updating data',
            error: error.message,
        });
    }
});


const getTeamTree = async () => {
    // Fetch only required fields from MongoDB
    const allUsers = await userModel.find({}, { asid: 1, sponserAsid: 1, rank: 1 }).lean();

    // Create a lookup table for quick access
    const userMap = new Map();
    allUsers.forEach(user => userMap.set(user.asid, { ...user, downline: [] }));

    // Build the hierarchical tree in one pass
    allUsers.forEach(user => {
        if (userMap.has(user.sponserAsid)) {
            userMap.get(user.sponserAsid).downline.push(userMap.get(user.asid));
        }
    });

    return userMap; // Return entire tree map for fast access
};

// **Find downline using BFS instead of recursive DFS (faster)**
const getFullDownline = (userMap, asid) => {
    let downline = [];
    const queue = [...(userMap.get(asid)?.downline || [])];

    while (queue.length > 0) {
        const member = queue.shift();
        downline.push(member);
        queue.push(...member.downline);
    }

    return downline;
};

router.get("/handlegpg", async (req, res) => {
    try {
        // Fetch all users only once and create the tree structure
        const userMap = await getTeamTree();

        // Fetch only "Marquis" and "Count" users directly from MongoDB
        const [marquisUsers, countUsers] = await Promise.all([
            userModel.find({ rank: "Marquis" }).lean(),
            userModel.find({ rank: "Count" }).lean()
        ]);

        // Find valid "Count" users who have a "Count" in their downline
        const validCounts = countUsers.filter(countUser => {
            const downline = getFullDownline(userMap, countUser.asid);
            return downline.some(member => member.rank === "Count");
        });

        // Combine the final GPG users list
        const gpgUsers = [...marquisUsers, ...validCounts];

        // **Step 2: Get Last Month's Date Range**
        const lastMonthStart = moment().subtract(1, "months").startOf("month").toDate();
        const lastMonthEnd = moment().subtract(1, "months").endOf("month").toDate();

        // **Step 3: Check Orders and Update Income History**
        const asidList = gpgUsers.map(user => user.asid); // Extract ASIDs

        // Fetch orders from last month for all GPG users at once (Batch Query for Optimization)
        const orders = await orderModel.find({
            asid: { $in: asidList },
            createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd }
        }).lean();

        // **Step 4: Filter Out Users Who Didn't Place an Order**

        const lastMonthEndDayStart = moment().subtract(1, "months").endOf("month").startOf("day").toDate();
        const lastMonthEndDayEnd = moment().subtract(1, "months").endOf("month").endOf("day").toDate();

        const usersWithOrders = new Set(orders.map(order => order.asid)); // Fast lookup using Set

        const usersWithoutOrders = gpgUsers.filter(user => !usersWithOrders.has(user.asid));

        // **Step 5: Bulk Update `nogpg` in `incomeHistoryModel`**
        if (usersWithoutOrders.length > 0) {
            // const incomeHistories = await incomeHistoryModel.find({
            //     asid: { $in: usersWithoutOrders.map(user => user.asid) },
            //     createdAt: { $gte: lastMonthEndDayStart, $lte: lastMonthEndDayEnd } // Covers the entire day
            // },
            //     // { $set: { nogpg: true } }
            // );
            await incomeHistoryModel.updateMany(
                {
                    asid: { $in: usersWithoutOrders.map(user => user.asid) },
                    createdAt: { $gte: lastMonthEndDayStart, $lte: lastMonthEndDayEnd } // Covers the entire day
                },
                { $set: { nogpg: true } }
            );
        }

        return res.status(200).json({
            success: true,
            message: "GPG filter applied successfully",
            usersWithOrders: [...usersWithOrders], // Convert Set to Array
            usersWithoutOrders,
            gpgUsers
        });

    } catch (error) {
        console.error("Error filtering GPG users:", error);
        return res.status(500).json({
            success: false,
            message: "Error processing GPG users",
        });
    }
});

async function transferCommissionUp(user, lastcommission, rank40Users) {
    let sponsorAsid = user.sponserAsid;
    let commissionAmount = lastcommission;

    while (sponsorAsid) {
        let sponsor = rank40Users.find(u => u.asid === sponsorAsid);

        if (!sponsor) break; // No sponsor found, stop

        if (!sponsor.nogpg) {
            // // Transfer commission up
            // await userModel.updateOne(
            //     { _id: sponsor._id },
            //     { $inc: { commissionAmount: commissionAmount } }
            // );
            sponsor.netpayble = commissionAmount + sponsor.netpayble;
            break; // Stop after transferring
        }

        sponsorAsid = sponsor.sponserAsid;
    }
}

router.get("/handlegpg-commission", async (req, res) => {
    try {
        // Fetch all users only once and create the tree structure
        const userMap = await getTeamTree();

        // Fetch only "Marquis" and "Count" users directly from MongoDB
        const [marquisUsers, countUsers] = await Promise.all([
            userModel.find({ rank: "Marquis" }).lean(),
            userModel.find({ rank: "Count" }).lean()
        ]);

        // Find valid "Count" users who have a "Count" in their downline
        const validCounts = countUsers.filter(countUser => {
            const downline = getFullDownline(userMap, countUser.asid);
            return downline.some(member => member.rank === "Count");
        });

        // Combine the final GPG users list
        const gpgUsers = [...marquisUsers, ...validCounts];

        // **Step 2: Get Last Month's Date Range**
        const lastMonthStart = moment().subtract(1, "months").startOf("month").toDate();
        const lastMonthEnd = moment().subtract(1, "months").endOf("month").toDate();

        // **Step 3: Check Orders and Update Income History**
        const asidList = gpgUsers.map(user => user.asid); // Extract ASIDs

        // Fetch orders from last month for all GPG users at once (Batch Query for Optimization)
        const orders = await orderModel.find({
            asid: { $in: asidList },
            createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd }
        }).lean();

        // **Step 4: Filter Out Users Who Didn't Place an Order**

        const lastMonthEndDayStart = moment().subtract(1, "months").endOf("month").startOf("day").toDate();
        const lastMonthEndDayEnd = moment().subtract(1, "months").endOf("month").endOf("day").toDate();

        const usersWithOrders = new Set(orders.map(order => order.asid)); // Fast lookup using Set

        const usersWithoutOrders = gpgUsers.filter(user => !usersWithOrders.has(user.asid));


        const lastDayOfPreviousMonth = new Date();
        lastDayOfPreviousMonth.setDate(0); // Get last day of the previous month

        const formattedDate = `${lastDayOfPreviousMonth.getFullYear()}-${String(lastDayOfPreviousMonth.getMonth() + 1).padStart(2, '0')}-${String(lastDayOfPreviousMonth.getDate()).padStart(2, '0')}`;

        const targetDate = new Date(formattedDate); // Convert formattedDate to Date object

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
            })
            .populate("userId", "name asid rank")
            .sort({ income: -1 }); // Sort by income in descending order


        // // Extract ASIDs of users without orders
        const usersWithoutOrdersASIDs = new Set(usersWithoutOrders.map(user => user.asid));

        // Filter income history entries where userId.asid matches one in usersWithoutOrders
        const withoutOrderUsersIncomeHistories = AllincomeHistory.filter(income => {
            return income.userId && usersWithoutOrdersASIDs.has(income.userId.asid);
        });


        // Step 3: Process each non-GPG user
        for (let nonGpgUser of withoutOrderUsersIncomeHistories) {
            let sponsorAsid = nonGpgUser.sponserAsid;
            let commissionAmount = nonGpgUser.incomegenration;

            while (sponsorAsid) {
                // Find the sponsor in the rank 40 list
                let sponsor = AllincomeHistory.find(user => user.asid === sponsorAsid);

                if (!sponsor) break; // No sponsor found, stop the loop

                if (!sponsor.nogpg) {
                    // Sponsor has done GPG, transfer commission
                    // await userModel.updateOne(
                    //     { _id: sponsor._id },
                    //     { $inc: { commissionAmount: commissionAmount } }
                    // );
                    let lastcommission = sponsor.incomegenration
                    sponsor.netpayble = commissionAmount + sponsor.netpayble;

                    // nonGpgUser.commissionAmount = 0
                    // Now transfer the sponsor's commission up if applicable
                    transferCommissionUp(sponsor, lastcommission, AllincomeHistory);
                    break; // Stop after finding the first eligible sponsor
                }

                // Move up the tree if the sponsor has also not done GPG
                sponsorAsid = sponsor.sponserAsid;
            }

            // // Zero out the commission for non-GPG users
            // await userModel.updateOne(
            //     { _id: nonGpgUser._id },
            //     { $set: { commissionAmount: 0 } }
            // );
            nonGpgUser.incomegenration = 0
        }



        return res.status(200).json({
            success: true,
            message: "GPG filter applied successfully",
            AllincomeHistory,
            // AllincomeHistory,
            // filteredIncomeHistory
        });

    } catch (error) {
        console.error("Error filtering GPG users:", error);
        return res.status(500).json({
            success: false,
            message: "Error processing GPG users",
        });
    }
});
router.get("/add-new", async (req, res) => {
    try {

        // const result = await userModel.updateMany(
        //     { commissionAmountPersonal: { $exists: false } }, // Only users without this field
        //     { $set: { commissionAmountPersonal: 0 } } // Set it to 0
        // );

        // console.log(`✅ Updated ${result.modifiedCount} users`);
        const usersToUpdate = await userModel.find({ commissionAmountPersonal: { $exists: true } });

        for (const user of usersToUpdate) {
            user.commissionAmountGenration = user.commissionAmountPersonal;
            user.commissionAmountPersonal = undefined;
            await user.save();
        }

        console.log(`✅ Renamed field for ${usersToUpdate.length} users`);


        return res.status(200).json({
            success: true,
            message: "successfully",
        });
    } catch (error) {
        console.error("Error filtering GPG users:", error);
        return res.status(500).json({
            success: false,
            message: "Error processing GPG users",
        });
    }
});




router.put('/updateuser/:id', async (req, res) => {
    const { id } = req.params;
    const updatePayload = req.body;
    try {
        const updatedUser = await userModel.findByIdAndUpdate(id, updatePayload, { new: true });

        if (!updatedUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.status(200).json({ success: true, message: 'User updated successfully', data: updatedUser });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
}
);

router.delete('/deleteuser/:id', async (req, res) => {
    const userId = req.params.id;
    try {
        // Assuming you have a User model or similar database logic
        const deletedUser = await userModel.findByIdAndDelete(userId);
        if (!deletedUser) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


router.put('/changepassword/:id', async (req, res) => {
    const { id } = req.params;
    const { newPassword } = req.body;

    try {
        const user = await userModel.findById(id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        // Hash the new password and save it
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();

        res.status(200).json({ success: true, message: 'Password changed successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});
router.put('/incomehistorystatus/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        console.log(id);
        console.log(status);
        const history = await incomeHistorySchema.findByIdAndUpdate(
            id,
            { isincomerecived: status },
            { new: true }
        );
        console.log(history);
        res.json(history);
    } catch (error) {
        console.log(error);
        res.status(500).send({
            success: false,
            message: "Error While Updating history",
            error,
        });
    }
});
router.post('/addlicense/:id', async (req, res) => {
    const { id } = req.params;
    const { License } = req.body;

    try {
        const user = await userModel.findById(id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        // Assuming user.licenses and License might be strings, parse them to numbers
        const currentLicenses = Number(user.licenses || 0); // Default to 0 if undefined or null
        const newLicenseValue = Number(License || 0);       // Default to 0 if undefined or null

        // Calculate the sum
        const updatedLicenses = currentLicenses + newLicenseValue;

        // Update the user.licenses field
        user.licenses = updatedLicenses;

        // Save the updated user document
        await user.save();

        res.status(200).json({ success: true, message: 'License Added successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});



export default router;
