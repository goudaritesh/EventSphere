const mongoose = require('mongoose');

const inventoryLogSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: ['INITIAL_STOCK', 'ADD_SEATS', 'ADJUSTMENT'],
      default: 'ADD_SEATS',
    },
    quantity: {
      type: Number,
      required: true,
    },
    previousAvailableSeats: {
      type: Number,
      required: true,
      min: 0,
    },
    newAvailableSeats: {
      type: Number,
      required: true,
      min: 0,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

inventoryLogSchema.index({ event: 1, createdAt: -1 });
inventoryLogSchema.index({ createdAt: -1 });

const InventoryLog = mongoose.model('InventoryLog', inventoryLogSchema);

module.exports = InventoryLog;
