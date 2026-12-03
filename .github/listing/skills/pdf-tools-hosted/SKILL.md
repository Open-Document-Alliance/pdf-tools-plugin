---
name: pdf-tools-hosted
description: Read, search, convert, fill, stamp and reorganize PDFs with the hosted PDF Tools server. Use when the person gives a PDF by public link, or agrees to send one inline, and wants text, Markdown, form filling, page changes or a visible signature stamp.
---

# Hosted PDF Tools

This edition of the PDF Tools plugin connects only to the hosted PDF Tools server, which runs remotely. It processes each PDF for one request and doesn't store it. It has no access to the person's files, folders, saved profiles or saved signatures. Claude doesn't pass file attachments to this connection.

## Supplying the document

Use exactly one input per call:

- `pdf_url`: a public HTTPS URL the server fetches itself, up to 25 MB.
- `pdf_base64`: the PDF inline. The server accepts up to 3 MB, but you have to write the data out in full, so use it only for small files (tens of KB).

Any document can have at most 200 pages.

Don't use the `file` input or invent a download URL or file ID: this connection receives no attachments. A filename or a digest is not the document. Never publish a private document just to give the server a URL.

Sending a PDF from the person's computer as `pdf_base64` uploads it to the hosted server. Ask first. For files on their computer that they'd rather keep local, anything but small files, encrypted files, or merging, point them to the full PDF Tools plugin for Claude Code or the PDF Tools desktop extension, which run on their machine.

## Reading

1. Call `get_pdf_info` first for page count, page sizes and form count.
2. Read with `read_pdf_pages`, search with `search_pdf_text`, or convert with `convert_pdf_to_markdown`. Each covers at most 10 pages per call, so walk longer documents in ranges.
3. Report the coverage and gaps the tools return. There is no OCR: empty text does not mean an empty page, and a no-match result covers only the extracted text you searched.

## Filling a form

1. `read_form_fields` to get exact field names, types and current values. Government forms often use coded names such as `f1_01`; work out which field is which before filling.
2. `fill_form` with names exactly as listed. It returns the filled PDF.
3. Only `flatten_form` when the person wants the values made permanent.
4. Never claim a form is complete or ready to submit. Say which fields you filled and which you left.

## Pages

`select_pdf_pages` keeps or reorders pages and `rotate_pdf_pages` rotates exact pages. Each returns a new copy and leaves the source unchanged.

`select_pdf_pages` copies page content only: the result has no fillable form fields, bookmarks or document metadata. Fill and flatten a form before selecting its pages, or keep the filled original. `rotate_pdf_pages` keeps the document as it is apart from the rotation.

`merge_pdfs` takes only file attachments, which this connection doesn't receive, so this edition can't merge PDFs.

## Signatures

- `detect_signature_zones` finds where a signature, initials, name or date belongs.
- `apply_signature` draws a visible typed signature. It is a stamp, not a cryptographic or certificate-backed signature. It needs the person's own words stating their intent and the time they gave them. Never write those for them.

## Returning results

Use the default `output_mode` (inline). New PDFs come back in the tool result as base64, so saving one is practical only for small documents. Where you can write files, save the copy where the person asks, never over their original unless they say so, and tell them where it is. A digest is not proof they have the file. Keep the refusal codes the tools return (for example `TOO_LARGE_INLINE`, `ENCRYPTED`, `PRIVATE_ADDRESS`) and explain the next step rather than retrying the same call.
