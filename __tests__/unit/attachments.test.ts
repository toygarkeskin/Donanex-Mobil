import * as DocumentPicker from "expo-document-picker";
import { ATTACHMENT_MAX_BYTES, pickAttachments } from "@/features/support/attachments";

jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
const picker = DocumentPicker.getDocumentAsync as jest.Mock;
const file = (name: string, mimeType: string, size = 10) => ({ uri: `file:///${name}`, name, mimeType, size });

describe("support attachments", () => {
  it("accepts allowed files and explains every rejection", async () => {
    picker.mockResolvedValue({
      canceled: false,
      assets: [file("a.png", "image/png"), file("b.exe", "application/x-msdownload"), file("c.pdf", "application/pdf", ATTACHMENT_MAX_BYTES + 1)],
    });
    const { ekler, hatalar } = await pickAttachments(5);
    expect(ekler.map((e) => e.ad)).toEqual(["a.png"]);
    expect(hatalar).toHaveLength(2);
  });

  it("stops at the remaining allowance", async () => {
    picker.mockResolvedValue({ canceled: false, assets: [file("a.png", "image/png"), file("b.png", "image/png")] });
    const { ekler, hatalar } = await pickAttachments(1);
    expect(ekler).toHaveLength(1);
    expect(hatalar).toHaveLength(1);
  });

  it("returns nothing when cancelled and reports a failing picker", async () => {
    picker.mockResolvedValueOnce({ canceled: true });
    await expect(pickAttachments(5)).resolves.toEqual({ ekler: [], hatalar: [] });
    picker.mockRejectedValueOnce(new Error("no activity"));
    const { ekler, hatalar } = await pickAttachments(5);
    expect(ekler).toEqual([]);
    expect(hatalar).toHaveLength(1);
  });
});
