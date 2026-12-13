import { DATA_EXPORT_PREFIX, deleteDataExports } from "@/features/account/data-export";

const deleted: string[] = [];
let mockList: () => unknown[];

jest.mock("expo-file-system", () => {
  class File {
    name: string;
    constructor(value: string) {
      this.name = value;
    }
    delete() {
      deleted.push(this.name);
    }
  }
  return { File, Paths: { cache: { list: () => mockList() } } };
});

const { File } = jest.requireMock("expo-file-system") as { File: new (name: string) => unknown };

beforeEach(() => {
  deleted.length = 0;
});

describe("personal data export clean-up", () => {
  it("deletes export files and nothing else", () => {
    mockList = () => [new File(`${DATA_EXPORT_PREFIX}1.json`), new File("foto.jpg"), { name: `${DATA_EXPORT_PREFIX}folder` }];
    deleteDataExports();
    expect(deleted).toEqual([`${DATA_EXPORT_PREFIX}1.json`]);
  });

  it("ignores a cache that cannot be listed", () => {
    mockList = () => {
      throw new Error("unavailable");
    };
    expect(() => deleteDataExports()).not.toThrow();
  });
});
