import styles from './ResearchTickerPicker.module.css'

export function ResearchSparkles() {
  return <span className={styles.sparkPair} aria-hidden="true">
    <span className={styles.spark}>✦</span><span className={`${styles.spark} ${styles.sparkSmall}`}>✦</span>
  </span>
}
