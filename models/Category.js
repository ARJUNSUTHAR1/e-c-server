import mongoose from "mongoose";

const { model, models, Schema } = mongoose;

const CategorySchema = new Schema({

  name: {
    type: String,
    required: true,
  },
  slug: {
    type: String,
    lowercase: true,
  },
  description: {
    type: String,
    required: true,
  },
  parentCategory: {
    type: Schema.Types.ObjectId,
    ref: "TotalCategory",
    default: null,
  },
  isVisible: {
    type: Boolean,
    default: true,
  }
}, {
  timestamps: true,
});

const Category = models?.Category || model('TotalCategory', CategorySchema);
export default Category;