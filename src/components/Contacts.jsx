import React, { useState } from "react";

export default function Contacts({ contacts, onRefresh }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [upi, setUpi] = useState("");

  const handleAdd = async () => {
    if (!name || !mobile || !upi) {
      alert("Please fill all fields");
      return;
    }
    if (mobile.length !== 10 || !/^\d+$/.test(mobile)) {
      alert("Mobile number must be exactly 10 digits");
      return;
    }

    try {
      const res = await fetch("/api/addContact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, mobile, upi }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add contact");
      
      alert(`✅ Contact ${name} added successfully`);
      setName("");
      setMobile("");
      setUpi("");
      setShowForm(false);
      onRefresh();
    } catch (e) {
      alert(`❌ ${e.message}`);
    }
  };

  const handleDelete = async (contactName) => {
    if (!window.confirm(`Delete contact ${contactName}?`)) return;
    
    try {
      const res = await fetch(`/api/deleteContact/${encodeURIComponent(contactName)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete");
      
      alert(`✅ Contact ${contactName} deleted`);
      onRefresh();
    } catch (e) {
      alert(`❌ ${e.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Add Button */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-2xl font-bold text-gray-800">Contacts</h3>
          <p className="text-sm text-gray-600 mt-1">Manage your payment contacts</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-full hover:from-indigo-700 hover:to-indigo-600 transition-all font-semibold shadow-lg inline-flex items-center gap-2"
        >
          {showForm ? (
            <>
              <span>✕</span>
              <span>Cancel</span>
            </>
          ) : (
            <>
              <span>+</span>
              <span>Add Contact</span>
            </>
          )}
        </button>
      </div>

      {/* Add Contact Form */}
      {showForm && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h4 className="font-semibold text-gray-800 mb-4">New Contact Details</h4>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Name</label>
              <input
                type="text"
                placeholder="Enter contact name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Mobile Number</label>
              <input
                type="text"
                placeholder="10 digit mobile number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                maxLength={10}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
              />
              {mobile && mobile.length !== 10 && (
                <p className="text-red-500 text-xs mt-2">⚠️ Must be exactly 10 digits</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">UPI ID</label>
              <input
                type="text"
                placeholder="contactname@upi"
                value={upi}
                onChange={(e) => setUpi(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
              />
            </div>
            <button
              onClick={handleAdd}
              className="w-full px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all font-semibold shadow-lg"
            >
              Add Contact
            </button>
          </div>
        </div>
      )}

      {/* Contacts List */}
      <div className="bg-white rounded-xl shadow-lg">
        {contacts.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">📇</div>
            <p className="text-gray-500 font-medium">No contacts yet</p>
            <p className="text-sm text-gray-400 mt-1">Add your first contact to get started</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {contacts.map((contact) => (
              <div
                key={contact.name}
                className="p-5 hover:bg-gray-50 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                      {contact.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-lg">{contact.name}</p>
                      <div className="flex items-center gap-4 mt-1">
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                          <span>📱</span>
                          <span>{contact.mobile}</span>
                        </p>
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                          <span>💳</span>
                          <span>{contact.upi}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(contact.name)}
                    className="px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all text-sm font-semibold opacity-0 group-hover:opacity-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
