import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { colorFromHex, configureEngine, configureScene, RENDER_CONFIG } from "./config";
import { graphicsSettings } from "./graphics-settings";

describe("render config (spec 210)", () => {
  it("turns a palette colour into a clear colour", () => {
    const sky = colorFromHex("#bfe3f5");
    expect([sky.r, sky.g, sky.b, sky.a]).toEqual([0xbf / 255, 0xe3 / 255, 0xf5 / 255, 1]);
    expect(() => colorFromHex("blue")).toThrow("Not a #rrggbb colour");
  });

  it("sets the hardware scaling level from the render scale", () => {
    // NullEngine ignores hardware scaling, so record the calls instead (the browser check is in the 210 record).
    const levels: number[] = [];
    const engine = {
      setHardwareScalingLevel: (level: number) => levels.push(level),
      maxFPS: 30 as number | undefined,
    } as unknown as AbstractEngine;
    configureEngine(engine, graphicsSettings("medium", 0.5));
    configureEngine(engine, graphicsSettings("high"));
    configureEngine(engine, graphicsSettings("high", 0.1));
    expect(levels).toEqual([2, 1, 4]);
    expect(engine.maxFPS).toBeUndefined();
  });

  it("sets the sky colour, tone mapping and exposure on a scene", () => {
    const engine = new NullEngine();
    const scene = new Scene(engine);
    configureScene(scene);
    expect(scene.clearColor.toHexString()).toBe("#BFE3F5FF");
    const processing = scene.imageProcessingConfiguration;
    expect(processing.toneMappingEnabled).toBe(true);
    expect(processing.toneMappingType).toBe(
      ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL,
    );
    expect(processing.exposure).toBe(RENDER_CONFIG.exposure);
    scene.dispose();
    engine.dispose();
  });
});
