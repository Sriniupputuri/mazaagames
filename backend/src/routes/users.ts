import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import User, { AVATARS } from "../models/User";
import Game from "../models/Game";
import { protect } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

// GET /api/users/profile
router.get("/profile", protect, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await User.findById(req.user!._id)
    .populate("favorites")
    .populate("playHistory.game");
  res.json(user);
}));

// PATCH /api/users/avatar { avatar } — profile icon; null goes back to the first letter
router.patch("/avatar", protect, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { avatar } = req.body as { avatar?: unknown };
  if (avatar !== null && !AVATARS.includes(avatar as string)) { res.status(400).json({ message: "Choose one of the icons" }); return; }
  await User.updateOne({ _id: req.user!._id }, avatar === null ? { $unset: { avatar: 1 } } : { $set: { avatar } });
  res.json({ avatar });
}));

// GET /api/users/favorites
router.get("/favorites", protect, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await User.findById(req.user!._id).populate("favorites");
  res.json(user?.favorites ?? []);
}));

// POST /api/users/favorites/:gameId
router.post("/favorites/:gameId", protect, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const game = await Game.findById(req.params.gameId);
  if (!game) { res.status(404).json({ message: "Game not found" }); return; }
  await User.findByIdAndUpdate(req.user!._id, {
    $addToSet: { favorites: new mongoose.Types.ObjectId(req.params.gameId) },
  });
  res.json({ message: "Added to favorites" });
}));

// DELETE /api/users/favorites/:gameId
router.delete("/favorites/:gameId", protect, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await User.findByIdAndUpdate(req.user!._id, {
    $pull: { favorites: new mongoose.Types.ObjectId(req.params.gameId) },
  });
  res.json({ message: "Removed from favorites" });
}));

// POST /api/users/history/:gameId — add a play to the account's history (POST /api/games/:id/play counts it)
router.post("/history/:gameId", protect, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const gameId = new mongoose.Types.ObjectId(req.params.gameId);
  const user = await User.findById(req.user!._id);
  if (!user) { res.status(404).json({ message: "User not found" }); return; }

  const entry = user.playHistory.find((h) => h.game.toString() === gameId.toString());
  if (entry) {
    entry.count += 1;
    entry.playedAt = new Date();
  } else {
    user.playHistory.push({ game: gameId, playedAt: new Date(), count: 1 });
  }
  await user.save();

  res.json({ message: "Play recorded" });
}));

export default router;
