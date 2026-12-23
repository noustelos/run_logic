# Claude Code Guidelines

> **Repository:** [https://github.com/noustelos/run_logic](https://github.com/noustelos/run_logic)
> **Live Sandbox:** ✅ Το project είναι live και χρησιμοποιείται για συνεργασία

Αυτό το αρχείο περιέχει **οδηγίες για τον Claude Code agent** καθώς και **εργασίες σε εκκρεμότητα (pending tasks)** για το project *Run Logic*.

---

## 🔄 Collaboration Workflow

**Όταν ο χρήστης ζητάει "commit and push":**
1. ⏳ Υλοποιώ τις αλλαγές **λοκαλά** στο `/Users/nikoskaradimas/Desktop/RUN_LOGIC`
2. ✅ Κάνω **`git add .`**
3. ✅ Κάνω **`git commit -m "[περιγραφή]"`**
4. ✅ Κάνω **`git push origin main`**
5. 🌐 Οι αλλαγές είναι **live** στο GitHub **αμέσως μετά**

**Σημείωση:** Μη ζητάς επιβεβαίωση πριν από commit/push - ο χρήστης έχει ήδη δείξει ότι το site είναι live sandbox.

---

## 📌 Κανόνες για τον Claude Code

- **Πάντα ζήτα επιβεβαίωση** πριν εκτελέσεις ενέργειες με μεγάλο "blast radius":
  - `git push` (εκτός αν ζητηθεί εξωριστικά "commit and push")
  - `git reset --hard`, `rm -rf`, κ.λπ.
  - Δημιουργία/διαγραφή κρίσιμων αρχείων

- **Διάβασε πρώτα, τότε ενεργήσε**:
  - Μην τροποποιείς ένα αρχείο χωρίς να το έχεις διαβάσει στην τρέχουσα session.
  - Πάντα ελέγχε τις εξαρτήσεις (π.χ. αναζήτηση `grep` για χρήσεις μια συνάρτησης πριν την αλλάξεις).

- **Minimal changes**:
  - Μη αγγίζεις κώδικα που δεν σχετίζεται με το task.
  - Τα πράγματα που φαίνονται "περίτρανα" μπορεί να είναι load-bearing.

- **Ο κώδικας που δείχνει η σελίδα είναι ο πραγματικός**:
  - Τα 3 tabs στο section *Code* είναι αυτούσια κομμάτια του `js/tesseract/math4d.js`.
  - Αν αλλάξεις κάτι εκεί, άλλαξέ το και στις δύο σελίδες. Το ελέγχει το `node --test test/`.

- **Δύο γλώσσες, δύο σελίδες**:
  - Αγγλικά στο `index.html`, ελληνικά στο `el/index.html`. Κάθε αλλαγή σε κείμενο ή δομή γίνεται **και στις δύο**.
  - Τα tests αποτυγχάνουν αν διαφέρει η δομή, αν διαφέρουν οι εκδόσεις `?v=` ή αν μείνει αμετάφραστο κείμενο.

- **Μόνο αληθινά κείμενα**:
  - Όχι φανταστικά προϊόντα, νούμερα ή testimonials. Ό,τι λέει η σελίδα για το tesseract πρέπει να ισχύει στον κώδικα.

- **Αποδεικνύω ότι δούλεψε**:
  - Εκτέλεσε tests (εάν υπάρχουν) και σύγκρινε αποτελέσματα.
  - Αν δεν υπάρχουν tests, δειξέ το output ή το behavior της αλλαγής.

- **Cache Busting σε CSS / JS**:
  - Κάθε φορά που αλλάζεις αρχείο στο `css/` ή στο `js/`, αύξησε το `?v=N` στο `<head>` και των δύο σελίδων. Εκεί βρίσκονται όλες οι εκδόσεις, και των modules (στο `importmap`).

- **Γλώσσα**:
  - Οδηγίες και κώδικας στα **Ελληνικά** (εξαιτίας του ότι το project είναι ελληνικό).
  - Χρήσιμοποιεί τεχνικούς όρους στα Αγγλικά όταν χρειάζεται.

---

## 📝 φιλοσοφία Project

**Προτίμηση:** **Απλές λύσεις > Over-engineering**

- ✅ **Minimal dependencies**
- ✅ **Manual implementations** όταν είναι απλό
- ✅ **Local files** αντί για CDN
- ✅ **Plain CSS** αντί για SCSS
- ✅ **Standard HTML tags**

---

## 🧭 Τι έχει γίνει

### 2026-12-23: νέο site με μεταλλικό tesseract
- Το παλιό demo (GSAP, 9 άδειες κάρτες, SVG γραμμές) αντικαταστάθηκε πλήρως. Υπάρχει στο commit `cbbf01e`.
- Αφετηρία ήταν ένα prompt για αντίγραφο του resend.com. **Δεν** αντιγράψαμε τίποτα από εκεί: κείμενα, διάταξη, fonts και tesseract είναι πρωτότυπα.
- Το tesseract υπολογίζεται σε 4 διαστάσεις και σχεδιάζεται με Three.js. Δεν υπάρχει αρχείο 3D μοντέλου.
- Η πρώτη εκδοχή ήταν σε React με Vite. Έγινε απλό HTML/CSS/JS, ώστε να δουλεύει το deploy χωρίς build.
- Κρατήσαμε: το όνομα, τον τίτλο «Code Animation Demo», το πορτοκαλί `#ff8c42`, το «// scroll to run» και το link προς noustelos.gr (header, κλείσιμο, footer).
- Προστέθηκε ελληνική έκδοση στο `/el/`, με εναλλαγή EN/GR στο header.

### Ροή για μεγάλες αλλαγές
1. Νέο branch και τοπικό commit.
2. Προβολή στο `localhost:8080`, στον Chrome του χρήστη.
3. Μόλις πει ΟΚ: merge στο `main`, push και έλεγχος στο runlogic.dev.

### Χρήσιμα που μάθαμε
- **Deploy:** το push στο `main` βγαίνει live μόνο του μέσω Cloudflare, σε περίπου 20 δευτερόλεπτα. Για ακόμα ένα λεπτό μπορεί να σερβίρονται ανάμεικτα παλιά και νέα αρχεία.
- **Έλεγχος μετά το push:** ζήτα τα αρχεία με τυχαίο query (π.χ. `?probe=123`) μέχρι να σταθεροποιηθούν. Αλλιώς μπορεί να μείνει λάθος απάντηση στην cache. Αρχείο που λείπει δεν δίνει 404, αλλά HTML με status 200.
- **Τοπικός server:** τρέχει με `python3 -m http.server 8080` από το shell. Ο server της προεπισκόπησης του Claude δεν έχει άδεια από το macOS για τον φάκελο Desktop και δίνει 404.
- **Browser της εφαρμογής Claude:** σταματά να σχεδιάζει όταν δεν τον κοιτά κανείς, οπότε το hero μπορεί να βγει άδειο σε screenshot. Τα animations ελέγχονται στον Chrome.
- **Κάδρο:** με `zoom` 1 το tesseract χωράει σε κάθε στάση. Πάνω από περίπου 1,03 κόβονται γωνίες στη μέση της στροφής.

---

## 📝 Pending Tasks

- [ ] Έλεγχος σε πραγματικό κινητό
- [ ] Εικόνα `og:image` για κοινοποιήσεις
- [x] Ελληνική έκδοση των κειμένων (2026-12-23)

---

## 🛠 Setup & Περιβάλλον Ανάπτυξης

### Υλικό (Dev Machine)
- **Συσκευή:** MacBook Air M2, 16GB RAM (Apple Silicon — **όχι** Intel i5)
- **OS:** macOS

### Local Development
```bash
cd /Users/nikoskaradimas/Desktop/RUN_LOGIC
python3 -m http.server 8080
```

### Collaboration Commands
```bash
# Πάντα μετά τις αλλαγές:
git add .
git commit -m "[περιγραφή αλλαγών]"
git push origin main
```

---

## 📂 Useful Links
- [Repository](https://github.com/noustelos/run_logic)
- [Three.js Documentation](https://threejs.org/docs/)
