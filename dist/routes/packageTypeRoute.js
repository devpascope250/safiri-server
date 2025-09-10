"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const packageTypeController = __importStar(require("../controllers/packageTypeController"));
const authMiddleware_1 = require("../middlewares/authMiddleware");
const packageTypeRoute = (0, express_1.default)();
// packageTypeRoute.use(authMiddleware);
packageTypeRoute.get('/package-types/active', packageTypeController.getAllPackageType);
packageTypeRoute.get('/package-types/admin', packageTypeController.getAllPackageTypeAdmin);
// create new package type
packageTypeRoute.post('/package-type', (0, authMiddleware_1.authMiddleware)(['ADMIN']), packageTypeController.createPackageType);
// update package type
packageTypeRoute.put('/package-type/:id', (0, authMiddleware_1.authMiddleware)(['ADMIN']), packageTypeController.updatePackageType);
// delete package type
packageTypeRoute.delete('/package-type', (0, authMiddleware_1.authMiddleware)(['ADMIN']), packageTypeController.deletePackageType);
// get all package-type-by-order
packageTypeRoute.get('/package-type-by-order/pricing-rule/:id', packageTypeController.getAllPackageTypeByOrder);
exports.default = packageTypeRoute;
