import type { ComponentPropsWithRef } from 'react'
import styles from './LandingPage.module.css'

type Props = Pick<ComponentPropsWithRef<'input'>, 'ref' | 'name' | 'required' | 'readOnly' | 'autoComplete' | 'aria-describedby'> & {
  id: string; label: string; value: string; onValueChange: (pin: string) => void
}

export function PinSlots({ id, label, value, onValueChange, ...inputProps }: Props) {
  return <div>
    <label className={styles.codeLabel} htmlFor={id}>{label}</label>
    <div className={styles.codeGroup}>
      <input {...inputProps} className={styles.code} id={id} type="password" inputMode="numeric" maxLength={6}
        pattern="[0-9]{6}" value={value} onChange={event => onValueChange(event.currentTarget.value.replace(/\D/g, '').slice(0, 6))} />
      {/* Iisang PIN input; pang-display lang ang anim na kahon. */}
      <div className={styles.codeSlots} aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => <span key={index} data-code-slot=""
          className={index === Math.min(value.length, 5) ? styles.nextSlot : undefined}>{index < value.length ? '■' : '–'}</span>)}
      </div>
    </div>
  </div>
}