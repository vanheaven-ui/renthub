"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitBookingStatusUpdate = void 0;
const socket_1 = require("../socket");
const emitBookingStatusUpdate = (renterId, bookingId, status) => {
    if (!socket_1.io)
        return;
    socket_1.io.to(renterId).emit("bookingStatusUpdated", { bookingId, status });
};
exports.emitBookingStatusUpdate = emitBookingStatusUpdate;
