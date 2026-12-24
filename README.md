# Gjenerues i faturave

Faqe e thjeshtë në shqip që krijon fatura në PDF. Punon në telefon dhe kompjuter, pa server dhe pa llogari.

- Artikuj me sasi, njësi, çmim dhe TVSH 18%, 8% ose 0%
- Çmime me ose pa TVSH të përfshirë
- Numri i faturës rritet vetë
- Të dhënat e biznesit ruhen vetëm në shfletuesin tënd; asgjë nuk dërgohet askund

## Përdorimi

Shkarko projektin dhe hape `index.html` në shfletues.

## Kujdes

PDF-ja nuk e zëvendëson kuponin fiskal. Kontrollo me kontabilistin që fatura i plotëson kërkesat ligjore për biznesin tënd.

## Testet

`node --test`

## English

A small Albanian-language invoice generator for Kosovo businesses. Open `index.html`, fill in the form and download a PDF. It runs entirely in the browser. The PDF does not replace a fiscal receipt.

Uses [jsPDF](https://github.com/parallax/jsPDF) (MIT) and a subset of the DejaVu Sans font, both in `vendor/`.
