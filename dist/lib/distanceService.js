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
Object.defineProperty(exports, "__esModule", { value: true });
exports.distanceService = exports.DistanceService = void 0;
const google_maps_services_js_1 = require("@googlemaps/google-maps-services-js");
const turf = __importStar(require("@turf/turf"));
class DistanceService {
    constructor(apiKey) {
        this.googleMapsClient = new google_maps_services_js_1.Client({});
        this.useGoogleMaps = !!apiKey;
    }
    async getDrivingDistance(origin, destination) {
        if (this.useGoogleMaps) {
            try {
                const response = await this.googleMapsClient.distancematrix({
                    params: {
                        origins: [`${origin.lat},${origin.lng}`],
                        destinations: [`${destination.lat},${destination.lng}`],
                        key: process.env.GOOGLE_MAPS_API_KEY
                    }
                });
                return response.data.rows[0].elements[0].distance.value / 1000; // Convert to km
            }
            catch (error) {
                console.error('Google Maps API failed, falling back to Turf', error);
            }
        }
        // Fallback to Turf.js calculation
        return turf.distance(turf.point([origin.lng, origin.lat]), turf.point([destination.lng, destination.lat]), { units: 'kilometers' });
    }
}
exports.DistanceService = DistanceService;
// Singleton instance
exports.distanceService = new DistanceService(process.env.GOOGLE_MAPS_API_KEY);
