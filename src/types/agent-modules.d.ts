declare module "mammoth" {
  export function extractRawText(options: { buffer: Buffer }): Promise<{ value: string }>;
}

declare module "pdf-parse" {
  const pdfParse: (buffer: Buffer) => Promise<{ text: string }>;
  export default pdfParse;
}
