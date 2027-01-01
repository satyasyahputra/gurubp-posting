import type { RankTuple } from '../theme/colors';
import styles from './TournamentReport.module.css';

interface ThemeSwatchProps {
  sets: readonly RankTuple[];
}

export function ThemeSwatch({ sets }: ThemeSwatchProps) {
  return (
    <span className={styles.swatch}>
      {sets.map(([field, band, , tag], i) => (
        <i
          key={i}
          style={{ background: `linear-gradient(172deg, ${field} 60%, ${band} 61%)` }}
        >
          <b style={{ background: tag }} />
        </i>
      ))}
    </span>
  );
}
