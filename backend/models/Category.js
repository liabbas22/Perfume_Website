import mongoose from "mongoose";
import { createSlug } from "../utils/slug.js";

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  description: { type: String, default: "", trim: true, maxlength: 2000 },
  image: { type: String, default: "", trim: true },
  isActive: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

categorySchema.pre("validate", function () {
  if (!this.slug && this.name) this.slug = createSlug(this.name, "category");
});

export default mongoose.models.Category || mongoose.model("Category", categorySchema);
