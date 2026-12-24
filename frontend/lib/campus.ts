/** Suggestions for the Campus field. People can still type any school. */
export const CAMPUS_SUGGESTIONS = [
  "1337 Khouribga",
  "1337 Benguerir",
  "1337 Tétouan",
  "1337 Rabat",
  "UM6P",
  "Université Mohammed V (Rabat)",
  "Université Hassan II (Casablanca)",
  "Université Cadi Ayyad (Marrakech)",
  "Université Chouaïb Doukkali (El Jadida)",
  "Université Ibn Tofail (Kénitra)",
  "Université Sidi Mohamed Ben Abdellah (Fès)",
  "Université Abdelmalek Essaâdi (Tétouan)",
  "Université Ibn Zohr (Agadir)",
  "Al Akhawayn University (Ifrane)",
  "UIR (Rabat)",
  "ENSA",
  "ENCG",
  "EMSI",
];

/** Same campus, ignoring case, accents and extra spaces. */
export function sameCampus(a?: string | null, b?: string | null) {
  const n = (s?: string | null) =>
    (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  return !!n(a) && n(a) === n(b);
}
