const { useEffect, useMemo, useState } = React;

// Storage helpers
const STORAGE_KEY = 'khaddo-sathi:v1';
const loadState = () => {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		return JSON.parse(raw);
	} catch { return null; }
};
const saveState = (state) => {
	try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
};

// Types
// Listing: { id, donorName, orgType, contact, location, foodType, quantity, expiresAt, notes, status, assignedTo }

const nowIso = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function App() {
	const [tab, setTab] = useState('donor');
	const [data, setData] = useState(() => loadState() || { listings: [], volunteers: [], recipients: [] });

	useEffect(() => { saveState(data); }, [data]);

	const addListing = (listing) => {
		setData((d) => ({ ...d, listings: [{ ...listing, id: uid(), status: 'open', createdAt: nowIso() }, ...d.listings] }));
	};

	const updateListing = (id, patch) => {
		setData((d) => ({
			...d,
			listings: d.listings.map((l) => (l.id === id ? { ...l, ...patch } : l))
		}));
	};

	const openListings = useMemo(() => data.listings.filter((l) => l.status === 'open'), [data.listings]);
	const claimedListings = useMemo(() => data.listings.filter((l) => l.status === 'claimed'), [data.listings]);
	const completedListings = useMemo(() => data.listings.filter((l) => l.status === 'completed'), [data.listings]);

	return (
		<div className="container">
			<header>
				<div className="brand">
					<div className="logo" />
					<h1>Khaddo <span>Sathi</span></h1>
				</div>
				<nav className="tabs" role="tablist" aria-label="Views">
					<button className="tab" aria-selected={tab==='donor'} onClick={() => setTab('donor')}>Donor</button>
					<button className="tab" aria-selected={tab==='volunteer'} onClick={() => setTab('volunteer')}>Volunteer</button>
					<button className="tab" aria-selected={tab==='admin'} onClick={() => setTab('admin')}>Admin</button>
				</nav>
			</header>

			{tab === 'donor' && (
				<DonorView onAdd={addListing} listings={data.listings} />
			)}
			{tab === 'volunteer' && (
				<VolunteerView openListings={openListings} claimedListings={claimedListings} onClaim={(id, name) => updateListing(id, { status: 'claimed', assignedTo: name })} onComplete={(id) => updateListing(id, { status: 'completed', completedAt: nowIso() })} />
			)}
			{tab === 'admin' && (
				<AdminView all={data.listings} onReset={() => setData({ listings: [], volunteers: [], recipients: [] })} onUnclaim={(id) => updateListing(id, { status: 'open', assignedTo: undefined })} />
			)}
		</div>
	);
}

function DonorView({ onAdd, listings }) {
	const [form, setForm] = useState({ donorName: '', orgType: 'Hotel', contact: '', location: '', foodType: '', quantity: '', expiresAt: '', notes: '' });
	const submit = (e) => {
		e.preventDefault();
		if (!form.donorName || !form.contact || !form.location || !form.foodType || !form.quantity) return;
		onAdd(form);
		setForm({ donorName: '', orgType: 'Hotel', contact: '', location: '', foodType: '', quantity: '', expiresAt: '', notes: '' });
	};
	return (
		<div className="grid">
			<section className="panel col-4">
				<h3 style={{marginTop:0}}>Offer Food</h3>
				<form onSubmit={submit}>
					<label>Donor Name</label>
					<input value={form.donorName} onChange={(e)=>setForm({...form, donorName:e.target.value})} placeholder="Hotel/Canteen Name" />
					<div className="row">
						<div>
							<label>Organization Type</label>
							<select value={form.orgType} onChange={(e)=>setForm({...form, orgType:e.target.value})}>
								<option>Hotel</option>
								<option>Canteen</option>
								<option>Restaurant</option>
								<option>Bakery</option>
							</select>
						</div>
						<div>
							<label>Contact</label>
							<input value={form.contact} onChange={(e)=>setForm({...form, contact:e.target.value})} placeholder="Phone or Email" />
						</div>
					</div>
					<label>Pickup Location</label>
					<input value={form.location} onChange={(e)=>setForm({...form, location:e.target.value})} placeholder="Address" />
					<label>Food Type</label>
					<input value={form.foodType} onChange={(e)=>setForm({...form, foodType:e.target.value})} placeholder="Cooked rice, bread, etc." />
					<div className="row">
						<div>
							<label>Quantity</label>
							<input value={form.quantity} onChange={(e)=>setForm({...form, quantity:e.target.value})} placeholder="e.g., 40 meals" />
						</div>
						<div>
							<label>Expires At</label>
							<input type="datetime-local" value={form.expiresAt} onChange={(e)=>setForm({...form, expiresAt:e.target.value})} />
						</div>
					</div>
					<label>Notes</label>
					<textarea value={form.notes} onChange={(e)=>setForm({...form, notes:e.target.value})} placeholder="Allergens, packaging, etc." />
					<div className="spacer" />
					<button className="btn" type="submit">Publish Listing</button>
				</form>
			</section>

			<section className="panel col-8">
				<h3 style={{marginTop:0}}>Your Recent Listings</h3>
				<div className="list">
					{listings.length === 0 && <div className="muted">No listings yet. Submit the form to add one.</div>}
					{listings.slice(0, 12).map((l) => (
						<div className="item" key={l.id}>
							<h4>{l.foodType} <span className="muted">• {l.quantity}</span></h4>
							<div className="badges">
								<span className={`badge ${l.status==='completed'?'success':l.status==='claimed'?'warn':''}`}>{l.status}</span>
								{l.assignedTo && <span className="badge">Assigned: {l.assignedTo}</span>}
								{l.expiresAt && <span className="badge danger">Expires: {new Date(l.expiresAt).toLocaleString()}</span>}
							</div>
							<div className="muted">Pickup: {l.location} • Contact: {l.contact}</div>
							{l.notes && <div className="muted">Notes: {l.notes}</div>}
						</div>
					))}
				</div>
			</section>
		</div>
	);
}

function VolunteerView({ openListings, claimedListings, onClaim, onComplete }) {
	const [name, setName] = useState('');
	return (
		<div className="grid">
			<section className="panel col-4">
				<h3 style={{marginTop:0}}>Volunteer</h3>
				<label>Your Name</label>
				<input value={name} onChange={(e)=>setName(e.target.value)} placeholder="Enter your name" />
				<div className="spacer" />
				<div className="muted">Claim an open listing to pick up and deliver.</div>
			</section>
			<section className="panel col-8">
				<h3 style={{marginTop:0}}>Open Listings</h3>
				<div className="list">
					{openListings.length === 0 && <div className="muted">No open listings.</div>}
					{openListings.map((l) => (
						<div className="item" key={l.id}>
							<h4>{l.foodType} <span className="muted">• {l.quantity}</span></h4>
							<div className="muted">From: {l.donorName} ({l.orgType}) • Pickup: {l.location}</div>
							<div className="inline">
								<button className="btn" onClick={() => name && onClaim(l.id, name)} disabled={!name}>Claim</button>
								{!name && <span className="muted">Enter your name to claim.</span>}
							</div>
						</div>
					))}
				</div>
				<div className="divider"></div>
				<h3>Claimed by Volunteers</h3>
				<div className="list">
					{claimedListings.length === 0 && <div className="muted">Nothing claimed yet.</div>}
					{claimedListings.map((l) => (
						<div className="item" key={l.id}>
							<h4>{l.foodType} <span className="muted">• {l.quantity}</span></h4>
							<div className="badges">
								<span className="badge warn">Claimed by {l.assignedTo}</span>
							</div>
							<div className="inline">
								<button className="btn secondary" onClick={() => onComplete(l.id)}>Mark Completed</button>
							</div>
						</div>
					))}
				</div>
			</section>
		</div>
	);
}

function AdminView({ all, onReset, onUnclaim }) {
	const totals = useMemo(() => ({
		open: all.filter(l=>l.status==='open').length,
		claimed: all.filter(l=>l.status==='claimed').length,
		completed: all.filter(l=>l.status==='completed').length,
	}), [all]);
	return (
		<div className="grid">
			<section className="panel col-12">
				<h3 style={{marginTop:0}}>System Overview</h3>
				<div className="inline" style={{gap:12}}>
					<span className="badge">Open: {totals.open}</span>
					<span className="badge warn">Claimed: {totals.claimed}</span>
					<span className="badge success">Completed: {totals.completed}</span>
					<button className="btn secondary right" onClick={onReset}>Reset All Data</button>
				</div>
				<div className="divider"></div>
				<div className="list">
					{all.length === 0 && <div className="muted">No data yet.</div>}
					{all.map((l) => (
						<div className="item" key={l.id}>
							<h4>{l.foodType} <span className="muted">• {l.quantity}</span></h4>
							<div className="badges">
								<span className={`badge ${l.status==='completed'?'success':l.status==='claimed'?'warn':''}`}>{l.status}</span>
								{l.assignedTo && <span className="badge">{l.assignedTo}</span>}
							</div>
							<div className="inline right">
								{l.status==='claimed' && <button className="btn secondary" onClick={()=>onUnclaim(l.id)}>Unclaim</button>}
							</div>
						</div>
					))}
				</div>
			</section>
		</div>
	);
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);


