import mongoose, { Document, Schema } from "mongoose";

/*
 * What one game earned in one month, entered by an admin from the ad network's report.
 * All amounts are whole US cents, so sums are exact. The developer, title and share are
 * stored as they were at the time: changing or deleting the game later doesn't change them.
 */
export interface IGameEarning extends Document {
  game: mongoose.Types.ObjectId;
  developer: mongoose.Types.ObjectId;
  gameTitle: string;
  month: string; // "2026-12"
  netCents: number;
  sharePercent: number;
  amountCents: number; // the developer's part of netCents
  // The developer who invited this developer, and their bonus on top (from Mazaa's part)
  referrer?: mongoose.Types.ObjectId;
  referralPercent?: number;
  referralCents: number;
  enteredBy: mongoose.Types.ObjectId;
}

const cents = { type: Number, required: true, min: 0, validate: Number.isInteger };

const GameEarningSchema = new Schema<IGameEarning>(
  {
    game:         { type: Schema.Types.ObjectId, ref: "Game", required: true },
    developer:    { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    gameTitle:    { type: String, required: true },
    month:        { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    netCents:     cents,
    sharePercent: { type: Number, required: true, min: 0, max: 100 },
    amountCents:  cents,
    referrer:     { type: Schema.Types.ObjectId, ref: "User", index: true, sparse: true },
    referralPercent: { type: Number, min: 0, max: 100 },
    referralCents: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    enteredBy:    { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false }
);

// One amount per game per month
GameEarningSchema.index({ month: 1, game: 1 }, { unique: true });

export default mongoose.model<IGameEarning>("GameEarning", GameEarningSchema);
