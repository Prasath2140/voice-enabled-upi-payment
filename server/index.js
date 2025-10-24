const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { readDB, writeDB } = require('./lib/db');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Initialize DB if missing keys
function ensureDB() {
  const db = readDB();
  db.balance = typeof db.balance === 'number' ? db.balance : 5000;
  db.contacts = Array.isArray(db.contacts) ? db.contacts : [
    { name: 'Ramesh', mobile: '9999999999', upi: 'ramesh@upi' },
    { name: 'Sita', mobile: '8888888888', upi: 'sita@upi' },
  ];
  db.transactions = Array.isArray(db.transactions) ? db.transactions : [];
  writeDB(db);
  return db;
}

app.get('/api/getBalance', (req, res) => {
  const db = ensureDB();
  res.json({ balance: db.balance });
});

app.get('/api/getTransactions', (req, res) => {
  const db = ensureDB();
  // Return latest first
  const tx = [...db.transactions].sort((a,b) => b.date - a.date);
  res.json({ transactions: tx });
});

app.get('/api/getContacts', (req, res) => {
  const db = ensureDB();
  res.json({ contacts: db.contacts });
});

app.post('/api/sendMoney', (req, res) => {
  const { amount, receiverName } = req.body || {};
  const amt = Number(amount);
  if (!amt || amt <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }
  const db = ensureDB();
  const contact = db.contacts.find(
    c => c.name.toLowerCase() === String(receiverName || '').toLowerCase()
  );
  if (!contact) {
    return res.status(404).json({ error: 'Receiver not found in contacts' });
  }
  if (db.balance < amt) {
    return res.status(400).json({ error: 'Insufficient balance' });
  }
  db.balance -= amt;
  const tx = {
    id: Date.now(),
    sender: 'You',
    receiver: contact.name,
    amount: amt,
    date: Date.now(),
  };
  db.transactions.push(tx);
  writeDB(db);
  res.json({ success: true, balance: db.balance, transaction: tx });
});

app.post('/api/addContact', (req, res) => {
  const { name, mobile, upi } = req.body || {};
  if (!name || !mobile || !upi) {
    return res.status(400).json({ error: 'Name, mobile, and UPI are required' });
  }
  const db = ensureDB();
  const exists = db.contacts.find(c => c.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: 'Contact already exists' });
  }
  const newContact = { name, mobile, upi };
  db.contacts.push(newContact);
  writeDB(db);
  res.json({ success: true, contact: newContact });
});

app.delete('/api/deleteContact/:name', (req, res) => {
  const { name } = req.params;
  const db = ensureDB();
  const idx = db.contacts.findIndex(c => c.name.toLowerCase() === name.toLowerCase());
  if (idx === -1) {
    return res.status(404).json({ error: 'Contact not found' });
  }
  db.contacts.splice(idx, 1);
  writeDB(db);
  res.json({ success: true });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  ensureDB();
  console.log(`Server listening on http://localhost:${PORT}`);
});
