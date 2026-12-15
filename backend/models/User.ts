import mongoose, { Schema } from 'mongoose';

const WatchlistEntrySchema = new Schema(
  {
    itemId: { type: String, required: true },
    itemType: { type: String, enum: ['movie', 'series'], required: true },
    slug: { type: String, required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const WatchHistoryEntrySchema = new Schema(
  {
    itemId: { type: String, required: true },
    itemType: { type: String, enum: ['movie', 'series'], required: true },
    slug: { type: String, required: true },
    title: { type: String, required: true },
    posterUrl: { type: String, default: '' },
    progressSeconds: { type: Number, default: 0, min: 0 },
    durationSeconds: { type: Number, default: 0, min: 0 },
    seasonNumber: { type: Number },
    episodeNumber: { type: Number },
    episodeTitle: { type: String },
    watchedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    avatar: { type: String, default: '' },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    isBlocked: { type: Boolean, default: false },
    watchlist: { type: [WatchlistEntrySchema], default: [] },
    watchHistory: { type: [WatchHistoryEntrySchema], default: [] },
    resetTokenHash: { type: String, default: null },
    resetTokenExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
