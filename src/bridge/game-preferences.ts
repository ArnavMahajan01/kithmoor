/** Validated browser preferences exposed to the renderer through its UI port. */
export interface GamePreferences {
  readonly textSpeed: number;
  readonly bubbleDuration: number;
  readonly gameSpeed: number;
  readonly inspectorAccess: "always" | "item" | "off";
}
