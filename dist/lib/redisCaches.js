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
exports.REDIS_NAMESPACES = void 0;
const redis_1 = require("redis");
const turf = __importStar(require("@turf/turf")); // Import the Turf library for geospatial calculations
// import { Client } from '@googlemaps/google-maps-services-js';
const google_maps_services_js_1 = require("@googlemaps/google-maps-services-js");
// Define your Redis namespaces
exports.REDIS_NAMESPACES = {
    location: {
        riders: 'location:riders'
    }
};
const DEFAULT_MODE = 'taxi';
const mapsClient = new google_maps_services_js_1.Client({});
class RedisCache {
    constructor() {
        this.DEFAULT_TTL = 86400; // 24 hours in seconds
        this.client = (0, redis_1.createClient)({
            url: process.env.NEXT_REDIS_URL || 'redis://localhost:6379'
        });
        this.setupEventListeners();
    }
    static getInstance() {
        if (!RedisCache.instance) {
            RedisCache.instance = new RedisCache();
        }
        return RedisCache.instance;
    }
    setupEventListeners() {
        this.client.on('error', (err) => console.error('Redis error:', err));
        this.client.on('connect', () => console.log('Redis connected'));
        this.client.on('ready', () => console.log('Redis ready'));
        this.client.on('reconnecting', () => console.log('Redis reconnecting'));
    }
    async connect() {
        if (!this.client.isOpen) {
            await this.client.connect();
        }
    }
    // Simplified CRUD operations with default TTL
    async save(namespace, key, value, options) {
        var _a;
        try {
            await this.connect();
            const fullKey = `${namespace}:${key}`;
            const serialized = JSON.stringify(value);
            const ttl = (_a = options === null || options === void 0 ? void 0 : options.ttl) !== null && _a !== void 0 ? _a : this.DEFAULT_TTL;
            await this.client.setEx(fullKey, ttl, serialized);
            return true;
        }
        catch (err) {
            console.error('Cache save error:', err);
            return false;
        }
    }
    async get(namespace, key) {
        try {
            await this.connect();
            const fullKey = `${namespace}:${key}`;
            const data = await this.client.get(fullKey);
            return data ? JSON.parse(data) : null;
        }
        catch (err) {
            console.error('Cache get error:', err);
            return null;
        }
    }
    async delete(namespace, key) {
        try {
            await this.connect();
            if (key) {
                // Delete specific key
                const fullKey = `${namespace}:${key}`;
                return (await this.client.del(fullKey)) > 0;
            }
            else {
                // Delete all keys in namespace
                const keys = await this.client.keys(`${namespace}:*`);
                if (keys.length === 0)
                    return false;
                return (await this.client.del(keys)) > 0;
            }
        }
        catch (err) {
            console.error('Cache delete error:', err);
            return false;
        }
    }
    async flush() {
        try {
            await this.connect();
            await this.client.flushAll();
            return true;
        }
        catch (err) {
            console.error('Cache flush error:', err);
            return false;
        }
    }
    async healthCheck() {
        try {
            await this.connect();
            return await this.client.ping() === 'PONG';
        }
        catch (err) {
            return false;
        }
    }
    async geoAddRiderLocation(riderId, longitude, latitude) {
        try {
            await this.connect();
            return await this.client.geoAdd(exports.REDIS_NAMESPACES.location.riders, {
                longitude: longitude,
                latitude: latitude,
                member: riderId
            });
        }
        catch (err) {
            console.error('Geo add rider location error:', err);
            throw err;
        }
    }
    async existRiderLocation(riderId) {
        try {
            await this.connect();
            return await this.client.zScore(exports.REDIS_NAMESPACES.location.riders, riderId) !== null;
        }
        catch (err) {
            console.error('Exist rider location error:', err);
            throw err;
        }
    }
    async getTravelTime(origin, destination, mode) {
        var _a, _b, _c, _d, _e;
        // Map your custom modes to standard ones
        const modeMap = {
            motorcycle: google_maps_services_js_1.TravelMode.driving,
            taxi: google_maps_services_js_1.TravelMode.driving,
            driving: google_maps_services_js_1.TravelMode.driving,
            walking: google_maps_services_js_1.TravelMode.walking,
            bicycling: google_maps_services_js_1.TravelMode.bicycling
        };
        // Adjust speeds for your custom modes
        const speedMap = {
            motorcycle: 40, // km/h (adjust based on your region)
            taxi: 30,
            driving: 30,
            walking: 5,
            bicycling: 15
        };
        // Try Google Maps first
        if (process.env.GOOGLE_MAPS_API_KEY) {
            try {
                const response = await mapsClient.directions({
                    params: {
                        origin: origin.join(','),
                        destination: destination.join(','),
                        mode: modeMap[mode],
                        key: process.env.GOOGLE_MAPS_API_KEY,
                    },
                });
                const duration = (_e = (_d = (_c = (_b = (_a = response.data.routes) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.legs) === null || _c === void 0 ? void 0 : _c[0]) === null || _d === void 0 ? void 0 : _d.duration) === null || _e === void 0 ? void 0 : _e.value;
                if (duration)
                    return duration / 60;
            }
            catch (error) {
                console.error('Google Maps API error:', error);
            }
        }
        // Fallback calculation
        const distanceKm = turf.distance(turf.point(origin), turf.point(destination), { units: 'kilometers' });
        return (distanceKm / speedMap[mode]) * 60;
    }
    async findNearbyRiders(longitude, latitude, radiusKm = 2, sortClosestFirst = true, modes = [DEFAULT_MODE] // Accept multiple modes
    ) {
        await this.connect();
        // 1. Get approximate matches from Redis
        const rawResults = await this.client.sendCommand([
            'GEOSEARCH',
            exports.REDIS_NAMESPACES.location.riders,
            'FROMLONLAT',
            longitude.toString(),
            latitude.toString(),
            'BYRADIUS',
            (radiusKm * 1.2).toString(),
            'km',
            'WITHCOORD'
        ]);
        // 2. Process results
        const origin = turf.point([longitude, latitude]);
        const results = await Promise.all(rawResults.map(async ([member, [lon, lat]]) => {
            const riderLon = parseFloat(lon);
            const riderLat = parseFloat(lat);
            const destination = turf.point([riderLon, riderLat]);
            const preciseDistance = turf.distance(origin, destination, {
                units: 'kilometers'
            });
            const rider = {
                member,
                distance: preciseDistance,
                coordinates: {
                    longitude: riderLon,
                    latitude: riderLat
                }
            };
            // Calculate ETAs for requested modes
            if (modes.length > 0 && preciseDistance <= radiusKm) {
                rider.eta = {};
                await Promise.all(modes.map(async (mode) => {
                    try {
                        rider.eta[mode] = await this.getTravelTime([longitude, latitude], [riderLon, riderLat], mode);
                    }
                    catch (error) {
                        console.error(`Failed to get ${mode} ETA for ${member}:`, error);
                    }
                }));
            }
            return rider;
        }));
        // 3. Filter and sort
        return results
            .filter(rider => rider.distance <= radiusKm)
            .sort((a, b) => sortClosestFirst
            ? a.distance - b.distance
            : b.distance - a.distance);
    }
    /**
    * Calculate precise distance and ETA using Turf.js and Google Maps API
    */
    async calculateExactDistance(origin, destination, modes = [DEFAULT_MODE] // Accept multiple modes
    ) {
        // Calculate distance
        const distance = turf.distance(turf.point([origin.lng, origin.lat]), turf.point([destination.lng, destination.lat]), { units: 'kilometers' });
        // Initialize result object
        const result = { distance };
        // Calculate ETAs if modes are specified
        if (modes.length > 0) {
            result.eta = {};
            await Promise.all(modes.map(async (mode) => {
                try {
                    result.eta[mode] = await this.getTravelTime([origin.lng, origin.lat], [destination.lng, destination.lat], mode);
                }
                catch (error) {
                    console.error(`Failed to calculate ${mode} ETA:`, error);
                }
            }));
        }
        return result;
    }
    async removeRiderLocation(riderId) {
        try {
            await this.connect();
            return await this.client.zRem(exports.REDIS_NAMESPACES.location.riders, riderId);
        }
        catch (err) {
            console.error('Remove rider location error:', err);
            throw err;
        }
    }
    // get all riders location
    async getAllRidersLocation() {
        try {
            await this.connect();
            // 1. Get all member IDs
            const members = await this.client.zRange(exports.REDIS_NAMESPACES.location.riders, 0, -1);
            // 2. Get their actual coordinates using GEOPOS
            const coordinates = await this.client.sendCommand([
                'GEOPOS',
                exports.REDIS_NAMESPACES.location.riders,
                ...members
            ]);
            return members.map((member, index) => {
                const coord = coordinates[index];
                return {
                    member,
                    distance: 0,
                    coordinates: {
                        longitude: coord ? parseFloat(coord[0]) : 0,
                        latitude: coord ? parseFloat(coord[1]) : 0
                    }
                };
            });
        }
        catch (err) {
            console.error('Get all riders location error:', err);
            throw err;
        }
    }
    async disconnect() {
        if (this.client.isOpen) {
            await this.client.quit();
        }
    }
}
// Singleton instance with graceful shutdown
const cache = RedisCache.getInstance();
process.on('SIGINT', async () => {
    await cache.disconnect();
    process.exit(0);
});
process.on('SIGTERM', async () => {
    await cache.disconnect();
    process.exit(0);
});
exports.default = cache;
