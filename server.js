import express from 'express'
import authRoutes from './routes/authRoutes.js';
import brandRoutes from "./routes/brandsRoutes.js";
import otpRoutes from "./routes/otpRoutes.js";
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit'; // Add this line
import morgan from 'morgan'
import cors from 'cors'
import connectDB from './config/db.js';
import product from './controllers/product.js';
import categories from './controllers/categories.js';
import attributesRoute from './controllers/attributes.js';
import parentCategory from './controllers/parentCategory.js';
import incomeHistoryModel from './controllers/incomehistory.js';
import salesHistoryModel from './controllers/salehistory.js';
import adminUser from './controllers/admin.js';
import returnUser from './controllers/returns.js';
import challengeUser from './controllers/challengecontroller.js';



dotenv.config();
connectDB();




const app = express();

// **Rate Limiting Middleware**
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 500, // Increase for mobile users
  message: { status: 429, message: "Too many requests, slow down!" },
  keyGenerator: (req) => req.ip, // Ensures each device gets its own limit
});


app.set('trust proxy', true);

app.use(limiter); // Apply rate limiting to all routes

app.use(cors());  // This allows all origins (for testing)


app.use(express.json());
app.use(morgan("dev"));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));


app.get('/', (req, res) => {
  res.send("CORS enabled!");
})

// Example route
app.use("/api/v1/auth",limiter, authRoutes);
app.use("/api/v1/brand", brandRoutes);
app.use('/api/v1/product', product);
app.use('/api/v1/category', categories);
app.use('/api/v1/attribute', attributesRoute);
app.use('/api/v1/parentCategory', parentCategory);
app.use('/api/v1/incomhistory',limiter, incomeHistoryModel);
app.use('/api/v1/salehistory', salesHistoryModel);
app.use('/api/v1', adminUser);
app.use('/api/v1/user', otpRoutes);
app.use('/api/v1/returns', returnUser);
app.use('/api/v1/challenge', challengeUser);




const PORT =  8000;


app.listen(PORT, () => {
  console.log(
    `Server Running on mode on port ${PORT}`
  );
});
