# Security Specification — RotaViva GPS Firestore

## 1. Data Invariants
- `/users/{userId}/savedPlaces/{placeId}` strictly belongs to `userId` (`ownerId == userId == request.auth.uid`), accessible only to that verified user.
- `/users/{userId}/customRoads/{roadId}` strictly belongs to `userId` (`ownerId == userId == request.auth.uid`), accessible only to that verified user.
- `/customRoads/{roadId}` holds shared community roads (`isPublic == true`, optional boolean `oneWay` for 1-way vs 2-way direction, optional boolean `isRealistic` for realistic asphalt + curb + lane marking rendering) with no PII (`creatorName` short display string only). Readable by all users (`existing().isPublic == true`), creatable only by verified authenticated users with `ownerId == request.auth.uid`, and updatable/deletable only by the creator (`existing().ownerId == request.auth.uid`).
- `/publicPlaces/{placeId}` holds shared community places (`isPublic == true`, categories: `restaurant`, `hospital`, `dealership`, `fast_food`, `pharmacy`, `gas_station`, `supermarket`, `hotel`, `school`, `shopping`, `parking`, `plaza`, `other`) with no PII (`creatorName` short display string only). Readable by all users (`existing().isPublic == true`), creatable only by verified authenticated users with `ownerId == request.auth.uid`, and updatable/deletable only by the creator (`existing().ownerId == request.auth.uid`).
- `/mapRegions/{regionId}` holds shared community geographic regions (`isPublic == true`, regionTypes: `neighborhood`, `city`, `state`, `country`) with no PII (`creatorName` short display string only). Readable by all users (`existing().isPublic == true`), creatable only by verified authenticated users with `ownerId == request.auth.uid`, and updatable/deletable only by the creator (`existing().ownerId == request.auth.uid`).
- `/mapBuildings/{buildingId}` holds shared community 3D buildings (`isPublic == true`, buildingTypes: `house`, `pharmacy`, `industrial`, `hospital`, `gas_station`, `school`, `supermarket`, `church`, `restaurant`, `stadium`, `commercial`, `residential`, `tower`, `mall`, strict width/depth/height/rotation bounds and hex color `#RRGGBB`) with no PII (`creatorName` short display string only). Readable by all users (`existing().isPublic == true`), creatable only by verified authenticated users with `ownerId == request.auth.uid`, and updatable/deletable only by the creator (`existing().ownerId == request.auth.uid`).
- `/mapWaterways/{waterwayId}` holds shared community rivers, lakes, and streams (`isPublic == true`, waterTypes: `river`, `lake`, `stream`, strict `widthMeters` 2..5000, `pointsJson` <= 32000 chars, valid coordinates) with no PII (`creatorName` short display string only). Readable by all users (`existing().isPublic == true`), creatable only by verified authenticated users with `ownerId == request.auth.uid`, and updatable/deletable only by the creator (`existing().ownerId == request.auth.uid`).
- `/mapCrosswalks/{crosswalkId}` holds shared community pedestrian crosswalks (`isPublic == true`, `bearingDeg` 0..359, `widthMeters` 4..40, valid coordinates) with no PII (`creatorName` short display string only). Readable by all users (`existing().isPublic == true`), creatable only by verified authenticated users with `ownerId == request.auth.uid`, and updatable/deletable only by the creator (`existing().ownerId == request.auth.uid`).
- `/mapTolls/{tollId}` holds shared community 3D toll plazas (`isPublic == true`, `bearingDeg` 0..359, `widthMeters` 10..58, `lanesCount` 1..8, `feeAmount` 0..500, valid coordinates) with no PII (`creatorName` short display string only). Readable by all users (`existing().isPublic == true`), creatable only by verified authenticated users with `ownerId == request.auth.uid`, and updatable/deletable only by the creator (`existing().ownerId == request.auth.uid`).
- `/mapRoundabouts/{roundaboutId}` holds shared community 3D roundabouts (`isPublic == true`, `outerRadiusMeters` 10..48, `innerRadiusMeters` 3..34 `< outerRadiusMeters`, `lanesCount` 1..3, valid coordinates) with no PII (`creatorName` short display string only). Readable by all users (`existing().isPublic == true`), creatable only by verified authenticated users with `ownerId == request.auth.uid`, and updatable/deletable only by the creator (`existing().ownerId == request.auth.uid`).
- All document IDs and owner IDs must match `^[a-zA-Z0-9_\-]+$` (1–128 chars).
- `createdAt` is immutable (`== request.time` on create) and `updatedAt == request.time` on create/update.
- All strings, numbers, and geo coordinates have strict bounds; shadow/extra fields are rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create`/`update`/`delete` on `/customRoads/via_1` or `/users/uid1/savedPlaces/p1`.
2. Authenticated user `uid2` attempting `update` or `delete` on `/customRoads/via_1` owned by `uid1`.
3. Creating `/customRoads/via_1` with `ownerId: "uid2"` while signed in as `uid1` (identity spoofing).
4. Creating `/customRoads/via_1` with unverified email (`email_verified: false`).
5. Creating `/customRoads/bad..id` or ID > 128 chars.
6. Creating `/customRoads/via_1` with a shadow field (`isAdmin: true` or `email: "a@b.com"`).
7. Creating `/customRoads/via_1` with `isPublic: false` or missing `isPublic`.
8. Creating `/customRoads/via_1` with oversized `pointsJson` (> 32000 chars) or `name` (> 160 chars).
9. Creating `/customRoads/via_1` with invalid `roadType: "highway"` or `speedLimitKmh: 999`.
10. Creating `/customRoads/via_1` with out-of-range `centerLat: 190`.
11. Creating or updating `/customRoads/via_1` with forged `createdAt` or `updatedAt != request.time`.
12. Updating `ownerId`, `createdAt`, or `isPublic` on `/customRoads/via_1`.
