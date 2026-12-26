"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyOtp = exports.initiatePayment = exports.generatePaymentOtp = void 0;
const flutterwave_node_v3_1 = __importDefault(require("flutterwave-node-v3"));
const prisma_1 = require("../lib/prisma");
const otp_1 = require("../lib/otp");
const flw = new flutterwave_node_v3_1.default(process.env.FLUTTERWAVE_PUBLIC_KEY, process.env.FLUTTERWAVE_SECRET_KEY);
// ----------------- Generate OTP -----------------
const generatePaymentOtp = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { bookingId } = req.body;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ message: "User not authenticated." });
        const booking = yield prisma_1.prisma.booking.findUnique({
            where: { id: bookingId },
        });
        if (!booking)
            return res.status(404).json({ message: "Booking not found." });
        if (booking.renterId !== userId)
            return res
                .status(403)
                .json({ message: "You are not authorized to pay for this booking." });
        const otp = (0, otp_1.generateOtp)();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity
        yield prisma_1.prisma.paymentOtp.upsert({
            where: { bookingId },
            update: { otp, expiresAt },
            create: { bookingId, otp, expiresAt },
        });
        return res.status(200).json({
            message: "Payment OTP generated.",
            data: { otp },
        });
    }
    catch (error) {
        console.error("Error generating OTP:", error.message);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.generatePaymentOtp = generatePaymentOtp;
// ----------------- Initiate Payment -----------------
const initiatePayment = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e;
    try {
        const { bookingId, phone_number, full_name, email } = req.body;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId)
            return res.status(401).json({ message: "User not authenticated." });
        const booking = yield prisma_1.prisma.booking.findUnique({
            where: { id: bookingId },
        });
        if (!booking)
            return res.status(404).json({ message: "Booking not found." });
        if (booking.renterId !== userId)
            return res
                .status(403)
                .json({ message: "You are not authorized to pay for this booking." });
        // Flutterwave payment payload
        const payload = {
            tx_ref: `rentals-ug-${Date.now()}-${booking.id}`,
            amount: booking.totalPrice.toString(),
            currency: "UGX",
            network: "MTN",
            fullname: full_name,
            phone_number,
            email,
            redirect_url: process.env.FLUTTERWAVE_REDIRECT_URL,
        };
        const response = yield flw.MobileMoney.uganda(payload);
        if (response.status === "success" &&
            ((_c = (_b = response.meta) === null || _b === void 0 ? void 0 : _b.authorization) === null || _c === void 0 ? void 0 : _c.redirect)) {
            yield prisma_1.prisma.booking.update({
                where: { id: booking.id },
                data: {
                    paymentStatus: "PENDING",
                    transactionId: ((_d = response.data) === null || _d === void 0 ? void 0 : _d.flw_ref) || ((_e = response.data) === null || _e === void 0 ? void 0 : _e.id),
                },
            });
            return res.status(200).json({
                message: "Payment initiated. Complete on your phone.",
                data: { link: response.meta.authorization.redirect },
            });
        }
        return res
            .status(400)
            .json({ message: "Payment initiation failed.", error: response.message });
    }
    catch (error) {
        console.error("Error initiating payment:", error.message);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.initiatePayment = initiatePayment;
// ----------------- Verify OTP -----------------
const verifyOtp = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { bookingId, otp } = req.body;
        const record = yield prisma_1.prisma.paymentOtp.findUnique({ where: { bookingId } });
        if (!record)
            return res.status(404).json({ message: "OTP not found." });
        if (record.expiresAt < new Date())
            return res.status(400).json({ message: "OTP expired." });
        if (record.otp !== otp)
            return res.status(400).json({ message: "Invalid OTP." });
        yield prisma_1.prisma.booking.update({
            where: { id: bookingId },
            data: { paymentStatus: "PAID" },
        });
        yield prisma_1.prisma.paymentOtp.delete({ where: { bookingId } });
        return res
            .status(200)
            .json({ success: true, message: "Payment verified successfully." });
    }
    catch (error) {
        console.error("OTP verification error:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.verifyOtp = verifyOtp;
