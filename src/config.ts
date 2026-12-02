import type { EnvironmentConfig, VehicleConfig } from "./types";
import { clamp } from "./math";

/** Defaults taken from the spec examples. */
export const DEFAULT_ENV: EnvironmentConfig = {
  roadWidth: 3.72,
  houseWidth: 2.8,
  houseDepth: 10.0,
  garageDoorWidth: 2.6,
  drivewayDepth: 0.0,
  wallThickness: 0.16,
};

export const DEFAULT_VEHICLE: VehicleConfig = {
  vehicleLength: 4.2,
  vehicleWidth: 1.8,
  trackWidth: 1.54,
  tyreWidth: 0.22,
  tyreDiameter: 0.62,
  cornerRadius: 0.2,
  mirrorWidth: 0,
  mirrorsFolded: false,
  mirrorOffset: 2.3,
  mirrorLength: 0.18,
  wheelbase: 2.6,
  frontOverhang: 0.9,
  turningRadius: 5.2,
  turningRadiusReference: "outer-tyre",
  maxInnerSteeringAngle: 60,
  steeringRate: 25,
  steeringReturnRate: 40,
};

export interface VehiclePreset {
  id: string;
  label: string;
  config: VehicleConfig;
}

/** Published (or explicitly estimated) figures; the rest is derived below. */
type PresetSpec = Pick<VehicleConfig,
  "vehicleLength" | "vehicleWidth" | "wheelbase" | "frontOverhang" | "turningRadius"
  | "turningRadiusReference" | "steeringRate" | "steeringReturnRate">
  & Partial<Pick<VehicleConfig, "tyreWidth" | "tyreDiameter">>;

/**
 * Estimates used where a preset has no published figure. None of these are
 * measurements of a specific model; replace them in the panel if you measure.
 */
const ESTIMATE = {
  tyreWidth: 0.22,
  tyreDiameter: 0.62,
  /** Tyre outer face sits inside the body side (published tracks are ~1-3 cm narrower per side). */
  tyreInset: 0.02,
  /** Unfolded mirrors typically add about 0.2 m to the overall width of a small car. */
  mirrorSpan: 0.2,
  /** Plan-view bumper corner rounding of a modern small hatch / crossover. */
  cornerRadius: 0.2,
} as const;

/**
 * Turning-radius conventions. Japanese makers (Toyota, Honda, Suzuki, Mazda)
 * publish the radius traced by the CENTRE of the outer front tyre contact
 * patch. Treating it as the tyre edge makes the car turn ~10 cm too tight.
 * The convention for the VinFast, Hyundai and Kia figures is unconfirmed, so
 * they keep the conservative outer-tyre reading.
 */
const PRESET_SPECS: ReadonlyArray<{ id: string; label: string; config: PresetSpec }> = [
  {
    id: "fadil",
    label: "VinFast Fadil",
    config: {
      // 3676 x 1632, wheelbase 2385, min turning radius 5.0 m (VinFast).
      vehicleLength: 3.676,
      vehicleWidth: 1.632,
      wheelbase: 2.385,
      frontOverhang: 0.71,
      turningRadius: 5.0,
      turningRadiusReference: "outer-tyre",
      steeringRate: 40,
      steeringReturnRate: 40,
    },
  },
  {
    id: "i10",
    label: "Hyundai Grand i10",
    config: {
      // 3815 x 1680, wheelbase 2450, min turning radius 4.9 m.
      // Front/rear overhang 715 / 650 mm are PUBLISHED figures.
      vehicleLength: 3.815,
      vehicleWidth: 1.68,
      wheelbase: 2.45,
      frontOverhang: 0.715,
      turningRadius: 4.9,
      turningRadiusReference: "outer-tyre",
      steeringRate: 40,
      steeringReturnRate: 40,
    },
  },
  {
    id: "wigo",
    label: "Toyota Wigo",
    config: {
      // 3760 x 1665, wheelbase 2525, min turning radius 4.6 m (tyre centre).
      vehicleLength: 3.76,
      vehicleWidth: 1.665,
      wheelbase: 2.525,
      frontOverhang: 0.679,
      turningRadius: 4.6,
      turningRadiusReference: "wheel-centre",
      steeringRate: 40,
      steeringReturnRate: 40,
    },
  },
  {
    id: "brio",
    label: "Honda Brio",
    config: {
      // 3800 x 1680, wheelbase 2405, turning radius 4.6 m "at wheel centre".
      vehicleLength: 3.8,
      vehicleWidth: 1.68,
      wheelbase: 2.405,
      frontOverhang: 0.767,
      turningRadius: 4.6,
      turningRadiusReference: "wheel-centre",
      steeringRate: 40,
      steeringReturnRate: 40,
    },
  },
  {
    id: "mazda2",
    label: "Mazda2 Sport",
    config: {
      // 4080 x 1695, wheelbase 2570, min turning radius 4.7 m (tyre centre).
      vehicleLength: 4.08,
      vehicleWidth: 1.695,
      wheelbase: 2.57,
      frontOverhang: 0.831,
      turningRadius: 4.7,
      turningRadiusReference: "wheel-centre",
      steeringRate: 40,
      steeringReturnRate: 40,
    },
  },
  {
    id: "swift",
    label: "Suzuki Swift",
    config: {
      // 3860 x 1735, wheelbase 2450, min turning radius 4.8 m (tyre centre).
      vehicleLength: 3.86,
      vehicleWidth: 1.735,
      wheelbase: 2.45,
      frontOverhang: 0.775,
      turningRadius: 4.8,
      turningRadiusReference: "wheel-centre",
      steeringRate: 40,
      steeringReturnRate: 40,
    },
  },
  {
    id: "morning",
    label: "Kia morning",
    config: {
      vehicleLength: 3.595,
      vehicleWidth: 1.595,
      wheelbase: 2.4,
      frontOverhang: 0.7,
      turningRadius: 4.7,
      turningRadiusReference: "outer-tyre",
      steeringRate: 40,
      steeringReturnRate: 40,
    },
  },
  {
    id: "fronx",
    label: "Suzuki Fronx",
    config: {
      // Suzuki Vietnam: https://suzuki.com.vn/cars/fronx
      // 3995 x 1765 mm, wheelbase 2520 mm, min turning radius 4.8 m (tyre centre).
      vehicleLength: 3.995,
      vehicleWidth: 1.765,
      wheelbase: 2.52,
      // Estimated at 55% of total overhang, NOT a published measurement.
      frontOverhang: 0.811,
      turningRadius: 4.8,
      turningRadiusReference: "wheel-centre",
      // Published 195/60 R16: nominal diameter = rim + two sidewalls.
      tyreWidth: 0.195,
      tyreDiameter: 16 * 0.0254 + 2 * 0.195 * 0.60,
      steeringRate: 40,
      steeringReturnRate: 40,
    },
  },
];

/**
 * One-click vehicle geometries.
 *
 * Compact hatchbacks and crossovers. Unmeasured front overhangs are estimated
 * at 55% of the total overhang (`length - wheelbase`), which is the ratio the
 * Grand i10 actually has (715 / 1305 = 0.548). Adjust "Front overhang" in the
 * panel if you measure yours.
 */
export const VEHICLE_PRESETS: ReadonlyArray<VehiclePreset> = PRESET_SPECS.map((preset) => {
  const spec = preset.config;
  const tyreWidth = spec.tyreWidth ?? ESTIMATE.tyreWidth;
  return {
    ...preset,
    config: {
      ...spec,
      tyreWidth,
      tyreDiameter: spec.tyreDiameter ?? ESTIMATE.tyreDiameter,
      // Track, mirrors and corners are estimates, NOT verified specifications.
      trackWidth: spec.vehicleWidth - tyreWidth - 2 * ESTIMATE.tyreInset,
      cornerRadius: ESTIMATE.cornerRadius,
      mirrorWidth: spec.vehicleWidth + ESTIMATE.mirrorSpan,
      mirrorsFolded: false,
      mirrorOffset: spec.wheelbase - 0.3,
      mirrorLength: 0.18,
      maxInnerSteeringAngle: 60,
    },
  };
});

/** Global tuning constants for the prototype. */
export const SIM = {
  /**
   * Forward / reverse speed limits (m/s). About 5 km/h, the idle creep of an
   * automatic. Speed matters: the faster the car rolls while the wheel turns,
   * the longer (wider) the transition into the turn.
   */
  maxForwardSpeed: 1.5,
  maxReverseSpeed: 1.5,
  /** Speed (m/s) at which released steering self-centres at its full rate. */
  selfCentringFullSpeed: 1.5,
  /** Longitudinal accelerations (m/s^2). */
  forwardAccel: 2.4,
  reverseAccel: 1.8,
  /** Braking when the opposite direction is pressed while moving (m/s^2). */
  brakeDecel: 6.0,
  /** Passive deceleration while coasting (m/s^2). */
  coastDecel: 1.6,
  /** Steering bounds. Angles/rates are in degrees. */
  minSteeringRate: 0,
  maxSteeringRate: 720,
  /** Fixed physics timestep and frame clamp. */
  physicsDt: 1 / 120,
  maxFrameDt: 0.05,
  /** Camera limits (pixels per metre). */
  minZoom: 4,
  maxZoom: 320,
} as const;

function positive(value: number, fallback: number, min: number): number {
  return Number.isFinite(value) && value >= min ? value : fallback;
}

/** Clamp user input into a physically sensible environment configuration. */
export function sanitizeEnvironment(
  input: Partial<EnvironmentConfig>,
): EnvironmentConfig {
  const houseWidth = positive(
    input.houseWidth ?? DEFAULT_ENV.houseWidth,
    DEFAULT_ENV.houseWidth,
    0.5,
  );
  const garageDoorWidth = clamp(
    positive(
      input.garageDoorWidth ?? DEFAULT_ENV.garageDoorWidth,
      DEFAULT_ENV.garageDoorWidth,
      0.3,
    ),
    0.3,
    houseWidth,
  );
  return {
    wallThickness: positive(input.wallThickness ?? DEFAULT_ENV.wallThickness, DEFAULT_ENV.wallThickness, 0.01),
    roadWidth: positive(
      input.roadWidth ?? DEFAULT_ENV.roadWidth,
      DEFAULT_ENV.roadWidth,
      0.5,
    ),
    houseWidth,
    houseDepth: positive(
      input.houseDepth ?? DEFAULT_ENV.houseDepth,
      DEFAULT_ENV.houseDepth,
      0.5,
    ),
    garageDoorWidth,
    drivewayDepth: positive(
      input.drivewayDepth ?? DEFAULT_ENV.drivewayDepth,
      DEFAULT_ENV.drivewayDepth,
      0,
    ),
  };
}

/**
 * Clamp user input into a physically sensible vehicle configuration.
 */
export function sanitizeVehicle(input: Partial<VehicleConfig>): VehicleConfig {
  const fallback = DEFAULT_VEHICLE;
  const vehicleLength = positive(
    input.vehicleLength ?? fallback.vehicleLength,
    fallback.vehicleLength,
    0.5,
  );
  const wheelbase = clamp(
    positive(input.wheelbase ?? fallback.wheelbase, fallback.wheelbase, 0.3),
    0.3,
    Math.max(vehicleLength - 0.05, 0.3),
  );
  const vehicleWidth = positive(input.vehicleWidth ?? fallback.vehicleWidth, fallback.vehicleWidth, 0.3);
  const tyreWidth = clamp(positive(input.tyreWidth ?? fallback.tyreWidth, fallback.tyreWidth, 0.05), 0.05, vehicleWidth - 0.1);
  const mirrorWidth = positive(input.mirrorWidth ?? 0, 0, 0);
  const frontOverhang = clamp(positive(input.frontOverhang ?? fallback.frontOverhang, fallback.frontOverhang, 0), 0, vehicleLength - wheelbase);
  // Tyres usually sit a little inside the body side; flush is only the upper bound.
  const defaultTrack = Math.max(vehicleWidth - tyreWidth - 0.04, 0.1);
  const cornerRadius = clamp(
    positive(input.cornerRadius ?? fallback.cornerRadius, fallback.cornerRadius, 0),
    0,
    Math.min(vehicleWidth, vehicleLength) / 2,
  );
  const mirrorLength = clamp(positive(input.mirrorLength ?? fallback.mirrorLength, fallback.mirrorLength, 0.01), 0.01, vehicleLength);

  return {
    vehicleLength,
    wheelbase,
    vehicleWidth,
    trackWidth: clamp(positive(input.trackWidth ?? defaultTrack, defaultTrack, 0.1), 0.1, vehicleWidth - tyreWidth),
    tyreWidth,
    tyreDiameter: positive(input.tyreDiameter ?? fallback.tyreDiameter, fallback.tyreDiameter, 0.1),
    cornerRadius,
    mirrorWidth: mirrorWidth === 0 ? 0 : Math.max(mirrorWidth, vehicleWidth),
    mirrorsFolded: input.mirrorsFolded === true,
    mirrorOffset: clamp(input.mirrorOffset !== undefined && Number.isFinite(input.mirrorOffset) ? input.mirrorOffset : wheelbase - 0.3,
      -(vehicleLength - wheelbase - frontOverhang) + mirrorLength / 2, wheelbase + frontOverhang - mirrorLength / 2),
    mirrorLength,
    turningRadiusReference: input.turningRadiusReference === "wheel-centre" ? "wheel-centre" : "outer-tyre",
    maxInnerSteeringAngle: clamp(positive(input.maxInnerSteeringAngle ?? fallback.maxInnerSteeringAngle, fallback.maxInnerSteeringAngle, 1), 1, 80),
    // Rear overhang is derived, so the front one is bounded by what is left.
    frontOverhang,
    turningRadius: Math.max(
      positive(
        input.turningRadius ?? fallback.turningRadius,
        fallback.turningRadius,
        0.5,
      ),
      wheelbase + 0.1,
    ),
    steeringRate: clamp(
      positive(
        input.steeringRate ?? fallback.steeringRate,
        fallback.steeringRate,
        SIM.minSteeringRate,
      ),
      SIM.minSteeringRate,
      SIM.maxSteeringRate,
    ),
    steeringReturnRate: clamp(
      positive(
        input.steeringReturnRate ?? fallback.steeringReturnRate,
        fallback.steeringReturnRate,
        SIM.minSteeringRate,
      ),
      SIM.minSteeringRate,
      SIM.maxSteeringRate,
    ),
  };
}
