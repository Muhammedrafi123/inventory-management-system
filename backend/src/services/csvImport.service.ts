import { productCreateSchema } from "../utils/validation.js";

type ParsedRow = {
  name: string;
  sku: string;
  price: number;
  stockQuantity: number;
  description?: string | null;
  lowStockThreshold: number;
};

export class CSVImportService {
  static parse(buffer: Buffer) {
    const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
    const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
    if (lines.length < 2) {
      return {
        rows: [] as ParsedRow[],
        errors: [{ row: 1, sku: "", reason: "CSV must include a header and at least one product row" }]
      };
    }

    const headers = CSVImportService.splitLine(lines[0]).map((header) => header.trim());
    const required = ["name", "sku", "price", "stock_quantity"];
    const missing = required.filter((field) => !headers.includes(field));
    if (missing.length > 0) {
      return {
        rows: [] as ParsedRow[],
        errors: [{ row: 1, sku: "", reason: "Invalid CSV format. Required columns: name, sku, price." }]
      };
    }

    const rows: ParsedRow[] = [];
    const errors: Array<{ row: number; sku: string; reason: string }> = [];
    const seenSkus = new Set<string>();

    for (let index = 1; index < lines.length; index += 1) {
      const values = CSVImportService.splitLine(lines[index]);
      const record = Object.fromEntries(headers.map((header, headerIndex) => [header, values[headerIndex] ?? ""]));
      const sku = String(record.sku || "").trim();

      if (seenSkus.has(sku)) {
        errors.push({ row: index + 1, sku, reason: "Duplicate SKU in CSV file" });
        continue;
      }
      seenSkus.add(sku);

      const result = productCreateSchema.safeParse({
        name: record.name,
        sku,
        price: record.price,
        stockQuantity: record.stock_quantity,
        lowStockThreshold: record.low_stock_threshold || 5,
        description: record.description || null
      });

      if (!result.success) {
        errors.push({
          row: index + 1,
          sku,
          reason: result.error.issues[0]?.message || "Invalid row"
        });
        continue;
      }

      rows.push(result.data);
    }

    return { rows, errors };
  }

  private static splitLine(line: string) {
    const values: string[] = [];
    let value = "";
    let quoted = false;

    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      const next = line[index + 1];

      if (char === '"' && quoted && next === '"') {
        value += '"';
        index += 1;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === "," && !quoted) {
        values.push(value.trim());
        value = "";
      } else {
        value += char;
      }
    }

    values.push(value.trim());
    return values;
  }
}
