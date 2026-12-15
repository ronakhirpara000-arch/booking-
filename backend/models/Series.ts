import mongoose, { Schema } from 'mongoose';

const EpisodeSchema = new Schema(
  {
    episodeNumber: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    duration: { type: String, default: '50m' },
    durationMinutes: { type: Number, default: 50, min: 1 },
    thumbnailUrl: { type: String, default: '' },
    authorizedVideoUrl: { type: String, default: '' },
    airDate: { type: String, default: '' },
  },
  { _id: false }
);

const SeasonSchema = new Schema(
  {
    seasonNumber: { type: Number, required: true, min: 1 },
    title: { type: String, default: '' },
    releaseYear: { type: Number, default: 2026 },
    episodes: { type: [EpisodeSchema], default: [] },
  },
  { _id: false }
);

const SeriesSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, required: true, maxlength: 2000 },
    posterUrl: { type: String, default: '' },
    backdropUrl: { type: String, default: '' },
    trailerUrl: { type: String, default: '' },
    seasons: { type: [SeasonSchema], default: [] },
    genres: { type: [String], default: [], index: true },
    releaseDate: { type: String, required: true },
    rating: { type: Number, default: 8.2, min: 0, max: 10 },
    ratingLabel: { type: String, default: 'Platform Sample Rating' },
    creator: { type: String, default: 'TBD' },
    cast: { type: [String], default: [] },
    language: { type: String, default: 'English' },
    views: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true, index: true },
    isSampleData: { type: Boolean, default: false },
    artworkTheme: {
      type: {
        accent: String,
        secondary: String,
        surface: String,
        motif: String,
        tagline: String,
      },
      default: undefined,
    },
  },
  { timestamps: true }
);

SeriesSchema.index({ title: 'text', description: 'text', creator: 'text', cast: 'text', genres: 'text' });

export const SeriesModel = mongoose.models.Series || mongoose.model('Series', SeriesSchema);
