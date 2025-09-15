const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  mobile: { type: String, required: true },
  password: { type: String, required: true }, // (Tip: hash with bcrypt in production)
  joined: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", userSchema);
