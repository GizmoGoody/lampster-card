// The lamp's connection, for the badge: from the integration's Connection
// sensor, which has more states than a person needs
import { known, type HassEntity, type HomeAssistant } from "@gizmogoody/card-package";

/** connected: Home Assistant holds the connection. resting: the lamp is off, and Home Assistant let go of it on purpose. disconnected: the lamp cannot be reached. */
export type Connection = "connected" | "resting" | "disconnected";

const SENSOR = "connection";

/** The lamp's Connection sensor: found through its device, as a person can rename it. */
export function connectionSensor(hass: HomeAssistant, light: string): HassEntity | undefined {
  const entry = hass.entities?.[light];
  if (!entry?.device_id) return undefined;
  const sensor = Object.values(hass.entities!).find(
    (e) => e.device_id === entry.device_id && e.platform === entry.platform && e.translation_key === SENSOR,
  );
  return sensor && hass.states[sensor.entity_id];
}

/**
 * The lamp's connection now. before is the one last shown: while the
 * integration connects or makes its regular short checks, it stays, so the
 * badge does not flicker. undefined: not known (no sensor, or it is disabled).
 */
export function connectionOf(hass: HomeAssistant, light: string, before?: Connection): Connection | undefined {
  const lamp = hass.states[light];
  if (!lamp) return undefined;
  // The integration knows the lamp as unavailable when it is neither connected nor heard
  if (lamp.state === "unavailable") return "disconnected";
  const sensor = connectionSensor(hass, light);
  if (!known(sensor)) return undefined;
  const atRest: Connection = lamp.state === "off" ? "resting" : "disconnected";
  switch (sensor.state) {
    case "connected":
    case "standby":
      return "connected";
    case "disconnected":
      return atRest;
    case "failed":
      return "disconnected";
    default:
      // checking, connecting, reconnecting
      return before ?? atRest;
  }
}
