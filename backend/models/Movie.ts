import mongoose, { Schema } from 'mongoose';

const ArtworkThemeSchema = new Schema(
  {
    accent: { type: String, default: '#D8B447' },
    secondary: { type: String, default: '#087CF0' },
    surface: { type: String, default: '#171717' },
    motif: { type: String, default: 'noir' },
    tagline: { type: String, default: '' },
  },
  { _id: false }
);

const MovieSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, required: true, maxlength: 2000 },
    posterUrl: { type: String, default: '' },
    backdropUrl: { type: String, default: '' },
    previewImages: { type: [String], default: [] },
    trailerUrl: { type: String, default: '' },
    authorizedVideoUrl: { type: String, default: '' },
    genres: { type: [String], default: [], index: true },
    releaseDate: { type: String, required: true },
    duration: { type: String, default: '2h 00m' },
    durationMinutes: { type: Number, default: 120, min: 1 },
    rating: { type: Number, default: 8.0, min: 0, max: 10 },
    ratingLabel: { type: String, default: 'Platform Sample Rating' },
    director: { type: String, default: 'TBD' },
    cast: { type: [String], default: [] },
    language: { type: String, default: 'English' },
    views: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false, index: true },
    heroSlide: { type: Boolean, default: false },
    upcoming: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true, index: true },
    isSampleData: { type: Boolean, default: false },
    artworkTheme: { type: ArtworkThemeSchema, default: undefined },
  },
  { timestamps: true }
);

MovieSchema.index({ title: 'text', description: 'text', director: 'text', cast: 'text', genres: 'text' });

export const MovieModel = mongoose.models.Movie || mongoose.model('Movie', MovieSchema);
