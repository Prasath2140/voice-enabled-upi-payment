import React, { useState, useEffect } from "react";
import Login from "./components/Login";
import TransactionList from "./components/TransactionList";
import Contacts from "./components/Contacts";
import Dashboard from "./components/Dashboard";
import { startListening } from "./voiceLogic";

export default function App() {
  const [user, setUser] = useState(null);
  const [command, setCommand] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [balance, setBalance] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");

  const loadData = () => {
    fetch("/api/getBalance").then(r => r.json()).then(d => setBalance(d.balance)).catch(() => {});
    fetch("/api/getTransactions").then(r => r.json()).then(d => setTransactions(d.transactions || [])).catch(() => {});
    fetch("/api/getContacts").then(r => r.json()).then(d => setContacts(d.contacts || [])).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const processCommand = (text) => {
    // Accept variations like: "send 200 to Ramesh", "pay 200 to Ramesh", with optional 'rupees'
    const regex = /(send|pay)\s+(\d+)\s*(?:rupees|rs|₹)?\s*to\s+([a-zA-Z]+)\b/i;
    const match = text.match(regex);
    if (!match) {
      alert("❌ Could not understand. Try: Send 500 to Ramesh");
      return;
    }
    const amount = Number(match[2]);
    const name = match[3];

    const contact = contacts.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (!contact) {
      alert(`Contact '${name}' not found. Please add to contacts.`);
      return;
    }

    const ok = window.confirm(`You are sending ₹${amount} to ${contact.name}. Confirm?`);
    if (!ok) return;

    fetch("/api/sendMoney", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, receiverName: contact.name })
    })
      .then(async (r) => {
        if (!r.ok) {
          const e = await r.json().catch(() => ({}));
          throw new Error(e.error || "Payment failed");
        }
        return r.json();
      })
      .then((d) => {
        setBalance(d.balance);
        // Prepend latest tx
        setTransactions((prev) => [d.transaction, ...prev]);
        alert(`✅ Sent ₹${amount} to ${contact.name}`);
      })
      .catch((e) => alert(`❌ ${e.message}`));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg fixed top-0 left-0 right-0 z-40">
        <div className="px-6 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-2xl">
                💳
              </div>
              <h1 className="text-2xl font-bold">Voice UPI Payment</h1>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur rounded-lg">
                    <span className="font-semibold">{user.name}</span>
                  </div>
                  <button
                    onClick={() => loadData()}
                    className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-all backdrop-blur"
                    title="Refresh"
                  >
                    🔄 Refresh
                  </button>
                  <button
                    onClick={() => setUser(null)}
                    className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-all backdrop-blur"
                    title="Logout"
                  >
                    🚪 Logout
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setActiveTab("login")}
                  className="px-6 py-2 bg-white text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all font-semibold shadow-lg"
                >
                  Login / Sign Up
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:block fixed left-0 top-24 bottom-0 w-64 bg-white border-r border-gray-200 shadow-lg z-30 overflow-y-auto">
        <nav className="p-4">
          <div className="space-y-2">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                activeTab === "dashboard"
                  ? "bg-indigo-600 text-white shadow-lg"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <span className="text-xl">📊</span>
              <span className="font-medium">Dashboard</span>
            </button>
            <button
              onClick={() => setActiveTab("home")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                activeTab === "home"
                  ? "bg-indigo-600 text-white shadow-lg"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <span className="text-xl">🏠</span>
              <span className="font-medium">Home</span>
            </button>
            <button
              onClick={() => setActiveTab("contacts")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                activeTab === "contacts"
                  ? "bg-indigo-600 text-white shadow-lg"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <span className="text-xl">📇</span>
              <span className="font-medium">Contacts</span>
            </button>
            <button
              onClick={() => setActiveTab("transactions")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                activeTab === "transactions"
                  ? "bg-indigo-600 text-white shadow-lg"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <span className="text-xl">📈</span>
              <span className="font-medium">History</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="pt-24 md:ml-64 px-6 py-8 pb-20 md:pb-8">
        {activeTab === "dashboard" && (
          <Dashboard onGetStarted={!user ? () => setActiveTab("login") : null} />
        )}

        {activeTab === "login" && (
          <div className="max-w-md mx-auto">
            <Login onLogin={(userData) => {
              handleLogin(userData);
              setActiveTab("home");
            }} />
          </div>
        )}

        {activeTab === "home" && (
          user ? (
          <div className="space-y-6">
            {/* User Info Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-800">{user.name}</p>
                    <p className="text-sm text-gray-600">{user.upi}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Available Balance</p>
                  <p className="text-3xl font-bold text-gray-800">
                    ₹{balance === null ? '0' : balance.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Voice Command Section */}
            <div className="bg-white rounded-xl shadow-lg p-8 text-center">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Send Money with Voice</h2>
              <p className="text-gray-600 mb-8">Click the microphone and say: "Send 500 to Ramesh"</p>
              
              <button
                onClick={() => startListening(setCommand, processCommand)}
                className="w-24 h-24 bg-gradient-to-br from-indigo-600 to-indigo-500 hover:from-indigo-700 hover:to-indigo-600 rounded-full shadow-2xl hover:shadow-indigo-500/50 transition-all transform hover:scale-110 active:scale-95 flex items-center justify-center mx-auto mb-6"
              >
                <span className="text-5xl">🎤</span>
              </button>
              
              {command && (
                <div className="mt-6 p-4 bg-indigo-50 rounded-xl border border-indigo-200 max-w-md mx-auto">
                  <p className="text-sm text-gray-600 mb-1">Voice Command:</p>
                  <p className="text-lg font-semibold text-indigo-600">{command}</p>
                </div>
              )}
            </div>

            {/* Transaction History Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-800">Recent Transactions</h3>
                <button
                  onClick={() => setActiveTab("transactions")}
                  className="text-indigo-600 hover:text-indigo-700 font-semibold text-sm"
                >
                  View All →
                </button>
              </div>
              
              {transactions.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">No transactions yet</p>
                  <p className="text-sm text-gray-400 mt-1">Start by sending money via voice</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {transactions.slice(0, 5).map((tx) => {
                    const date = tx.date ? new Date(tx.date) : null;
                    const when = date ? date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';
                    return (
                      <div key={tx.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-xl">💸</div>
                          <div>
                            <p className="font-semibold text-gray-800">{tx.receiver || tx.name}</p>
                            <p className="text-xs text-gray-600">{when}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-800">₹{tx.amount.toLocaleString()}</p>
                          <p className="text-xs text-green-600">✓ Success</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          ) : (
            <div className="max-w-2xl mx-auto text-center py-16">
              <div className="bg-white rounded-xl shadow-lg p-12">
                <div className="text-6xl mb-6">🔒</div>
                <h2 className="text-3xl font-bold text-gray-800 mb-4">Login Required</h2>
                <p className="text-gray-600 mb-8">
                  Please login to access payment features, manage contacts, and view transaction history.
                </p>
                <button
                  onClick={() => setActiveTab("login")}
                  className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-full hover:from-indigo-700 hover:to-indigo-600 transition-all transform hover:scale-105 font-semibold shadow-lg"
                >
                  Login / Sign Up
                </button>
              </div>
            </div>
          )
        )}

        {activeTab === "contacts" && (
          user ? (
            <Contacts contacts={contacts} onRefresh={loadData} />
          ) : (
            <div className="max-w-2xl mx-auto text-center py-16">
              <div className="bg-white rounded-xl shadow-lg p-12">
                <div className="text-6xl mb-6">🔒</div>
                <h2 className="text-3xl font-bold text-gray-800 mb-4">Login Required</h2>
                <p className="text-gray-600 mb-8">
                  Please login to manage your contacts.
                </p>
                <button
                  onClick={() => setActiveTab("login")}
                  className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-full hover:from-indigo-700 hover:to-indigo-600 transition-all transform hover:scale-105 font-semibold shadow-lg"
                >
                  Login / Sign Up
                </button>
              </div>
            </div>
          )
        )}

        {activeTab === "transactions" && (
          user ? (
            <TransactionList transactions={transactions} />
          ) : (
            <div className="max-w-2xl mx-auto text-center py-16">
              <div className="bg-white rounded-xl shadow-lg p-12">
                <div className="text-6xl mb-6">🔒</div>
                <h2 className="text-3xl font-bold text-gray-800 mb-4">Login Required</h2>
                <p className="text-gray-600 mb-8">
                  Please login to view your transaction history.
                </p>
                <button
                  onClick={() => setActiveTab("login")}
                  className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-full hover:from-indigo-700 hover:to-indigo-600 transition-all transform hover:scale-105 font-semibold shadow-lg"
                >
                  Login / Sign Up
                </button>
              </div>
            </div>
          )
        )}
      </main>

      {/* Bottom Navigation - Mobile Only */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg md:hidden z-40">
        <div className="flex justify-around py-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex flex-col items-center gap-1 px-3 py-2 ${
              activeTab === "dashboard" ? "text-indigo-600" : "text-gray-600"
            }`}
          >
            <span className="text-2xl">📊</span>
            <span className="text-xs font-medium">Dashboard</span>
          </button>
          <button
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center gap-1 px-3 py-2 ${
              activeTab === "home" ? "text-indigo-600" : "text-gray-600"
            }`}
          >
            <span className="text-2xl">🏠</span>
            <span className="text-xs font-medium">Home</span>
          </button>
          <button
            onClick={() => setActiveTab("contacts")}
            className={`flex flex-col items-center gap-1 px-3 py-2 ${
              activeTab === "contacts" ? "text-indigo-600" : "text-gray-600"
            }`}
          >
            <span className="text-2xl">📇</span>
            <span className="text-xs font-medium">Contacts</span>
          </button>
          <button
            onClick={() => setActiveTab("transactions")}
            className={`flex flex-col items-center gap-1 px-3 py-2 ${
              activeTab === "transactions" ? "text-indigo-600" : "text-gray-600"
            }`}
          >
            <span className="text-2xl">📈</span>
            <span className="text-xs font-medium">History</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
