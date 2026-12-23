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
  - Αν αλλάξεις κάτι εκεί, άλλαξέ το και στο `index.html`. Το ελέγχει το `node --test test/`.

- **Αποδεικνύω ότι δούλεψε**:
  - Εκτέλεσε tests (εάν υπάρχουν) και σύγκρινε αποτελέσματα.
  - Αν δεν υπάρχουν tests, δειξέ το output ή το behavior της αλλαγής.

- **Cache Busting σε CSS / JS**:
  - Κάθε φορά που αλλάζεις αρχείο στο `css/` ή στο `js/`, αύξησε το `?v=N` στο `<head>` του `index.html`. Εκεί βρίσκονται όλες οι εκδόσεις, και των modules (στο `importmap`).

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

## 📝 Pending Tasks

- [ ] Έλεγχος σε πραγματικό κινητό
- [ ] Εικόνα `og:image` για κοινοποιήσεις
- [ ] Ελληνική έκδοση των κειμένων, αν χρειαστεί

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
