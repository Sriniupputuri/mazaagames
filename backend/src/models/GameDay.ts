import mongoose, { Document, Schema } from "mongoose";

/* How much one game was played on one day (UTC), by everyone: signed in or not. */
export interface IGameDay extends Document {
  game: mongoose.Types.ObjectId;
  day: string; // "2026-12-23"
  plays: number;
  seconds: number; // time played in those plays, added up
  ads: number; // ads seen on the game's page
  adMicros?: number; // its part of that day's ad income (utils/adIncome.ts), in millionths of a US dollar
}

const GameDaySchema = new Schema<IGameDay>(
  {
    game:    { type: Schema.Types.ObjectId, ref: "Game", required: true },
    day:     { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    plays:   { type: Number, default: 0 },
    seconds: { type: Number, default: 0 },
    ads:      { type: Number, default: 0 },
    adMicros: { type: Number },
  },
  { versionKey: false }
);

GameDaySchema.index({ game: 1, day: 1 }, { unique: true });
GameDaySchema.index({ day: 1 });

export default mongoose.model<IGameDay>("GameDay", GameDaySchema);
