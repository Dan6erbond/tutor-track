import { isBlankPdf } from "@pdfme/common";
import {
  barcodes,
  checkbox,
  date,
  dateTime,
  ellipse,
  image,
  line,
  multiVariableText,
  radioGroup,
  rectangle,
  select,
  signature,
  svg,
  table,
  text,
  time,
} from "@pdfme/schemas";
import { getDynamicLayoutForSchema } from "@pdfme/schemas/dynamicLayout";

const POINTS_PER_MM = 72 / 25.4;

/**
 * PDFMe continues a table on further pages only when the page is blank. On a background PDF
 * it draws the rows below the edge of the page, where they are lost without any notice.
 */
const safeTable: typeof table = {
  ...table,
  pdf: async (props) => {
    const { value, schema, basePdf, options, _cache, page } = props;
    if (!isBlankPdf(basePdf)) {
      const layout = await getDynamicLayoutForSchema(value, {
        schema,
        basePdf,
        options,
        _cache,
      });
      const heights = Array.isArray(layout) ? layout : layout.heights;
      const bottom =
        schema.position.y + heights.reduce((sum, height) => sum + height, 0);
      if (bottom > page.getHeight() / POINTS_PER_MM)
        throw new Error(
          "The table does not fit on the page, so sessions would be missing. A template with a background PDF has only this one page. Use a template with a blank page.",
        );
    }
    await table.pdf(props);
  },
};

/** One set for designer, form and generator, so every field a template can hold also renders. */
export const pdfmePlugins = {
  Text: text,
  "Multi-Variable Text": multiVariableText,
  Table: safeTable,
  Line: line,
  Rectangle: rectangle,
  Ellipse: ellipse,
  Image: image,
  SVG: svg,
  // PDFMe's own signature has no toolbar icon; this is Lucide's pen.
  Signature: {
    ...signature,
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
  },
  QR: barcodes.qrcode,
  DateTime: dateTime,
  Date: date,
  Time: time,
  Select: select,
  Checkbox: checkbox,
  RadioGroup: radioGroup,
};
