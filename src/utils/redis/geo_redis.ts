import redisClient  from "../../lib/redisCaches";
// import { REDIS_NAMESPACES } from "./redis_namespaces";

async function geoAddRiderLocation(riderId: string, longitude: number, latitude: number) {
    return await redisClient.geoAddRiderLocation(riderId, longitude, latitude);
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

async function findNearbyRiders(
    longitude: number,
    latitude: number,
    radiusKm = 2,
    sortClosestFirst = true
) {
    return await redisClient.findNearbyRiders(longitude, latitude, radiusKm, sortClosestFirst);
}

async function removeRiderLocation(riderId: string) {
    return await redisClient.removeRiderLocation(riderId);
}

// remove rider location

export { geoAddRiderLocation, findNearbyRiders, removeRiderLocation }
