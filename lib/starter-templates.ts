import type { Template } from "./types";

// Two built-in templates. These are seeded into localStorage on first run.
// They have stable ids (prefixed "starter-") so we can detect duplicates
// and prevent deletion.

export const STARTER_TEMPLATES: Template[] = [
  {
    id: "starter-soap",
    name: "SOAP Note",
    isStarter: true,
    isDefault: true, // first-run default
    createdAt: 0,
    sections: [
      {
        name: "Subjective",
        instructions:
          "Chief complaint in the patient's own words, history of present illness, relevant ocular and medical history, medications, allergies, family history. Use clinical phrasing where appropriate.",
      },
      {
        name: "Objective",
        instructions:
          "Measured findings: visual acuity (VA sc/cc OD/OS), pupils (PERRL, APD), EOMs, confrontation fields, IOP, slit lamp, fundus. Include numeric values when stated.",
      },
      {
        name: "Assessment",
        instructions:
          "Clinical impression / diagnoses listed by eye when relevant. Use proper terminology.",
      },
      {
        name: "Plan",
        instructions:
          "Treatment, prescriptions, patient education, follow-up interval, referrals.",
      },
    ],
  },
  {
    id: "starter-comprehensive",
    name: "Comprehensive Eye Exam",
    isStarter: true,
    isDefault: false,
    createdAt: 0,
    sections: [
      {
        name: "Chief Complaint",
        instructions: "Reason for visit in the patient's own words.",
      },
      {
        name: "History",
        instructions:
          "Ocular history, medical history, medications, allergies, family ocular and medical history, social history.",
      },
      {
        name: "Entrance Testing",
        instructions:
          "VA sc/cc OD/OS, pupils (PERRL, APD), EOMs, confrontation visual fields, cover test, stereo, color.",
      },
      {
        name: "Refraction",
        instructions:
          "Habitual Rx, autorefraction, manifest refraction OD/OS with VA, add if applicable.",
      },
      {
        name: "Ocular Health",
        instructions:
          "Slit lamp exam (lids, lashes, conj, cornea, AC, iris, lens), IOP with method and time, dilated fundus exam (disc, macula, vessels, periphery) OD/OS.",
      },
      {
        name: "Assessment",
        instructions:
          "Diagnoses with ICD-flavored phrasing where natural, organized by eye when relevant.",
      },
      {
        name: "Plan",
        instructions:
          "Prescription, patient education, recommendations, follow-up interval.",
      },
    ],
  },
];
