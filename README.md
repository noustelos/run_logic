# Run Logic

> **Repository:** [https://github.com/noustelos/run_logic](https://github.com/noustelos/run_logic)
> **Live:** [https://runlogic.dev/](https://runlogic.dev/) (αγγλικά), [https://runlogic.dev/el/](https://runlogic.dev/el/) (ελληνικά)

Ένα code animation demo του [Noustelos Studio](https://noustelos.gr/): ένα μεταλλικό tesseract (κύβος τεσσάρων διαστάσεων) που περιστρέφεται πραγματικά μέσα από την τέταρτη διάσταση.

Απλό HTML, CSS και JavaScript. Δεν έχει framework ούτε build step: ό,τι υπάρχει στο repo είναι αυτό που σερβίρεται.

## Τοπική εκτέλεση

```bash
git clone https://github.com/noustelos/run_logic.git
cd run_logic
python3 -m http.server 8080
```

Άνοιξε το http://localhost:8080. Δεν ανοίγει με διπλό κλικ στο `index.html`, γιατί τα ES modules χρειάζονται server.

## Tests

```bash
node --test test/
```

Ελέγχουν τη γεωμετρία του tesseract, ότι ο κώδικας που δείχνει η σελίδα είναι αυτός που τρέχει, ότι κάθε αρχείο και link υπάρχει, και ότι οι δύο γλώσσες έχουν την ίδια δομή.

## Δομή

| Αρχείο | Τι κάνει |
| --- | --- |
| `index.html` | Αγγλική σελίδα: κείμενα, χρώματα των 8 cells και εκδόσεις `?v=` |
| `el/index.html` | Ελληνική σελίδα, με την ίδια δομή |
| `404.html` | Σελίδα για διευθύνσεις που δεν υπάρχουν, κοινή για τις δύο γλώσσες |
| `robots.txt` | Επιτρέπει στις μηχανές αναζήτησης όλο το site |
| `og.jpg` | Εικόνα που εμφανίζεται όταν κοινοποιείται το link |
| `css/styles.css` | Όλη η εμφάνιση. Το πορτοκαλί του brand είναι το `--accent` |
| `js/main.js` | Συνδέει τη σελίδα: hero, επιλογή cell, tabs |
| `js/tesseract/math4d.js` | Τα μαθηματικά: κορυφές, ακμές, cells, περιστροφή, προβολή |
| `js/tesseract/engine.js` | Σχεδίαση, κίνηση, ποντίκι |
| `js/tesseract/finishes.js` | Φινιρίσματα του μετάλλου και φώτα στούντιο |
| `js/tesseract/index.js` | `mountTesseract(element, options)` |
| `js/lib/three.min.js` | Three.js r188 (MIT), μόνο τα κομμάτια που χρησιμοποιούνται |
| `fonts/` | Geologica και JetBrains Mono (OFL), λατινικά και ελληνικά |

## Συνηθισμένες αλλαγές

- **Πόσο ανοιχτό είναι το μέταλλο:** οι τιμές `color` στο `createFinishes()` του `finishes.js`.
- **Ταχύτητα:** `HOLD` (παύση) και `TURN` (διάρκεια στροφής) στην αρχή του `engine.js`.
- **Πάχος:** `BLOCK` (κόμβοι) και `BEAM` (δοκοί) στο ίδιο σημείο.
- **Μέγεθος στο hero:** το `height` του `.hero-object` στο `styles.css`. Με `zoom` 1 το tesseract χωράει ολόκληρο σε κάθε στάση.

## Αν χρειαστεί κι άλλο κομμάτι του Three.js

Το `three.min.js` περιέχει μόνο όσα κάνουν import τα `engine.js` και `finishes.js`. Για κάτι επιπλέον, φτιάξε το ξανά με έναν bundler (π.χ. rolldown) από ένα αρχείο που κάνει `export { … } from 'three'` με όλα τα ονόματα.

## Προσβασιμότητα και απόδοση

- Με `prefers-reduced-motion` το tesseract μένει ακίνητο.
- Η σχεδίαση σταματά όταν βγαίνει από την οθόνη ή όταν το tab είναι κρυφό.
- Χωρίς WebGL εμφανίζεται ένα γραμμικό σχέδιο του tesseract.
