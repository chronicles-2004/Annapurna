/* Minimal Express + MongoDB backend for Khaddo Sathi / Annapurna */
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');

// 🔥 Hardcoded configs
const PORT = 4000;  
const DB_NAME = 'khaddo_sathi';  
const MONGODB_URI = 'mongodb://127.0.0.1:27017';  // Local MongoDB

const app = express();
app.use(cors());
app.use(express.json());

let client; 
let db; 
let listings;

/* Health */
app.get('/health', async (req, res) => {
	try {
		await db.command({ ping: 1 });
		return res.json({ ok: true });
	} catch (err) {
		return res.status(503).json({ ok: false, error: String(err.message || err) });
	}
});

/* Root */
app.get('/', (req, res) => {
	res.json({ name: 'Annapurna API', version: '0.1.0' });
});

/* List listings */
app.get('/listings', async (req, res) => {
	try {
		const { status } = req.query;
		const filter = status ? { status } : {};
		const docs = await listings.find(filter).sort({ createdAt: -1 }).limit(200).toArray();
		res.json(docs);
	} catch (err) { res.status(500).json({ error: String(err.message || err) }); }
});

/* Create listing */
app.post('/listings', async (req, res) => {
	try {
		const { donorName, orgType, contact, location, foodType, quantity, expiresAt, notes } = req.body || {};
		if (!donorName || !contact || !location || !foodType || !quantity) {
			return res.status(400).json({ error: 'Missing required fields' });
		}
		const doc = {
			donorName: String(donorName).trim(),
			orgType: orgType ? String(orgType).trim() : 'Hotel',
			contact: String(contact).trim(),
			location: String(location).trim(),
			foodType: String(foodType).trim(),
			quantity: String(quantity).trim(),
			expiresAt: expiresAt ? new Date(expiresAt) : null,
			notes: notes ? String(notes).trim() : '',
			status: 'open',
			assignedTo: null,
			createdAt: new Date(),
			completedAt: null,
		};
		const result = await listings.insertOne(doc);
		res.status(201).json({ ...doc, _id: result.insertedId });
	} catch (err) { res.status(500).json({ error: String(err.message || err) }); }
});

/* Update listing */
app.patch('/listings/:id', async (req, res) => {
	try {
		const { id } = req.params;
		if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid id' });
		const allowedStatus = new Set(['open', 'claimed', 'completed']);
		const { status, assignedTo } = req.body || {};
		const update = { $set: {} };
		if (status) {
			if (!allowedStatus.has(status)) return res.status(400).json({ error: 'Invalid status' });
			update.$set.status = status;
			if (status === 'completed') update.$set.completedAt = new Date();
			if (status === 'open') { update.$set.assignedTo = null; update.$set.completedAt = null; }
		}
		if (typeof assignedTo !== 'undefined') {
			update.$set.assignedTo = assignedTo ? String(assignedTo).trim() : null;
		}
		if (Object.keys(update.$set).length === 0) return res.status(400).json({ error: 'No fields to update' });
		const result = await listings.findOneAndUpdate({ _id: new ObjectId(id) }, update, { returnDocument: 'after' });
		if (!result) return res.status(404).json({ error: 'Not found' });
		res.json(result);
	} catch (err) { res.status(500).json({ error: String(err.message || err) }); }
});

/* Delete listing */
app.delete('/listings/:id', async (req, res) => {
	try {
		const { id } = req.params;
		if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid id' });
		const result = await listings.deleteOne({ _id: new ObjectId(id) });
		res.json({ deletedCount: result.deletedCount });
	} catch (err) { res.status(500).json({ error: String(err.message || err) }); }
});

async function main() {
	client = new MongoClient(MONGODB_URI);
	await client.connect();
	db = client.db(DB_NAME);   // 🔥 Always use "khaddo_sathi"
	listings = db.collection('listings');

	app.listen(PORT, () => {
		console.log(`Annapurna API listening on http://localhost:${PORT}`);
	});
}

main().catch((err) => {
	console.error('Failed to start server:', err);
	process.exit(1);
});

