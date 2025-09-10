"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.geoAddRiderLocation = geoAddRiderLocation;
exports.findNearbyRiders = findNearbyRiders;
exports.removeRiderLocation = removeRiderLocation;
const redisCaches_1 = __importDefault(require("../../lib/redisCaches"));
// import { REDIS_NAMESPACES } from "./redis_namespaces";
async function geoAddRiderLocation(riderId, longitude, latitude) {
    return await redisCaches_1.default.geoAddRiderLocation(riderId, longitude, latitude);
}
// // find nearby riders
// interface RiderLocation {
//     member: string;
//     distance: number;
//     coordinates: {
//         longitude: number;
//         latitude: number;
//     };
// }
async function findNearbyRiders(longitude, latitude, radiusKm = 2, sortClosestFirst = true) {
    return await redisCaches_1.default.findNearbyRiders(longitude, latitude, radiusKm, sortClosestFirst);
}
async function removeRiderLocation(riderId) {
    return await redisCaches_1.default.removeRiderLocation(riderId);
}
