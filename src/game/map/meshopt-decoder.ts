import { MeshoptCompression } from "@babylonjs/core/Meshes/Compression/meshoptCompression";
// The plain-script build of the decoder, which defines the global `MeshoptDecoder` Babylon expects. The package's
// exports map lists only its ES module, so this is imported by path; Vite copies it into the build with a hash.
import decoderUrl from "../../../node_modules/meshoptimizer/meshopt_decoder.cjs?url";

// The village is meshopt-compressed (spec 218). Babylon loads the meshopt decoder as a script from a URL. Its default,
// https://cdn.babylonjs.com/meshopt_decoder.js, is rewritten by Babylon 9.31 to a versioned address that returns 404,
// so a compressed model never finishes loading (spec 216 record). The decoder ships with the game instead (the
// `meshoptimizer` package, MIT, pinned in package.json): no CDN, and the desktop build works offline.

/** Points Babylon at the bundled decoder. Call before loading any meshopt-compressed model. */
export function useBundledMeshoptDecoder(): void {
  MeshoptCompression.Configuration = { decoder: { url: decoderUrl } };
}
