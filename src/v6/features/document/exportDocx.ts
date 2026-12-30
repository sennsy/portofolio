import {
  AlignmentType,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  type ParagraphChild,
} from 'docx';

interface TipTapMark {
  type: string;
  attrs?: { href?: string };
}

interface TipTapNode {
  type: string;
  text?: string;
  attrs?: { level?: number; textAlign?: string };
  marks?: TipTapMark[];
  content?: TipTapNode[];
}

function mapAlignment(align?: string) {
  switch (align) {
    case 'center':
      return AlignmentType.CENTER;
    case 'right':
      return AlignmentType.RIGHT;
    case 'justify':
      return AlignmentType.JUSTIFIED;
    default:
      return AlignmentType.LEFT;
  }
}

function buildInlineRuns(nodes?: TipTapNode[]): ParagraphChild[] {
  if (!nodes) return [];
  const children: ParagraphChild[] = [];

  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      children.push(new TextRun({ break: 1 }));
      continue;
    }
    if (node.type !== 'text' || typeof node.text !== 'string') continue;

    const marks = node.marks ?? [];
    const bold = marks.some((m) => m.type === 'bold');
    const italics = marks.some((m) => m.type === 'italic');
    const strike = marks.some((m) => m.type === 'strike');
    const underline = marks.some((m) => m.type === 'underline');
    const linkMark = marks.find((m) => m.type === 'link' && m.attrs?.href);

    const run = new TextRun({
      text: node.text,
      bold,
      italics,
      strike,
      underline: underline ? { type: UnderlineType.SINGLE } : undefined,
      color: linkMark ? 'C24129' : undefined,
    });

    if (linkMark && linkMark.attrs?.href) {
      children.push(
        new ExternalHyperlink({
          link: linkMark.attrs.href,
          children: [run],
        }),
      );
    } else {
      children.push(run);
    }
  }

  return children;
}

function buildBlockNodes(nodes?: TipTapNode[]): Array<Paragraph | Table> {
  if (!nodes) return [];
  const blocks: Array<Paragraph | Table> = [];

  for (const node of nodes) {
    if (node.type === 'paragraph') {
      blocks.push(
        new Paragraph({
          alignment: mapAlignment(node.attrs?.textAlign),
          children: buildInlineRuns(node.content),
          spacing: { after: 140 },
        }),
      );
    } else if (node.type === 'heading') {
      const lvl = node.attrs?.level ?? 1;
      const heading =
        lvl === 1
          ? HeadingLevel.HEADING_1
          : lvl === 2
            ? HeadingLevel.HEADING_2
            : HeadingLevel.HEADING_3;
      blocks.push(
        new Paragraph({
          heading,
          alignment: mapAlignment(node.attrs?.textAlign),
          children: buildInlineRuns(node.content),
          spacing: { before: 220, after: 100 },
        }),
      );
    } else if (node.type === 'blockquote') {
      for (const child of node.content ?? []) {
        blocks.push(
          new Paragraph({
            indent: { left: 480 },
            children: buildInlineRuns(child.content),
            spacing: { after: 100 },
          }),
        );
      }
    } else if (node.type === 'bulletList' || node.type === 'orderedList') {
      const isOrdered = node.type === 'orderedList';
      let index = 1;
      for (const item of node.content ?? []) {
        if (item.type !== 'listItem') continue;
        const firstPara = item.content?.[0];
        const prefix = isOrdered ? `${index++}. ` : '• ';
        blocks.push(
          new Paragraph({
            indent: { left: 420 },
            children: [new TextRun(prefix), ...buildInlineRuns(firstPara?.content)],
            spacing: { after: 80 },
          }),
        );
      }
    } else if (node.type === 'table') {
      const rows: TableRow[] = [];
      for (const rowNode of node.content ?? []) {
        if (rowNode.type !== 'tableRow') continue;
        const cells: TableCell[] = [];
        for (const cellNode of rowNode.content ?? []) {
          const isHeader = cellNode.type === 'tableHeader';
          const paras = (cellNode.content ?? []).map(
            (p) =>
              new Paragraph({
                children:
                  isHeader && p.content
                    ? p.content.map((t) =>
                        t.type === 'text' ? new TextRun({ text: t.text || '', bold: true }) : new TextRun(''),
                      )
                    : buildInlineRuns(p.content),
              }),
          );
          cells.push(
            new TableCell({
              children: paras.length > 0 ? paras : [new Paragraph('')],
            }),
          );
        }
        if (cells.length > 0) rows.push(new TableRow({ children: cells }));
      }
      if (rows.length > 0) {
        blocks.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows,
          }),
        );
      }
    }
  }

  return blocks;
}

export async function exportTipTapToDocx(json: TipTapNode): Promise<Blob> {
  const children = buildBlockNodes(json.content);
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: children.length > 0 ? children : [new Paragraph('')],
      },
    ],
  });
  return Packer.toBlob(doc);
}
