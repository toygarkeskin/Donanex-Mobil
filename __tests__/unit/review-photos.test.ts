import type { ImagePickerAsset } from "expo-image-picker";
import { REVIEW_PHOTO_OPTIONS, reviewPhotoProblem, withReviewPhoto } from "@/features/catalog/review-photos";

const mockFiles = new Map<string, string>();

jest.mock("expo-crypto", () => ({ randomUUID: () => "id" }));
jest.mock("expo-file-system", () => {
  class File {
    uri: string;
    constructor(folder: string, name: string) {
      this.uri = `${folder}/${name}`;
    }
    async write(data: string, options: { encoding: string }) {
      mockFiles.set(this.uri, `${options.encoding}:${data}`);
    }
    delete() {
      if (!mockFiles.delete(this.uri)) throw new Error("no such file");
    }
  }
  return { File, Paths: { cache: "file:///cache" } };
});

const JPEG = "/9j/4AAQ";
const photo = (fields: Partial<ImagePickerAsset>) =>
  ({ uri: "file:///picked/IMG_1.heic", width: 1, height: 1, mimeType: "image/heic", base64: JPEG, ...fields }) as ImagePickerAsset;
const fetched = jest.fn(async (uri: string) => ({ blob: async () => mockFiles.get(uri) }));

beforeEach(() => {
  mockFiles.clear();
  fetched.mockClear();
  globalThis.fetch = fetched as unknown as typeof fetch;
});

describe("review photos", () => {
  it("asks the picker for a redrawn copy", () => {
    expect(REVIEW_PHOTO_OPTIONS.base64).toBe(true);
    // At quality 1 the picker hands over the original bytes, metadata included.
    expect(REVIEW_PHOTO_OPTIONS.quality).toBeLessThan(1);
  });

  it("accepts an iPhone HEIC photo, because its JPEG copy is sent", () => {
    expect(reviewPhotoProblem(photo({}))).toBeNull();
  });

  it("measures the copy, not the original file", () => {
    expect(reviewPhotoProblem(photo({ fileSize: 9_000_000 }))).toBeNull();
    expect(reviewPhotoProblem(photo({ base64: JPEG + "A".repeat(3_000_000) }))).toContain("2 MB");
  });

  it.each([null, "", "iVBORw0KGgo"])("refuses a photo without a JPEG copy (%s)", (base64) => {
    expect(reviewPhotoProblem(photo({ base64 }))).toContain("okunamadı");
  });

  it("sends the copy, never the picked file, and deletes it", async () => {
    const send = jest.fn(async () => "ok");
    await expect(withReviewPhoto(photo({}), send)).resolves.toBe("ok");
    expect(send).toHaveBeenCalledWith(`base64:${JPEG}`, "image/jpeg");
    expect(fetched).not.toHaveBeenCalledWith("file:///picked/IMG_1.heic");
    expect(mockFiles.size).toBe(0);
  });

  it("deletes the copy when sending fails", async () => {
    await expect(withReviewPhoto(photo({}), () => Promise.reject(new Error("offline")))).rejects.toThrow("offline");
    expect(mockFiles.size).toBe(0);
  });
});
