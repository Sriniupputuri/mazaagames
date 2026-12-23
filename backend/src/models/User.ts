import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

// Profile icons: keep shared/data/avatars.ts the same
export const AVATARS = ["boy", "girl", "man", "woman"].flatMap((k) => [1, 2, 3].map((n) => `${k}-${n}`));

export interface IPlayHistoryEntry {
  game: mongoose.Types.ObjectId;
  playedAt: Date;
  count: number;
}

export interface IUser extends Document {
  username: string;
  email: string;
  password?: string;
  googleId?: string;
  facebookId?: string;
  discordId?: string;
  role: "user" | "developer" | "admin";
  studioName?: string;
  avatar?: string;
  // Refer & earn (utils/referrals.ts)
  referralCode?: string;
  referredBy?: mongoose.Types.ObjectId;
  referredAt?: Date;
  favorites: mongoose.Types.ObjectId[];
  likedGames: mongoose.Types.ObjectId[];
  dislikedGames: mongoose.Types.ObjectId[];
  playHistory: IPlayHistoryEntry[];
  comparePassword(candidate: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    username:  { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 20 },
    email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Optional because Google/Facebook/Discord-authenticated accounts have no local password
    password:  { type: String, required: function (this: IUser) { return !this.googleId && !this.facebookId && !this.discordId; }, minlength: 6 },
    googleId:  { type: String, unique: true, sparse: true },
    facebookId:{ type: String, unique: true, sparse: true },
    discordId: { type: String, unique: true, sparse: true },
    role:      { type: String, enum: ["user", "developer", "admin"], default: "user" },
    // Public publisher name shown on games a developer submits
    studioName:{ type: String, trim: true, maxlength: 60 },
    // Chosen profile icon; without one, the first letter of the name is shown
    avatar:    { type: String, enum: AVATARS },
    referralCode: { type: String, unique: true, sparse: true },
    referredBy: { type: Schema.Types.ObjectId, ref: "User", index: true, sparse: true },
    referredAt: { type: Date },
    favorites: [{ type: Schema.Types.ObjectId, ref: "Game" }],
    likedGames: [{ type: Schema.Types.ObjectId, ref: "Game" }],
    dislikedGames: [{ type: Schema.Types.ObjectId, ref: "Game" }],
    playHistory: [
      {
        game:     { type: Schema.Types.ObjectId, ref: "Game", required: true },
        playedAt: { type: Date, default: Date.now },
        count:    { type: Number, default: 1 },
      },
    ],
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        ret.password = undefined;
        ret.referredBy = undefined;
        return ret;
      },
    },
  }
);

UserSchema.pre("save", async function (next) {
  if (!this.password || !this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.comparePassword = function (candidate: string): Promise<boolean> {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model<IUser>("User", UserSchema);
