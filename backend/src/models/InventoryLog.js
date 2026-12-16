import mongoose from 'mongoose';
import { INVENTORY_REASONS } from '../utils/constants.js';

const inventoryLogSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    changeAmount: {
      type: Number,
      required: true,
      validate: {
        validator: (val) => Number.isInteger(val) && val !== 0,
        message: 'changeAmount must be a non-zero integer',
      },
    },
    previousStock: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'previousStock must be an integer',
      },
    },
    newStock: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'newStock must be an integer',
      },
    },
    reason: {
      type: String,
      required: true,
      enum: Object.values(INVENTORY_REASONS),
    },
    referenceId: {
      type: String,
      default: '',
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const InventoryLog = mongoose.model('InventoryLog', inventoryLogSchema);
