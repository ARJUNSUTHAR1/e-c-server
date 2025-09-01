import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phoneNumber: {
      type: String,
      unique: true
    },
    otp: {
      type: String,
    },
    otpExpiresAt: {
      type: Date,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    signatureData: {
      type: String
    },
    sponserAsid: {
      type: String,
      required: true,
    },
    asid: {
      type: String,
      required: true,
      unique: true,
    },
    role: {
      type: Number,
      default: 0,
    },
    isFirstTime: {
      type: Boolean,
      default: true,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    walletAmount: {
      type: Number,
      default: 0,
    },
    salesAmount: {
      type: Number,
      default: 0,
    },
    totalAllDownlineSales: {
      type: Number,
      default: 0,
    },
    salesAmountGST: {
      type: Number,
      default: 0,
    },
    totalAllDownlineSalesGST: {
      type: Number,
      default: 0,
    },
    verified: { type: Boolean, default: false },
    profileCompletion: {
      type: Number,
      default: 10,
    },
    rank: {
      type: String,
      enum: ['FC', 'Franchise', 'Bronze', 'Count', 'Marquis', 'Duke'],
      default: 'FC',
    },
    commissionAmount: {
      type: Number,
      default: 0,
    },
    commissionAmountGenration: {
      type: Number,
      default: 0,
    },
    monthIncome: {
      type: Number,
      default: 0,
    },
    licenses: {
      type: Number,
      default: 0,
    },
    licenseHistory: [
      {
        addedAt: { type: Date, required: true }, // When the licenses were added
        licensesAdded: { type: Number, required: true }, // Number of licenses added
        rank: { type: String, required: true }, // User rank at the time of addition
        salesAmount: { type: Number, required: true }, // Sales amount at the time of addition
      },
    ],
    islicensesAdded: {
      type: Boolean,
      default: false,
    },
    isagreementaccept: {
      type: Boolean,
      default: false,
    },
    agreementimg: {
      type: String,
      default: '',
    },
    agreementimg2: {
      type: String,
      default: '',
    },
    activenes: {
      type: Boolean,
      default: false,
    },
    profileImage: {
      type: String,
    },
    shippedAddress: {
      type: String,
    },
    kycDetails: [
      {
        adharName: {
          type: String,
          default: "",
        },
        adharNumber: {
          type: String,
          default: "",
        },
        adharImage: {
          type: String,
        },
        adharImageback: {
          type: String,
        }
      },
    ],
    panDetails: [
      {
        panCardName: {
          type: String,
          default: "",
        },
        panCardNumber: {
          type: String,
          default: "",
        },
        panImage: {
          type: String,
        }
      },
    ],
    bankDetails: [
      {
        accountHolder: {
          type: String,
          default: "",
        },
        bank: {
          type: String,
          default: "",
        },
        ifscCode: {
          type: String,
          default: "",
        },
        branch: {
          type: String,
          default: "",
        },
        accountNumber: {
          type: String, // Change to String
          default: "",  // Default empty string instead of 0
        },
      },
    ],
    bankDocument: [
      {
        bankImage: {
          type: String,
          default: "",
        }
      }
    ],
    addressDetails: [
      {
        streetLine1: {
          type: String,
          default: "",
        },
        streetLine2: {
          type: String,
          default: "",
        },
        pinCode: {
          type: Number,
          default: 0,
        },
        city: {
          type: String,
          default: "",
        },
        district: {
          type: String,
          default: "",
        },
        state: {
          type: String,
          default: "",
        },
      },
    ],
    contactDetails: [
      {
        phone: {
          type: String,
          default: "",
        },
        phone2: {
          type: String,
          default: "",
        },
        fatherName: {
          type: String,
          default: "",
        },
        motherName: {
          type: String,
          default: "",
        },
        DOB: {
          type: String,
          default: "",
        },
      },
    ],
    nominee: [
      {
        firstName: {
          type: String,
          default: "",
        },
        lastName: {
          type: String,
          default: "",
        },
        middleName: {
          type: String,
          default: "",
        },
        relation: {
          type: String,
          default: "",
        },
        DOB: {
          type: String,
          default: "",
        },
      },
    ],
  },
  { timestamps: true }
);


// Add indexes
userSchema.index({ asid: 1 }); // Index on 'asid' field
userSchema.index({ email: 1 }); // Index on 'email' field
userSchema.index({ sponserAsid: 1 }); // Index on 'sponserAsid' field

export default mongoose.model("Users", userSchema);
