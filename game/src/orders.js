// orders.js — the village order book: 20 orders a year, five pinned to the board each
// season. A named villager wants a named crop by a named day and pays over the odds
// for it, so the basket is never just "sell everything" — it is a promise to keep.

import { CROPS, CROP_BY_ID } from "./crops.js";

export const ORDERS_AT_A_GLANCE = "20 village orders a year · 5 a season · named buyers, deadlines, premium pay";

export const ORDERS_PER_SEASON = 5;
export const ORDERS_PER_YEAR = ORDERS_PER_SEASON * 4;

// The villagers who pin orders to the board, and what each kitchen reaches for first.
const ORDER_CUSTOMERS = [
  { name: "Mrs Hartley", wants: "wheat" },
  { name: "The Crown Inn", wants: "tomato" },
  { name: "Miss Bell", wants: "lavender" },
  { name: "The village school", wants: "pumpkin" },
  { name: "Widow Pru", wants: "strawberry" },
  { name: "Ada the greengrocer", wants: "radish" },
  { name: "Old Ned", wants: "onion" },
  { name: "Miss Lark", wants: "melon" },
  { name: "Tom the shepherd", wants: "cabbage" },
  { name: "The vicarage cook", wants: "carrot" },
];

/**
 * One season's order board: five orders with a buyer, a crop, a quantity, a
 * deadline day and a premium. Orders are filled from the harvest basket,
 * missed orders fall off the board at dawn after their deadline, and the
 * year ledger counts every filled order toward the 20-order year.
 */
export class OrderBook {
  constructor(rand) {
    this.rand = rand;
    this.board = [];        // this season's five orders
    this.filledThisYear = 0;
    this.missedThisYear = 0;
  }

  /** Pin a fresh board of five orders for a season. Deadlines spread across the 14 days. */
  pinSeason(season) {
    const customers = [...ORDER_CUSTOMERS];
    // shuffle with the garden's own dice so every garden's board differs
    for (let i = customers.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [customers[i], customers[j]] = [customers[j], customers[i]];
    }
    const deadlines = [5, 8, 10, 12, 14];
    this.board = customers.slice(0, ORDERS_PER_SEASON).map((customer, i) => {
      const crop = CROP_BY_ID[customer.wants] || CROPS[0];
      const qty = 2 + Math.floor(this.rand() * 3); // 2..4
      const premiumEach = Math.round(crop.sell * 1.8);
      return {
        id: `${season}-${i}`,
        customer: customer.name,
        cropId: crop.id,
        qty,
        payEach: premiumEach,
        payTotal: premiumEach * qty,
        deadlineDay: deadlines[i],
        status: "open", // open | filled | missed
      };
    });
    return this.board;
  }

  /** Orders still waiting on the board. */
  open() {
    return this.board.filter((o) => o.status === "open");
  }

  /** Can the basket fill this order right now? */
  fillable(order, basket) {
    return order.status === "open" && (basket[order.cropId] || 0) >= order.qty;
  }

  /**
   * Fill an order from the basket. Returns { ok, message, paid, delivered }
   * and takes the crops out of the basket when it succeeds.
   */
  fill(orderId, basket) {
    const order = this.board.find((o) => o.id === orderId);
    if (!order || order.status !== "open") return { ok: false, message: "That order is no longer on the board.", paid: 0, delivered: 0 };
    const crop = CROP_BY_ID[order.cropId];
    if ((basket[order.cropId] || 0) < order.qty) {
      return { ok: false, message: `${order.customer} wants ${order.qty} × ${crop.name} — the basket holds ${basket[order.cropId] || 0}.`, paid: 0, delivered: 0 };
    }
    basket[order.cropId] -= order.qty;
    order.status = "filled";
    this.filledThisYear += 1;
    return {
      ok: true,
      message: `Order filled: ${order.qty} × ${crop.name} to ${order.customer} for £${order.payTotal}.`,
      paid: order.payTotal,
      delivered: order.qty,
    };
  }

  /** Dawn housekeeping: open orders past their deadline fall off the board. Returns their names. */
  expire(day) {
    const missed = [];
    for (const order of this.board) {
      if (order.status === "open" && day > order.deadlineDay) {
        order.status = "missed";
        this.missedThisYear += 1;
        missed.push(order.customer);
      }
    }
    return missed;
  }

  /** Board rows for the panel: buyer, crop, quantity, pay, days left, and state. */
  rows(day, basket) {
    return this.board.map((order) => {
      const crop = CROP_BY_ID[order.cropId];
      const daysLeft = Math.max(0, order.deadlineDay - day + 1);
      return {
        id: order.id,
        customer: order.customer,
        cropName: crop.name,
        colour: crop.colour,
        qty: order.qty,
        have: basket[order.cropId] || 0,
        payTotal: order.payTotal,
        daysLeft,
        status: order.status,
        fillable: this.fillable(order, basket),
      };
    });
  }

  /** The year's order ledger as one line: filled of 20, missed, still open. */
  ledgerText() {
    return `Village orders: ${this.filledThisYear}/${ORDERS_PER_YEAR} filled this year · ${this.missedThisYear} missed`;
  }
}
