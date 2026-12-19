import pymupdf

MAX_PDF_SIZE = 10 * 1024 * 1024


# Extract text from PDF
def extract_pdf_text(pdf_bytes):

    if not pdf_bytes:
        raise ValueError("PDF file is empty.")

    if len(pdf_bytes) > MAX_PDF_SIZE:
        raise ValueError("PDF must be below 10 MB.")

    pages = []

    try:

        with pymupdf.open(
            stream=pdf_bytes,
            filetype="pdf"
        ) as document:

            if document.needs_pass:
                raise ValueError(
                    "Password-protected PDFs are not supported."
                )

            total_pages = len(document)

            print(f"Total pages: {total_pages}")

            for page_number, page in enumerate(document):

                text = page.get_text(
                    sort=True
                ).strip()

                if text:

                    pages.append({
                        "page": page_number + 1,
                        "text": text
                    })

        if not pages:

            raise ValueError(
                "No readable text found in PDF."
            )

        full_text = "\n\n".join(
            page["text"] for page in pages
        )

        return {
            "total_pages": total_pages,
            "readable_pages": len(pages),
            "total_characters": len(full_text),
            "pages": pages,
            "full_text": full_text
        }

    except ValueError:
        raise

    except Exception as e:

        raise RuntimeError(
            f"Unable to process PDF: {e}"
        ) from e


# Independent PDF extraction test
if __name__ == "__main__":

    try:

        print("Starting PDF analysis...")

        with open("sample.pdf", "rb") as file:

            pdf_bytes = file.read(
                MAX_PDF_SIZE + 1
            )

        result = extract_pdf_text(pdf_bytes)

        print("\nPDF Analysis Successful!")

        print(
            "Total Pages:",
            result["total_pages"]
        )

        print(
            "Readable Pages:",
            result["readable_pages"]
        )

        print(
            "Total Characters:",
            result["total_characters"]
        )

        print("\nExtracted Text Preview:\n")

        print(result["full_text"][:2000])

    except Exception as e:

        print("PDF Error:", e)