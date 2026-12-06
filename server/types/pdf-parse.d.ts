declare module 'pdf-parse' {
  interface PdfResult {
    text: string;
    numpages?: number;
    info?: Record<string, unknown>;
  }
  const parse: (data: Buffer, options?: Record<string, unknown>) => Promise<PdfResult>;
  export default parse;
}
