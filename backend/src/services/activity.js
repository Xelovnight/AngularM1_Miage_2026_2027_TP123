import { Activity } from "../models/Activity.js";

// Ajoute un événement au fil d'activité.
// Le fil est secondaire : s'il échoue, on le note dans les logs
// mais l'action principale (upload, partage...) reste réussie.
export async function recordActivity(data) {
  try {
    await Activity.create(data);
  } catch (error) {
    console.error(`[activity] Événement ${data.type} non enregistré`, error);
  }
}

// Séance supprimée → son événement "practice_logged" aussi
export async function removePracticeActivity(practiceId) {
  try {
    await Activity.deleteMany({ practiceId });
  } catch (error) {
    console.error(`[activity] Événement de la séance ${practiceId} non supprimé`, error);
  }
}

// Piste supprimée → ses événements aussi
export async function removeTrackActivities(trackId) {
  try {
    await Activity.deleteMany({ trackId });
  } catch (error) {
    console.error(`[activity] Événements de la piste ${trackId} non supprimés`, error);
  }
}
