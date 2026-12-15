import mongoose, { Document, Schema } from "mongoose";

/*
 * A problem seen with a live game. Two sources feed it:
 *   - "auto":   the error reporter injected into hosted games on the public
 *               player (JS errors, failed files, the game never loading)
 *   - "player": the "Report a problem" button under the game
 * Identical problems are grouped into one document and counted, so a broken
 * game produces one row with a high count instead of thousands of rows.
 */

export const ISSUE_SOURCES = ["auto", "player"] as const;
export type IssueSource = (typeof ISSUE_SOURCES)[number];

// Problems a player can pick in the report dialog
export const PLAYER_REASONS = [
  "Game doesn't load",
  "Black or blank screen",
  "Crashes or freezes",
  "Controls don't work",
  "Sound problems",
  "Inappropriate content",
  "Other",
] as const;

// Problems the automatic reporter sends
export const AUTO_KINDS = ["js-error", "resource-error", "load-failed"] as const;

export interface IGameIssue extends Document {
  game: mongoose.Types.ObjectId;
  source: IssueSource;
  kind: string;
  message: string;
  count: number;
  /** A few recent player comments / error details, newest last. */
  samples: { text: string; at: Date }[];
  firstSeen: Date;
  lastSeen: Date;
  resolved: boolean;
  resolvedAt?: Date;
}

const GameIssueSchema = new Schema<IGameIssue>(
  {
    game:      { type: Schema.Types.ObjectId, ref: "Game", required: true, index: true },
    source:    { type: String, enum: ISSUE_SOURCES, required: true },
    kind:      { type: String, required: true, maxlength: 60 },
    message:   { type: String, default: "", maxlength: 300 },
    count:     { type: Number, default: 0 },
    samples:   [{ _id: false, text: { type: String, maxlength: 500 }, at: Date }],
    firstSeen: { type: Date, default: Date.now },
    lastSeen:  { type: Date, default: Date.now, index: true },
    resolved:  { type: Boolean, default: false, index: true },
    resolvedAt:{ type: Date },
  },
  {
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        return ret;
      },
    },
  }
);

// One open document per distinct problem
GameIssueSchema.index({ game: 1, source: 1, kind: 1, message: 1, resolved: 1 });

export default mongoose.model<IGameIssue>("GameIssue", GameIssueSchema);
