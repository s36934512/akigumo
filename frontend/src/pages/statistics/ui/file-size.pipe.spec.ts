import { FileSizePipe } from "./file-size.pipe";

it.each([
    ["0", "0 B"],
    ["1023", "1023 B"],
    ["1024", "1.0 KB"],
    ["2047", "1.9 KB"],
    [String(1024n ** 2n), "1.0 MB"],
    // 超過 Number 安全整數範圍，先轉成浮點數會誤進位。
    [String(9n * 1024n ** 5n - 1n), "8.9 PB"],
    [String(1024n ** 6n), "1024.0 PB"],
])("formats %s bytes as %s without rounding up", (bytes, label) => {
    expect(new FileSizePipe().transform(bytes)).toBe(label);
});
