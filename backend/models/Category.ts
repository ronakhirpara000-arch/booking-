import mongoose, { Schema } from 'mongoose';

const CategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    type: { type: String, enum: ['movie', 'series', 'both'], default: 'both' },
  },
  { timestamps: true }
);

export const CategoryModel = mongoose.models.Category || mongoose.model('Category', CategorySchema);

const HomepageConfigSchema = new Schema(
  {
    heroMovieSlugs: { type: [String], default: [] },
    featuredMovieSlug: { type: String, default: '' },
    featuredSeriesSlug: { type: String, default: '' },
    mostViewedSlugs: { type: [String], default: [] },
    popularRowOneSlugs: { type: [String], default: [] },
    popularRowTwoSlugs: { type: [String], default: [] },
    trendingSeriesSlugs: { type: [String], default: [] },
    sectionOrder: {
      type: [String],
      default: [
        'hero',
        'categories',
        'mostViewed',
        'featuredMovie',
        'popularRowOne',
        'popularRowTwo',
        'featuredSeries',
        'trendingSeries',
      ],
    },
  },
  { timestamps: true }
);

export const HomepageConfigModel =
  mongoose.models.HomepageConfig || mongoose.model('HomepageConfig', HomepageConfigSchema);

const ContactMessageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
  },
  { timestamps: true }
);

export const ContactMessageModel =
  mongoose.models.ContactMessage || mongoose.model('ContactMessage', ContactMessageSchema);
