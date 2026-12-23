import mongoose, { Document, Schema } from "mongoose";

/** Money already sent to a developer. The site only keeps the record; the transfer happens outside it. */
export interface IPayout extends Document {
  developer: mongoose.Types.ObjectId;
  amountCents: number; // whole US cents
  paidAt: Date;
  reference: string; // e.g. the bank transfer number; the developer sees it
  enteredBy: mongoose.Types.ObjectId;
}

const PayoutSchema = new Schema<IPayout>(
  {
    developer:   { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amountCents: { type: Number, required: true, min: 1, validate: Number.isInteger },
    paidAt:      { type: Date, required: true },
    reference:   { type: String, default: "", trim: true, maxlength: 120 },
    enteredBy:   { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false }
);

export default mongoose.model<IPayout>("Payout", PayoutSchema);
