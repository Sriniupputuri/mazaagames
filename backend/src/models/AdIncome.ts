import mongoose, { Document, Schema } from "mongoose";

/* What the ads on all game pages together earned on one day, as AdSense reports it. In millionths of a US dollar. */
export interface IAdIncome extends Document {
  day: string; // "2026-12-23"
  micros: number;
  unsplitMicros: number; // no ads were counted that day, so no game got it
}

const micros = { type: Number, required: true, min: 0, validate: Number.isInteger };

const AdIncomeSchema = new Schema<IAdIncome>(
  { day: { type: String, required: true, unique: true, match: /^\d{4}-\d{2}-\d{2}$/ }, micros, unsplitMicros: micros },
  { timestamps: true, versionKey: false }
);

export default mongoose.model<IAdIncome>("AdIncome", AdIncomeSchema);
