# DealerSphere public print examples

Four one-page A4 demo PDFs and their WebP first-page previews. These examples use fictional records and a deliberately non-registered GSTIN placeholder. They are not issued dealership documents or payment evidence.

The document content was captured by executing the sales and transfer print functions in NDCADVVAHAN's GSTIN review commit `0014f6254bcd154bc14c0200522819d586e67076` against a minimal DOM adapter. The PDF layouts were adapted using ReportLab because the Chromium browser executable was unavailable. The sale docket was refreshed using the payment-table renderer from review commit `bc05bc5af4fdafc2d2bd101414da61b92889ed16` combined with the earlier reviewed GSTIN header for this illustrative sample only. The examples are not exact Chromium renders and do not imply either review branch is deployed.

To regenerate from the corresponding ERP source checkout:

```sh
node scripts/capture-dealersphere-sample-data.cjs /path/to/gstin-review /path/to/payment-review > /tmp/dealersphere-demo-tree.json
python scripts/render-dealersphere-samples.py /tmp/dealersphere-demo-tree.json dealersphere/samples sale-docket
```

Omit the optional `sale-docket` argument to regenerate all four examples. The updated docket shows dates in IST, fictional REC receipt numbers and the original fictional TRAN booking number, followed by a total received row. The other three published examples were unchanged.

The rendering script requires reportlab, PyMuPDF, Pillow, and DejaVu Sans fonts. All sample amounts are in integer paise before the ERP print functions format them. The example net price is ₹91,736, settled with ₹5,000 advance, ₹43,368 cash and ₹43,368 UPI.
