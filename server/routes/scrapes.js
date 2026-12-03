import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import ScrapedData from '../models/ScrapedData.js';
import { scrapeWebsite } from '../utils/scrape.js';

const router = Router();
router.use(protect);

router.post('/', async (req, res, next) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ message: 'Website URL is required.' });
    const result = await scrapeWebsite(url);
    const record = await ScrapedData.create({ ...result, user: req.userId });
    res.status(201).json({ message: 'Website scraped and saved successfully.', record });
  } catch (error) {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') return res.status(408).json({ message: 'The website took too long to respond. Try another URL.' });
    if (error.code === 'SCRAPE_NETWORK_ERROR') return res.status(502).json({ message: error.message });
    if (error.message && !error.name?.includes('Mongo')) return res.status(422).json({ message: error.message });
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const records = await ScrapedData.find({ user: req.userId }).sort({ createdAt: -1 }).limit(100);
    res.json({ records });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const record = await ScrapedData.findOne({ _id: req.params.id, user: req.userId });
    if (!record) return res.status(404).json({ message: 'Scrape record not found.' });
    res.json({ record });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const record = await ScrapedData.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!record) return res.status(404).json({ message: 'Scrape record not found.' });
    res.json({ message: 'Record deleted.' });
  } catch (error) { next(error); }
});

export default router;
