/**
 * Profile photos.
 *
 * The photo a reader picks lives in a temporary cache folder that the system
 * can clear at any time, so we copy it into the app's own document directory
 * and store that path on the profile. Nothing is uploaded anywhere: the picture
 * stays on the reader's device.
 */
import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

const FOLDER = "profile";
const ALLOWED_EXTENSIONS = /^(jpg|jpeg|png|heic|heif|webp)$/;

export type PickResult =
  | { kind: "picked"; uri: string }
  | { kind: "cancelled" }
  | { kind: "denied"; source: "camera" | "library" }
  | { kind: "error"; message: string };

function folder(): Directory {
  const dir = new Directory(Paths.document, FOLDER);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

/** Copy a picked image into the app's documents so it survives a cache clear. */
async function persist(sourceUri: string): Promise<string> {
  const raw = (sourceUri.split("?")[0].split(".").pop() ?? "").toLowerCase();
  const extension = ALLOWED_EXTENSIONS.test(raw) ? raw : "jpg";
  const destination = new File(folder(), `avatar-${Date.now()}.${extension}`);
  await new File(sourceUri).copy(destination);
  return destination.uri;
}

/** Delete an avatar we previously saved. Never throws: a stale file is harmless. */
export function discardAvatar(uri: string | null | undefined): void {
  if (!uri || !uri.includes(`/${FOLDER}/`)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // The file is already gone, or the system won't let us remove it.
  }
}

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.8,
};

async function run(
  source: "camera" | "library",
  launch: () => Promise<ImagePicker.ImagePickerResult>,
  requestPermission: () => Promise<{ granted: boolean }>,
): Promise<PickResult> {
  try {
    const permission = await requestPermission();
    if (!permission.granted) return { kind: "denied", source };
    const result = await launch();
    if (result.canceled || !result.assets?.length) return { kind: "cancelled" };
    return { kind: "picked", uri: await persist(result.assets[0].uri) };
  } catch (e) {
    return { kind: "error", message: e instanceof Error ? e.message : String(e) };
  }
}

/** Take a new photo with the camera. */
export function takePhoto(): Promise<PickResult> {
  return run("camera", () => ImagePicker.launchCameraAsync(OPTIONS), ImagePicker.requestCameraPermissionsAsync);
}

/** Choose an existing photo from the device's library. */
export function choosePhoto(): Promise<PickResult> {
  return run("library", () => ImagePicker.launchImageLibraryAsync(OPTIONS), () =>
    ImagePicker.requestMediaLibraryPermissionsAsync(false),
  );
}
