import express from "express";
import { isAdmin, requireSignIn } from "./../middlewares/authMiddleware.js";
import {
  brandControlller,
  createbrandController,
  deletebrandController,
  singlebrandController,
  updatebrandController,
} from "./../controllers/brandController.js";

const router = express.Router();

//routes
// create brand
router.post(
  "/create-brand",
  requireSignIn,
  isAdmin,
  createbrandController
);

//update brand
router.put(
  "/update-brand/:id",
  requireSignIn,
  isAdmin,
  updatebrandController
);

//getAll brand
router.get("/get-brand", brandControlller);

//single brand
router.get("/single-brand/:slug", singlebrandController);

//delete brand
router.delete(
  "/delete-brand/:id",
  requireSignIn,
  isAdmin,
  deletebrandController
);

export default router;
