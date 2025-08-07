"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllUsers = exports.userLogin = void 0;
const prisma_1 = __importDefault(require("../utils/prisma"));
const userLogin = async (res, req) => {
    const { email, password } = req.body;
    const user = await prisma_1.default.user.findUnique({
        where: {
            email: email
        }
    });
};
exports.userLogin = userLogin;
const getAllUsers = async (req, res) => {
    const users = await prisma_1.default.user.findMany();
    res.json(users);
};
exports.getAllUsers = getAllUsers;
