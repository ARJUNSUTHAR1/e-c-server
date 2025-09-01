import brandModel from "../models/brandModel.js";
import slugify from "slugify";
export const createbrandController = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(401).send({ message: "Name is required" });
    }
    const existingbrand = await brandModel.findOne({ name });
    if (existingbrand) {
      return res.status(200).send({
        success: false,
        message: "Brand Already Exists",
      });
    }
    const brand = await new brandModel({
      name,
      slug: slugify(name),
    }).save();
    res.status(201).send({
      success: true,
      message: "New Brand Created",
      brand,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      errro,
      message: "Error in Brand",
    });
  }
};

//update brand
export const updatebrandController = async (req, res) => {
  try {
    const { name } = req.body;
    const { id } = req.params;
    const brand = await brandModel.findByIdAndUpdate(
      id,
      { name, slug: slugify(name) },
      { new: true }
    );
    res.status(200).send({
      success: true,
      messsage: "Brand Updated Successfully",
      brand,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      error,
      message: "Error while updating Brand",
    });
  }
};

// get all brand
export const brandControlller = async (req, res) => {
  try {
    const brand = await brandModel.find({});
    res.status(200).send({
      success: true,
      message: "All Brand List",
      brand,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      error,
      message: "Error while getting all Brands",
    });
  }
};

// single brand
export const singlebrandController = async (req, res) => {
  try {
    const brand = await brandModel.findOne({ slug: req.params.slug });
    res.status(200).send({
      success: true,
      message: "Get Single Brand Successfully",
      brand,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      error,
      message: "Error While getting Single Brand",
    });
  }
};

//delete brand
export const deletebrandController = async (req, res) => {
  try {
    const { id } = req.params;
    await brandModel.findByIdAndDelete(id);
    res.status(200).send({
      success: true,
      message: "Brand Deleted Successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: "error while deleting Brand",
      error,
    });
  }
};
