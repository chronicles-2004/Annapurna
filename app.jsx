import React, { useState, useEffect, useMemo } from "react";

const API_BASE = "http://localhost:4000"; // backend server

function nowIso() {
  return new Date().toISOString();
}

function DonorView({ onAdd, listings }) {
  const [form, setForm] = useState({
    foodType: "",
    quantity: "",
    location: "",
    contact: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.foodType || !form.quantity || !form.location || !form.contact) return;
    await onAdd({
      ...form,
      createdAt: nowIso(),
      status: "open",
      assignedTo: null,
      completedAt: null,
    });
    setForm({ foodType: "", quantity: "", location: "", contact: "" });
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-2">Donate Food</h2>
      <form onSubmit={handleSubmit} className="space-y-2">
        <input
          className="border p-2 w-full"
          placeholder="Food type"
          value={form.foodType}
          onChange={(e) => setForm({ ...form, foodType: e.target.value })}
        />
        <input
          className="border p-2 w-full"
          placeholder="Quantity"
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
        />
        <input
          className="border p-2 w-full"
          placeholder="Pickup location"
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
        />
        <input
          className="border p-2 w-full"
          placeholder="Contact number"
          value={form.contact}
          onChange={(e) => setForm({ ...form, contact: e.target.value })}
        />
        <button className="bg-green-500 text-white p-2 rounded" type="submit">
          Add Listing
        </button>
      </form>

      <h3 className="mt-4 font-semibold">Your Listings</h3>
      <ul>
        {listings.map((l) => (
          <li key={l._id} className="border p-2 mt-1">
            {l.foodType} ({l.quantity}) - {l.status}
          </li>
        ))}
      </ul>
    </div>
  );
}

function VolunteerView({ openListings, claimedListings, onClaim, onComplete }) {
  const [name, setName] = useState("");

  return (
    <div>
      <h2 className="text-xl font-bold mb-2">Volunteer Dashboard</h2>
      <input
        className="border p-2 mb-2 w-full"
        placeholder="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <h3 className="font-semibold">Available Listings</h3>
      {openListings.map((l) => (
        <div key={l._id} className="border p-2 mb-2">
          {l.foodType} ({l.quantity}) at {l.location}
          <button
            className="ml-2 bg-blue-500 text-white px-2 rounded"
            onClick={() => onClaim(l._id, name)}
            disabled={!name}
          >
            Claim
          </button>
        </div>
      ))}

      <h3 className="font-semibold mt-4">Your Claimed Listings</h3>
      {claimedListings
        .filter((l) => l.assignedTo === name)
        .map((l) => (
          <div key={l._id} className="border p-2 mb-2">
            {l.foodType} ({l.quantity}) → Deliver to {l.location}
            <button
              className="ml-2 bg-green-500 text-white px-2 rounded"
              onClick={() => onComplete(l._id)}
            >
              Complete
            </button>
          </div>
        ))}
    </div>
  );
}

function AdminView({ all, onUnclaim }) {
  return (
    <div>
      <h2 className="text-xl font-bold mb-2">Admin Dashboard</h2>
      {all.map((l) => (
        <div key={l._id} className="border p-2 mb-2">
          {l.foodType} - {l.status}
          {l.assignedTo && (
            <span className="ml-2">[Volunteer: {l.assignedTo}]</span>
          )}
          {l.status === "claimed" && (
            <button
              className="ml-2 bg-red-500 text-white px-2 rounded"
              onClick={() => onUnclaim(l._id)}
            >
              Unclaim
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("donor");
  const [listings, setListings] = useState([]);

  // Load from backend
  useEffect(() => {
    fetch(`${API_BASE}/listings`)
      .then((res) => res.json())
      .then(setListings)
      .catch(console.error);
  }, []);

  // Add new listing
  const addListing = async (listing) => {
    const res = await fetch(`${API_BASE}/listings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(listing),
    });
    const newListing = await res.json();
    setListings((prev) => [newListing, ...prev]);
  };

  // Update listing
  const updateListing = async (id, patch) => {
    const res = await fetch(`${API_BASE}/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const updated = await res.json();
    setListings((prev) => prev.map((l) => (l._id === id ? updated : l)));
  };

  // Delete listing (not heavily used, but kept for admin cleanup)
  const deleteListing = async (id) => {
    await fetch(`${API_BASE}/listings/${id}`, { method: "DELETE" });
    setListings((prev) => prev.filter((l) => l._id !== id));
  };

  // Views
  const openListings = useMemo(
    () => listings.filter((l) => l.status === "open"),
    [listings]
  );
  const claimedListings = useMemo(
    () => listings.filter((l) => l.status === "claimed"),
    [listings]
  );
  const completedListings = useMemo(
    () => listings.filter((l) => l.status === "completed"),
    [listings]
  );

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Khaddo Sathi</h1>
      <div className="flex space-x-2 mb-4">
        <button
          className={`p-2 rounded ${
            tab === "donor" ? "bg-blue-500 text-white" : "bg-gray-200"
          }`}
          onClick={() => setTab("donor")}
        >
          Donor
        </button>
        <button
          className={`p-2 rounded ${
            tab === "volunteer" ? "bg-blue-500 text-white" : "bg-gray-200"
          }`}
          onClick={() => setTab("volunteer")}
        >
          Volunteer
        </button>
        <button
          className={`p-2 rounded ${
            tab === "admin" ? "bg-blue-500 text-white" : "bg-gray-200"
          }`}
          onClick={() => setTab("admin")}
        >
          Admin
        </button>
      </div>

      {tab === "donor" && <DonorView onAdd={addListing} listings={listings} />}
      {tab === "volunteer" && (
        <VolunteerView
          openListings={openListings}
          claimedListings={claimedListings}
          onClaim={(id, name) =>
            updateListing(id, { status: "claimed", assignedTo: name })
          }
          onComplete={(id) =>
            updateListing(id, { status: "completed", completedAt: nowIso() })
          }
        />
      )}
      {tab === "admin" && (
        <AdminView
          all={listings}
          onUnclaim={(id) =>
            updateListing(id, { status: "open", assignedTo: null })
          }
        />
      )}
    </div>
  );
}
