import mongoose from 'mongoose';

const scrapedDataSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  url: { type: String, required: true, trim: true },
  domain: { type: String, required: true },
  title: { type: String, default: 'Untitled page', maxlength: 300 },
  description: { type: String, default: '', maxlength: 1000 },
  headings: [{ type: String, maxlength: 300 }],
  links: [{ text: String, url: String }],
  textPreview: { type: String, default: '' }
}, { timestamps: true, collection: 'scraped_data' });

export default mongoose.model('ScrapedData', scrapedDataSchema);
