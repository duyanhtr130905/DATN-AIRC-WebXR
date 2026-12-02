import { fetchVerifiedRoomAsset, parseVerifiedRoom } from "../../runtime/roomAsset.ts";
import lock from "../../../../../experiments/p507-webxr/asset-lock.json";
import { check, validateManifest, type Manifest } from "../../runtime/p507/navigation.ts";
import { validateScene } from "./scene-contract.ts";

export async function loadFrozenP507(signal?: AbortSignal) {
    const directory = "/p507-e1-assets/";
    const bundle = new URL(directory, location.origin);
    const get = (file: keyof typeof lock.files) =>
        fetchVerifiedRoomAsset(bundle, { file, ...lock.files[file] }, signal);
    const manifestBytes = await get("asset-manifest.json");
    const manifest = validateManifest(JSON.parse(new TextDecoder().decode(manifestBytes)) as Manifest);
    const bytes = await get("P507_G1_G2_PROVISIONAL.glb");
    const hash = lock.files["P507_G1_G2_PROVISIONAL.glb"].sha256;
    check(manifest.model_sha256 === hash && manifest.model_bytes === bytes.byteLength, "GLB manifest identity mismatch");
    return parseVerifiedRoom(bytes, bundle, signal, gltf => {
        const geometry = validateScene(gltf.scene, manifest);
        return { gltf, manifest, geometry, hash };
    });
}
