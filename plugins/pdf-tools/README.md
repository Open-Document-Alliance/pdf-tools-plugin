# PDF Tools

![PDF Tools](.claude-plugin/icon.png)

PDF Tools reads, searches and converts PDFs, fills PDF forms, and makes new PDFs with pages selected, reordered, rotated or merged. This edition of the plugin connects Claude to the hosted PDF Tools server at `https://mcp.opendocuments.ai/mcp`, run by the Open Document Alliance, and adds a skill that tells Claude how to use it. It runs nothing on your computer and installs no packages.

## What it can do

- Read selected pages, search their text, and convert them to Markdown, with the pages covered and any extraction gaps stated.
- List the fields of a PDF form and fill them with the values you give.
- Make a new PDF with pages selected, reordered or rotated, or with several PDFs merged in order.
- Find where a signature belongs, and place a visible signature stamp when you state your intent in your own words. A stamp isn't a cryptographic signature.

Each result is a new copy. The PDF you supplied is never changed.

## Limits

- You supply each PDF as an attachment, a link, or inline data. The hosted server can't see files or folders on your computer.
- Reading, search and Markdown cover up to 10 pages per call. Linked PDFs can be up to 25 MB and 200 pages; inline PDFs and returned copies up to about 3 MB.
- No OCR, so scanned pages without a text layer come back empty. Encrypted PDFs are refused.

## Files on your computer

For PDFs on your own computer, use one of the editions that runs the full local PDF Tools server, which keeps files on your machine:

- **Claude Code:** the full PDF Tools plugin, from this repository's marketplace: `/plugin install pdf-tools --marketplace Open-Document-Alliance/pdf-tools-plugin#claude-directory`. Install one edition or the other, not both.
- **Claude Desktop:** the PDF Tools desktop extension, under Settings > Extensions.

## Data

Each request sends the PDF and your instructions to the hosted server, which processes them and returns the result without storing the document. Content returned into the conversation follows your Claude plan's data terms. The plugin sends no telemetry. See the [privacy policy](https://www.opendocuments.ai/privacy-policy).

## Source and license

Source: [Open-Document-Alliance/PDF-Tools](https://github.com/Open-Document-Alliance/PDF-Tools). MIT license; see LICENSE.
