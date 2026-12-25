import styles from "./GiftIntro.module.css";

export const INTRO_STORAGE_KEY = "bukado-intro-seen";

/**
 * Skrip inline untuk <head> root layout. Menandai <html> sebelum paint
 * pertama bila intro sudah dilihat di sesi tab ini, supaya tidak berkedip.
 */
export const introSeenScript = `try{if(sessionStorage.getItem("${INTRO_STORAGE_KEY}"))document.documentElement.classList.add("${styles.seen}")}catch(e){}`;
