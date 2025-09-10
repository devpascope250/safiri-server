import { Client } from '@googlemaps/google-maps-services-js';
import * as turf from '@turf/turf';

export class DistanceService {
  private googleMapsClient: Client;
  private useGoogleMaps: boolean;

  constructor(apiKey?: string) {
    this.googleMapsClient = new Client({});
    this.useGoogleMaps = !!apiKey;
  }

  async getDrivingDistance(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number }
  ) {
    if (this.useGoogleMaps) {
      try {
        const response = await this.googleMapsClient.distancematrix({
          params: {
            origins: [`${origin.lat},${origin.lng}`],
            destinations: [`${destination.lat},${destination.lng}`],
            key: process.env.GOOGLE_MAPS_API_KEY!
          }
        });
        return response.data.rows[0].elements[0].distance.value / 1000; // Convert to km
      } catch (error) {
        console.error('Google Maps API failed, falling back to Turf', error);
      }
    }

    // Fallback to Turf.js calculation
    return turf.distance(
      turf.point([origin.lng, origin.lat]),
      turf.point([destination.lng, destination.lat]),
      { units: 'kilometers' }
    );
  }
}

// Singleton instance
export const distanceService = new DistanceService(process.env.GOOGLE_MAPS_API_KEY);