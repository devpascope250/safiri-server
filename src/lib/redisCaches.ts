import { createClient } from 'redis';
import * as turf from '@turf/turf'; // Import the Turf library for geospatial calculations
// import { Client } from '@googlemaps/google-maps-services-js';
import { Client, TravelMode, DirectionsResponse } from '@googlemaps/google-maps-services-js';

type CacheOptions = {
  ttl?: number; // Time-to-live in seconds (default: 86400 = 1 day)
};

// Define your Redis namespaces
export const REDIS_NAMESPACES = {
  location: {
    riders: 'location:riders'
  }
};

type TransportMode = 'motorcycle' | 'taxi' | 'driving' | 'walking' | 'bicycling';

const DEFAULT_MODE: TransportMode = 'taxi'; 

interface RiderLocation {
  member: string;
  distance: number; // km
  eta?: {
    motorcycle?: number; // minutes
    taxi?: number;
    driving?: number;
    walking?: number;
    bicycling?: number;
  };
  coordinates: {
    longitude: number;
    latitude: number;
  };
}

const mapsClient = new Client({});

interface RiderLocationWithTime extends RiderLocation {
  estimatedTime?: {
    driving?: number; // minutes
    walking?: number;
    bicycling?: number;
  };
}

class RedisCache {
  private client: ReturnType<typeof createClient>;
  private static instance: RedisCache;
  private readonly DEFAULT_TTL = 86400; // 24 hours in seconds

  private constructor() {
    this.client = createClient({
      url: process.env.NEXT_REDIS_URL || 'redis://localhost:6379'
    });
    this.setupEventListeners();
  }

  public static getInstance(): RedisCache {
    if (!RedisCache.instance) {
      RedisCache.instance = new RedisCache();
    }
    return RedisCache.instance;
  }

  private setupEventListeners() {
    this.client.on('error', (err) => console.error('Redis error:', err));
    this.client.on('connect', () => console.log('Redis connected'));
    this.client.on('ready', () => console.log('Redis ready'));
    this.client.on('reconnecting', () => console.log('Redis reconnecting'));
  }

  public async connect(): Promise<void> {
    if (!this.client.isOpen) {
      await this.client.connect();
    }
  }

  // Simplified CRUD operations with default TTL
  public async save(
    namespace: string,
    key: string,
    value: any,
    options?: CacheOptions
  ): Promise<boolean> {
    try {
      await this.connect();
      const fullKey = `${namespace}:${key}`;
      const serialized = JSON.stringify(value);
      const ttl = options?.ttl ?? this.DEFAULT_TTL;

      await this.client.setEx(fullKey, ttl, serialized);
      return true;
    } catch (err) {
      console.error('Cache save error:', err);
      return false;
    }
  }

  public async get<T>(namespace: string, key: string): Promise<T | null> {
    try {
      await this.connect();
      const fullKey = `${namespace}:${key}`;
      const data = await this.client.get(fullKey);
      return data ? JSON.parse(data) : null;
    } catch (err) {
      console.error('Cache get error:', err);
      return null;
    }
  }

  public async delete(namespace: string, key?: string): Promise<boolean> {
    try {
      await this.connect();

      if (key) {
        // Delete specific key
        const fullKey = `${namespace}:${key}`;
        return (await this.client.del(fullKey)) > 0;
      } else {
        // Delete all keys in namespace
        const keys = await this.client.keys(`${namespace}:*`);
        if (keys.length === 0) return false;
        return (await this.client.del(keys)) > 0;
      }
    } catch (err) {
      console.error('Cache delete error:', err);
      return false;
    }
  }

  public async flush(): Promise<boolean> {
    try {
      await this.connect();
      await this.client.flushAll();
      return true;
    } catch (err) {
      console.error('Cache flush error:', err);
      return false;
    }
  }

  public async healthCheck(): Promise<boolean> {
    try {
      await this.connect();
      return await this.client.ping() === 'PONG';
    } catch (err) {
      return false;
    }
  }

  public async geoAddRiderLocation(riderId: string, longitude: number, latitude: number): Promise<number> {
    try {
      await this.connect();
      return await this.client.geoAdd(REDIS_NAMESPACES.location.riders, {
        longitude: longitude,
        latitude: latitude,
        member: riderId
      });
    } catch (err) {
      console.error('Geo add rider location error:', err);
      throw err;
    }
  }
  public async existRiderLocation(riderId: string): Promise<boolean> {
    try {
      await this.connect();
      return await this.client.zScore(REDIS_NAMESPACES.location.riders, riderId) !== null;
    } catch (err) {
      console.error('Exist rider location error:', err);
      throw err;
    }
  }


 private async getTravelTime(
  origin: [number, number],
  destination: [number, number],
  mode: TransportMode
): Promise<number> {
  // Map your custom modes to standard ones
  const modeMap: Record<TransportMode, TravelMode> = {
    motorcycle: TravelMode.driving,
    taxi: TravelMode.driving,
    driving: TravelMode.driving,
    walking: TravelMode.walking,
    bicycling: TravelMode.bicycling
  };

  // Adjust speeds for your custom modes
  const speedMap: Record<TransportMode, number> = {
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
      
      const duration = response.data.routes?.[0]?.legs?.[0]?.duration?.value;
      if (duration) return duration / 60;
    } catch (error) {
      console.error('Google Maps API error:', error);
    }
  }

  // Fallback calculation
  const distanceKm = turf.distance(
    turf.point(origin),
    turf.point(destination),
    { units: 'kilometers' }
  );
  
  return (distanceKm / speedMap[mode]) * 60;
}




public async findNearbyRiders(
  longitude: number,
  latitude: number,
  radiusKm = 2,
  sortClosestFirst = true,
  modes: TransportMode[] = [DEFAULT_MODE] // Accept multiple modes
): Promise<RiderLocation[]> {
  await this.connect();

  // 1. Get approximate matches from Redis
  const rawResults = await this.client.sendCommand([
    'GEOSEARCH',
    REDIS_NAMESPACES.location.riders,
    'FROMLONLAT',
    longitude.toString(),
    latitude.toString(),
    'BYRADIUS',
    (radiusKm * 1.2).toString(),
    'km',
    'WITHCOORD'
  ]) as Array<[string, [string, string]]>;

  // 2. Process results
  const origin = turf.point([longitude, latitude]);
  
  const results = await Promise.all(
    rawResults.map(async ([member, [lon, lat]]) => {
      const riderLon = parseFloat(lon);
      const riderLat = parseFloat(lat);
      const destination = turf.point([riderLon, riderLat]);

      const preciseDistance = turf.distance(origin, destination, {
        units: 'kilometers'
      });

      const rider: RiderLocation = {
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
            rider.eta![mode] = await this.getTravelTime(
              [longitude, latitude],
              [riderLon, riderLat],
              mode
            );
          } catch (error) {
            console.error(`Failed to get ${mode} ETA for ${member}:`, error);
          }
        }));
      }

      return rider;
    })
  );

  // 3. Filter and sort
  return results
    .filter(rider => rider.distance <= radiusKm)
    .sort((a, b) => sortClosestFirst
      ? a.distance - b.distance
      : b.distance - a.distance
    );
}


 /**
 * Calculate precise distance and ETA using Turf.js and Google Maps API
 */
public async calculateExactDistance(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  modes: TransportMode[] = [DEFAULT_MODE] // Accept multiple modes
): Promise<{
  distance: number; // km
  eta?: {
    motorcycle?: number; // minutes
    taxi?: number;
    driving?: number;
    walking?: number;
    bicycling?: number;
  };
}> {
  // Calculate distance
  const distance = turf.distance(
    turf.point([origin.lng, origin.lat]),
    turf.point([destination.lng, destination.lat]),
    { units: 'kilometers' }
  );

  // Initialize result object
  const result: {
    distance: number;
    eta?: Record<string, number>;
  } = { distance };

  // Calculate ETAs if modes are specified
  if (modes.length > 0) {
    result.eta = {};

    await Promise.all(modes.map(async (mode) => {
      try {
        result.eta![mode] = await this.getTravelTime(
          [origin.lng, origin.lat],
          [destination.lng, destination.lat],
          mode
        );
      } catch (error) {
        console.error(`Failed to calculate ${mode} ETA:`, error);
      }
    }));
  }

  return result;
}

  public async removeRiderLocation(riderId: string): Promise<number> {
    try {
      await this.connect();
      return await this.client.zRem(REDIS_NAMESPACES.location.riders, riderId);
    } catch (err) {
      console.error('Remove rider location error:', err);
      throw err;
    }
  }

  // get all riders location
  public async getAllRidersLocation(): Promise<RiderLocation[]> {
    try {
      await this.connect();

      // 1. Get all member IDs
      const members = await this.client.zRange(
        REDIS_NAMESPACES.location.riders,
        0,
        -1
      );

      // 2. Get their actual coordinates using GEOPOS
      const coordinates = await this.client.sendCommand([
        'GEOPOS',
        REDIS_NAMESPACES.location.riders,
        ...members
      ]) as Array<[string, string] | null>;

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
    } catch (err) {
      console.error('Get all riders location error:', err);
      throw err;
    }
  }

  public async disconnect(): Promise<void> {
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

export default cache;